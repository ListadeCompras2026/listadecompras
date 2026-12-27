import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import { hashPassword } from "@/lib/auth";
import { UserModel } from "@/lib/models/user";

const resetSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6).max(72),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = resetSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Dados invalidos" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const email = parsed.data.email.toLowerCase();
    const user = await UserModel.findOne({ email }).select("+passwordHash");

    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Nao encontramos uma conta com este e-mail" },
        { status: 404 }
      );
    }

    user.passwordHash = await hashPassword(parsed.data.password);
    await user.save();

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Erro ao redefinir a senha" },
      { status: 500 }
    );
  }
}
