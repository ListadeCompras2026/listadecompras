import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import { getAuthenticatedUser } from "@/lib/session-user";
import { getPeriod } from "@/lib/period";
import { BudgetEntryModel } from "@/lib/models/budget";
import { getBudget, getOrCreateBudgetSettings } from "@/lib/budget-service";
import { toBudgetEntry } from "@/lib/budget-serializer";

export const dynamic = "force-dynamic";

const createEntrySchema = z.object({
  envelopeId: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(120),
  amount: z.number().min(0),
  recurring: z.boolean().optional(),
  year: z.number().int().optional(),
  month: z.number().int().min(0).max(11).optional(),
});

export async function POST(request: Request) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json(
        { ok: false, error: "Nao autenticado" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = createEntrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Dados do item invalidos" },
        { status: 400 }
      );
    }

    const current = getPeriod();
    const year = parsed.data.year ?? current.year;
    const month = parsed.data.month ?? current.month;

    await connectToDatabase();
    const settings = await getOrCreateBudgetSettings(authUser.id);
    const envelopeIds = new Set(
      settings.envelopes.map((envelope: { id: string }) => envelope.id)
    );
    if (!envelopeIds.has(parsed.data.envelopeId)) {
      return NextResponse.json(
        { ok: false, error: "Categoria nao encontrada" },
        { status: 400 }
      );
    }

    const created = await BudgetEntryModel.create({
      userId: authUser.id,
      envelopeId: parsed.data.envelopeId,
      name: parsed.data.name,
      amount: parsed.data.amount,
      year,
      month,
      recurring: parsed.data.recurring ?? false,
      source: "manual",
    });

    const budget = await getBudget(authUser.id, year, month);
    return NextResponse.json(
      {
        ok: true,
        entry: toBudgetEntry(created.toObject()),
        budget,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Erro ao criar item" },
      { status: 500 }
    );
  }
}
