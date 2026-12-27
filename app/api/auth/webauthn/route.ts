import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import { getAuthenticatedUser } from "@/lib/session-user";
import { PasskeyModel } from "@/lib/models/passkey";

const deleteSchema = z.object({
  credentialId: z.string().min(1).optional(),
});

export async function GET() {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json(
        { ok: false, error: "Nao autenticado" },
        { status: 401 }
      );
    }

    await connectToDatabase();

    const passkeys = await PasskeyModel.find({ userId: authUser.id })
      .select("credentialId")
      .lean();

    return NextResponse.json({
      ok: true,
      enabled: passkeys.length > 0,
      credentialIds: passkeys.map((passkey) => passkey.credentialId),
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "Nao foi possivel consultar o desbloqueio do aparelho",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json(
        { ok: false, error: "Nao autenticado" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const parsed = deleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Dados invalidos" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    if (parsed.data.credentialId) {
      await PasskeyModel.deleteOne({
        userId: authUser.id,
        credentialId: parsed.data.credentialId,
      });
    } else {
      await PasskeyModel.deleteMany({ userId: authUser.id });
    }

    const remaining = await PasskeyModel.countDocuments({
      userId: authUser.id,
    });

    return NextResponse.json({
      ok: true,
      enabled: remaining > 0,
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "Nao foi possivel desativar o desbloqueio do aparelho",
      },
      { status: 500 }
    );
  }
}
