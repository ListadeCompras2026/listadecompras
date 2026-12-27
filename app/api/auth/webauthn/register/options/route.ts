import { NextResponse } from "next/server";
import { generateRegistrationOptions } from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import { connectToDatabase } from "@/lib/mongodb";
import { getAuthenticatedUser } from "@/lib/session-user";
import { PasskeyModel } from "@/lib/models/passkey";
import {
  applyWebAuthnChallengeCookie,
  createWebAuthnChallengeToken,
  getOrCreateWebAuthnUserId,
  getRelyingParty,
} from "@/lib/webauthn";

export async function POST(request: Request) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json(
        { ok: false, error: "Nao autenticado" },
        { status: 401 }
      );
    }

    await connectToDatabase();

    const account = await getOrCreateWebAuthnUserId(authUser.id);
    if (!account) {
      return NextResponse.json(
        { ok: false, error: "Usuario nao encontrado" },
        { status: 401 }
      );
    }

    const existingPasskeys = await PasskeyModel.find({
      userId: authUser.id,
    }).lean();
    const { rpID, rpName } = getRelyingParty(request);

    const options = await generateRegistrationOptions({
      rpName,
      rpID,
      userName: account.user.email,
      userDisplayName: account.user.name,
      userID: isoBase64URL.toBuffer(account.webauthnUserId),
      attestationType: "none",
      excludeCredentials: existingPasskeys.map((passkey) => ({
        id: passkey.credentialId,
        transports: passkey.transports,
      })),
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        residentKey: "required",
        userVerification: "required",
      },
      preferredAuthenticatorType: "localDevice",
    });

    const token = await createWebAuthnChallengeToken({
      challenge: options.challenge,
      purpose: "registration",
      userId: authUser.id,
    });

    const response = NextResponse.json({ ok: true, options });
    applyWebAuthnChallengeCookie(response, token);
    return response;
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "Nao foi possivel iniciar o desbloqueio do aparelho",
      },
      { status: 500 }
    );
  }
}
