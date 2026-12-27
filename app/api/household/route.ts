import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getAuthenticatedUser } from "@/lib/session-user";
import { getHouseholdExpenses } from "@/lib/household-service";
import { getPeriod } from "@/lib/period";

export const dynamic = "force-dynamic";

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
    const household = await getHouseholdExpenses(authUser.id, year, month);

    return NextResponse.json({ ok: true, household });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Erro ao carregar gastos da casa" },
      { status: 500 }
    );
  }
}
