import { UserModel } from "@/lib/models/user";
import { CreditCardModel } from "@/lib/models/credit-card";
import { BillModel } from "@/lib/models/bill";
import { PurchaseModel } from "@/lib/models/purchase";
import { CardInvoiceModel } from "@/lib/models/invoice";
import { accessibleCardsFilter } from "@/lib/card-access";
import { isHouseholdBill, normalizeBillName } from "@/lib/budget-defaults";
import { splitAmount } from "@/lib/money";
import type {
  HouseholdCharge,
  HouseholdExpenses,
  HouseholdMember,
  HouseholdRow,
} from "@/lib/types";

function monthRange(year: number, month: number) {
  const start = new Date(
    `${year}-${String(month + 1).padStart(2, "0")}-01T00:00:00-03:00`
  );
  const end =
    month === 11
      ? new Date(`${year + 1}-01-01T00:00:00-03:00`)
      : new Date(
          `${year}-${String(month + 2).padStart(2, "0")}-01T00:00:00-03:00`
        );
  return { start, end };
}

export async function getHouseholdMembers(
  userId: string
): Promise<HouseholdMember[]> {
  const cards = await CreditCardModel.find(accessibleCardsFilter(userId))
    .select("createdBy sharedWith")
    .lean();

  const ids = new Set<string>([userId]);
  for (const card of cards) {
    ids.add(card.createdBy);
    for (const sharedId of card.sharedWith ?? []) {
      ids.add(sharedId);
    }
  }

  const users = await UserModel.find({ _id: { $in: [...ids] } })
    .select("name")
    .lean();

  const byId = new Map(
    users.map((user) => [String(user._id), user.name as string])
  );

  const ordered = [...ids].sort((a, b) => {
    if (a === userId) return -1;
    if (b === userId) return 1;
    return (byId.get(a) || "").localeCompare(byId.get(b) || "", "pt-BR");
  });

  return ordered.map((id) => ({
    id,
    name: byId.get(id) || "Usuário",
  }));
}

export async function getHouseholdExpenses(
  userId: string,
  year: number,
  month: number
): Promise<HouseholdExpenses> {
  const members = await getHouseholdMembers(userId);
  const memberIds = members.map((member) => member.id);
  const memberName = new Map(members.map((member) => [member.id, member.name]));

  const cards = await CreditCardModel.find({
    $and: [
      accessibleCardsFilter(userId),
      {
        $or: [
          { "sharedWith.0": { $exists: true } },
          { createdBy: { $in: memberIds.filter((id) => id !== userId) } },
        ],
      },
    ],
  }).lean();

  const sharedCards =
    cards.length > 0
      ? cards
      : await CreditCardModel.find(accessibleCardsFilter(userId)).lean();
  const cardIds = sharedCards.map((card) => String(card._id));

  const [bills, purchases, invoices] = await Promise.all([
    BillModel.find({
      createdBy: { $in: memberIds },
      year,
      month,
    }).lean(),
    cardIds.length > 0
      ? PurchaseModel.find({
          cardId: { $in: cardIds },
          paymentMethod: "credit",
          completedAt: {
            $gte: monthRange(year, month).start,
            $lt: monthRange(year, month).end,
          },
        })
          .sort({ completedAt: -1 })
          .lean()
      : [],
    cardIds.length > 0
      ? CardInvoiceModel.find({
          cardId: { $in: cardIds },
          year,
          month,
        }).lean()
      : [],
  ]);

  const householdBills = bills.filter((bill) =>
    isHouseholdBill(bill.name, Boolean(bill.split))
  );

  const grouped = new Map<string, typeof householdBills>();
  for (const bill of householdBills) {
    const key = normalizeBillName(bill.name);
    const list = grouped.get(key) ?? [];
    list.push(bill);
    grouped.set(key, list);
  }

  const billRows: HouseholdRow[] = [...grouped.values()].map((group) => {
    const preferred =
      group.find((bill) => bill.createdBy === userId) ?? group[0];
    const sharesList = splitAmount(preferred.amount, members.length);
    const shares: Record<string, number> = {};
    members.forEach((member, index) => {
      shares[member.id] = sharesList[index] ?? 0;
    });
    const paid = group.find((bill) => bill.status === "paid");
    return {
      id: String(preferred._id),
      kind: "bill" as const,
      name: preferred.name,
      amount: preferred.amount,
      shares,
      status: paid ? "paid" : preferred.status,
      paidAt: paid?.paidAt ? new Date(paid.paidAt).toISOString() : undefined,
    };
  });

  billRows.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  const charges: HouseholdCharge[] = purchases.map((purchase) => {
    const personId = purchase.completedBy;
    return {
      id: String(purchase._id),
      date: new Date(purchase.completedAt).toISOString(),
      description:
        purchase.store || purchase.listName || "Lançamento no cartão",
      personId,
      personName:
        purchase.completedByName || memberName.get(personId) || "Lançamento",
      amount: purchase.totalAmount,
    };
  });

  const cardShares: Record<string, number> = {};
  for (const member of members) {
    cardShares[member.id] = 0;
  }
  for (const charge of charges) {
    const personId = memberName.has(charge.personId) ? charge.personId : userId;
    cardShares[personId] = (cardShares[personId] || 0) + charge.amount;
    if (personId !== charge.personId) {
      charge.personId = personId;
      charge.personName = memberName.get(personId) || charge.personName;
    }
  }

  const purchaseTotal = Object.values(cardShares).reduce(
    (sum, value) => sum + value,
    0
  );
  const invoiceTotal = invoices.reduce(
    (sum, invoice) => sum + invoice.amount,
    0
  );
  const cardAmount = purchaseTotal > 0 ? purchaseTotal : invoiceTotal;

  if (purchaseTotal === 0 && invoiceTotal > 0) {
    const equal = splitAmount(invoiceTotal, members.length);
    members.forEach((member, index) => {
      cardShares[member.id] = equal[index] ?? 0;
    });
  }

  const cardName =
    sharedCards[0]?.name || invoices[0]?.cardName || "Cartão de Crédito";

  const rows: HouseholdRow[] = [...billRows];
  if (cardAmount > 0 || charges.length > 0) {
    rows.push({
      id: "card",
      kind: "card",
      name: cardName,
      amount: cardAmount,
      shares: cardShares,
    });
  }

  const totals: Record<string, number> = {};
  for (const member of members) {
    totals[member.id] = rows.reduce(
      (sum, row) => sum + (row.shares[member.id] || 0),
      0
    );
  }

  return { members, rows, charges, totals };
}

export async function syncHouseholdSplit(
  userId: string,
  bill: { name: string; year: number; month: number },
  split: boolean
) {
  const members = await getHouseholdMembers(userId);
  const memberIds = members.map((member) => member.id);
  const key = normalizeBillName(bill.name);
  const related = await BillModel.find({
    createdBy: { $in: memberIds },
    year: bill.year,
    month: bill.month,
  });

  const ids = related
    .filter((item) => normalizeBillName(item.name) === key)
    .map((item) => item._id);

  if (ids.length === 0) return;

  await BillModel.updateMany({ _id: { $in: ids } }, { $set: { split } });
}

export function houseShareForUser(
  household: HouseholdExpenses,
  userId: string
) {
  return household.rows
    .filter((row) => row.kind === "bill")
    .reduce((sum, row) => sum + (row.shares[userId] || 0), 0);
}
