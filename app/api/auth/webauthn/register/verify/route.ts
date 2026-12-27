import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getAuthenticatedUser } from "@/lib/session-user";
import { PasskeyModel } from "@/lib/models/passkey";
import {
  WEBAUTHN_CHALLENGE_COOKIE,
  clearWebAuthnChallengeCookie,
  encodePublicKey,
  getOrCreateWebAuthnUserId,
  getRelyingParty,
  readWebAuthnChallengeToken,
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

    const cookieStore = await cookies();
    const challengePayload = await readWebAuthnChallengeToken(
      cookieStore.get(WEBAUTHN_CHALLENGE_COOKIE)?.value
    );

    if (
      !challengePayload ||
      challengePayload.purpose !== "registration" ||
      challengePayload.userId !== authUser.id
    ) {
      return NextResponse.json(
        { ok: false, error: "Desafio expirado" },
        { status: 400 }
      );
    }

    const body = (await request.json()) as RegistrationResponseJSON;
    const { origin, rpID } = getRelyingParty(request);

    const verification = await verifyRegistrationResponse({
      response: body,
      expectedChallenge: challengePayload.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
    });

    if (!verification.verified || !verification.registrationInfo) {
      return NextResponse.json(
        { ok: false, error: "Nao foi possivel confirmar o aparelho" },
        { status: 400 }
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

    const { credential, credentialDeviceType, credentialBackedUp } =
      verification.registrationInfo;

    await PasskeyModel.findOneAndUpdate(
      { credentialId: credential.id },
      {
        userId: authUser.id,
        credentialId: credential.id,
        publicKey: encodePublicKey(credential.publicKey),
        counter: credential.counter,
        transports: credential.transports ?? body.response.transports ?? [],
        deviceType: credentialDeviceType,
        backedUp: credentialBackedUp,
        webauthnUserId: account.webauthnUserId,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const response = NextResponse.json({
      ok: true,
      credentialId: credential.id,
    });
    clearWebAuthnChallengeCookie(response);
    return response;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Nao foi possivel ativar o desbloqueio do aparelho" },
      { status: 500 }
    );
  }
}
