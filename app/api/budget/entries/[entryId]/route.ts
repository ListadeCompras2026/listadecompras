import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import { getAuthenticatedUser } from "@/lib/session-user";
import { getPeriod } from "@/lib/period";
import { BudgetEntryModel } from "@/lib/models/budget";
import { getBudget } from "@/lib/budget-service";
import { toBudgetEntry } from "@/lib/budget-serializer";

export const dynamic = "force-dynamic";

const patchEntrySchema = z.object({
  envelopeId: z.string().trim().min(1).max(80).optional(),
  name: z.string().trim().min(1).max(120).optional(),
  amount: z.number().min(0).optional(),
  recurring: z.boolean().optional(),
});

type RouteContext = {
  params: Promise<{ entryId: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json(
        { ok: false, error: "Nao autenticado" },
        { status: 401 }
      );
    }

    const { entryId } = await context.params;
    const body = await request.json();
    const parsed = patchEntrySchema.safeParse(body);
    if (!parsed.success || Object.keys(parsed.data).length === 0) {
      return NextResponse.json(
        { ok: false, error: "Dados de atualizacao invalidos" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const entry = await BudgetEntryModel.findOne({
      _id: entryId,
      userId: authUser.id,
      source: "manual",
    });
    if (!entry) {
      return NextResponse.json(
        { ok: false, error: "Item nao encontrado" },
        { status: 404 }
      );
    }

    if (parsed.data.envelopeId) entry.envelopeId = parsed.data.envelopeId;
    if (parsed.data.name) entry.name = parsed.data.name;
    if (typeof parsed.data.amount === "number")
      entry.amount = parsed.data.amount;
    if (parsed.data.recurring !== undefined)
      entry.recurring = parsed.data.recurring;
    await entry.save();

    const budget = await getBudget(authUser.id, entry.year, entry.month);
    return NextResponse.json({
      ok: true,
      entry: toBudgetEntry(entry.toObject()),
      budget,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Erro ao atualizar item" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json(
        { ok: false, error: "Nao autenticado" },
        { status: 401 }
      );
    }

    const { entryId } = await context.params;
    await connectToDatabase();

    const deleted = await BudgetEntryModel.findOneAndDelete({
      _id: entryId,
      userId: authUser.id,
      source: "manual",
    });
    if (!deleted) {
      return NextResponse.json(
        { ok: false, error: "Item nao encontrado" },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(request.url);
    const current = getPeriod();
    const year = Number(
      searchParams.get("year") ?? deleted.year ?? current.year
    );
    const month = Number(
      searchParams.get("month") ?? deleted.month ?? current.month
    );
    const budget = await getBudget(authUser.id, year, month);

    return NextResponse.json({ ok: true, budget });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Erro ao excluir item" },
      { status: 500 }
    );
  }
}
