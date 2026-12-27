import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import { getAuthenticatedUser } from "@/lib/session-user";
import { getPeriod } from "@/lib/period";
import {
  envelopesOrDefault,
  getBudget,
  getOrCreateBudgetSettings,
} from "@/lib/budget-service";

export const dynamic = "force-dynamic";

const envelopeSchema = z.object({
  id: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(80),
  percentage: z.number().min(0).max(100),
});

const putBudgetSchema = z.object({
  salary: z.number().min(0).optional(),
  envelopes: z.array(envelopeSchema).min(1).max(12).optional(),
});

export async function GET(request: Request) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json(
        { ok: false, error: "Nao autenticado" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const current = getPeriod();
    const year = Number(searchParams.get("year") ?? current.year);
    const month = Number(searchParams.get("month") ?? current.month);

    await connectToDatabase();
    const budget = await getBudget(authUser.id, year, month);

    return NextResponse.json({ ok: true, budget });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Erro ao carregar orcamento" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json(
        { ok: false, error: "Nao autenticado" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = putBudgetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Dados do orcamento invalidos" },
        { status: 400 }
      );
    }

    if (parsed.data.envelopes) {
      const total = parsed.data.envelopes.reduce(
        (sum, envelope) => sum + envelope.percentage,
        0
      );
      if (Math.abs(total - 100) > 0.05) {
        return NextResponse.json(
          { ok: false, error: "Os percentuais precisam somar 100%" },
          { status: 400 }
        );
      }
    }

    const { searchParams } = new URL(request.url);
    const current = getPeriod();
    const year = Number(searchParams.get("year") ?? current.year);
    const month = Number(searchParams.get("month") ?? current.month);

    await connectToDatabase();
    const settings = await getOrCreateBudgetSettings(authUser.id);

    if (typeof parsed.data.salary === "number") {
      settings.salary = parsed.data.salary;
    }
    if (parsed.data.envelopes) {
      settings.set("envelopes", envelopesOrDefault(parsed.data.envelopes));
    }
    await settings.save();

    const budget = await getBudget(authUser.id, year, month);
    return NextResponse.json({ ok: true, budget });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Erro ao salvar orcamento" },
      { status: 500 }
    );
  }
}
