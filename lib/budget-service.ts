import { randomUUID } from "crypto";
import { BudgetEntryModel, BudgetSettingsModel } from "@/lib/models/budget";
import {
  DEFAULT_ENVELOPES,
  ESSENTIAL_ENVELOPE_ID,
  HOUSE_ENTRY_NAME,
} from "@/lib/budget-defaults";
import { toBudgetEntry, toBudgetEnvelope } from "@/lib/budget-serializer";
import {
  getHouseholdExpenses,
  houseShareForUser,
} from "@/lib/household-service";
import type { Budget, BudgetEnvelope } from "@/lib/types";
import { roundMoney } from "@/lib/money";

function previousPeriod(year: number, month: number) {
  if (month === 0) return { year: year - 1, month: 11 };
  return { year, month: month - 1 };
}

export async function getOrCreateBudgetSettings(userId: string) {
  const existing = await BudgetSettingsModel.findOne({ userId });
  if (existing) return existing;

  return BudgetSettingsModel.create({
    userId,
    salary: 0,
    envelopes: DEFAULT_ENVELOPES,
  });
}

export async function listBudgetEntries(
  userId: string,
  year: number,
  month: number
) {
  let entries = await BudgetEntryModel.find({
    userId,
    year,
    month,
    source: "manual",
  })
    .sort({ createdAt: 1 })
    .lean();

  if (entries.length === 0) {
    const previous = previousPeriod(year, month);
    const recurring = await BudgetEntryModel.find({
      userId,
      year: previous.year,
      month: previous.month,
      recurring: true,
      source: "manual",
    }).lean();

    if (recurring.length > 0) {
      await BudgetEntryModel.insertMany(
        recurring.map((entry) => ({
          userId,
          envelopeId: entry.envelopeId,
          name: entry.name,
          amount: entry.amount,
          year,
          month,
          recurring: true,
          source: "manual",
        }))
      );
      entries = await BudgetEntryModel.find({
        userId,
        year,
        month,
        source: "manual",
      })
        .sort({ createdAt: 1 })
        .lean();
    }
  }

  return entries;
}

export async function getBudget(
  userId: string,
  year: number,
  month: number
): Promise<Budget> {
  const [settings, docs, household] = await Promise.all([
    getOrCreateBudgetSettings(userId),
    listBudgetEntries(userId, year, month),
    getHouseholdExpenses(userId, year, month),
  ]);

  const envelopes = settings.envelopes.map(
    (envelope: { id: string; name: string; percentage: number }) =>
      toBudgetEnvelope(envelope)
  );
  const houseShare = roundMoney(houseShareForUser(household, userId));
  const houseEnvelopeId =
    envelopes.find(
      (envelope: BudgetEnvelope) => envelope.id === ESSENTIAL_ENVELOPE_ID
    )?.id ||
    envelopes[0]?.id ||
    ESSENTIAL_ENVELOPE_ID;

  const now = new Date();
  const houseEntry = {
    id: "house-share",
    envelopeId: houseEnvelopeId,
    name: HOUSE_ENTRY_NAME,
    amount: houseShare,
    year,
    month,
    recurring: true,
    source: "house" as const,
    createdAt: now,
    updatedAt: now,
  };

  const manual = docs
    .map((doc) => toBudgetEntry(doc))
    .filter(
      (entry) =>
        entry.name.trim().toLowerCase() !== HOUSE_ENTRY_NAME.toLowerCase()
    );

  return {
    salary: settings.salary,
    envelopes,
    entries: houseShare > 0 ? [houseEntry, ...manual] : manual,
    houseShare,
  };
}

export function envelopesOrDefault(envelopes?: BudgetEnvelope[]) {
  if (!envelopes || envelopes.length === 0) return DEFAULT_ENVELOPES;
  return envelopes.map((envelope) => ({
    id: envelope.id || randomUUID(),
    name: envelope.name.trim(),
    percentage: envelope.percentage,
  }));
}
