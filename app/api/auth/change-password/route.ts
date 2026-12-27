import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { getAuthenticatedUser } from "@/lib/session-user";
import { UserModel } from "@/lib/models/user";

const changeSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6).max(72),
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
    const parsed = changeSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Dados invalidos" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const user = await UserModel.findById(authUser.id).select("+passwordHash");
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Usuario nao encontrado" },
        { status: 401 }
      );
    }

    const isValidPassword = await verifyPassword(
      parsed.data.currentPassword,
      user.passwordHash
    );
    if (!isValidPassword) {
      return NextResponse.json(
        { ok: false, error: "Senha atual incorreta" },
        { status: 401 }
      );
    }

    user.passwordHash = await hashPassword(parsed.data.newPassword);
    await user.save();

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Erro ao alterar a senha" },
      { status: 500 }
    );
  }
}
