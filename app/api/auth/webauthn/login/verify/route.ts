import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { applySessionCookie, createSessionToken } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { PasskeyModel } from "@/lib/models/passkey";
import { UserModel } from "@/lib/models/user";
import {
  WEBAUTHN_CHALLENGE_COOKIE,
  clearWebAuthnChallengeCookie,
  decodePublicKey,
  getRelyingParty,
  readWebAuthnChallengeToken,
  serializeAuthUser,
} from "@/lib/webauthn";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const challengePayload = await readWebAuthnChallengeToken(
      cookieStore.get(WEBAUTHN_CHALLENGE_COOKIE)?.value
    );

    if (!challengePayload || challengePayload.purpose !== "authentication") {
      return NextResponse.json(
        { ok: false, error: "Desafio expirado" },
        { status: 400 }
      );
    }

    const body = (await request.json()) as AuthenticationResponseJSON;

    await connectToDatabase();

    const passkey = await PasskeyModel.findOne({ credentialId: body.id });
    if (!passkey) {
      return NextResponse.json(
        { ok: false, error: "Este aparelho ainda nao esta cadastrado" },
        { status: 401 }
      );
    }

    const user = await UserModel.findById(passkey.userId);
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Usuario nao encontrado" },
        { status: 401 }
      );
    }

    const { origin, rpID } = getRelyingParty(request);

    const verification = await verifyAuthenticationResponse({
      response: body,
      expectedChallenge: challengePayload.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
      credential: {
        id: passkey.credentialId,
        publicKey: decodePublicKey(passkey.publicKey),
        counter: passkey.counter,
        transports: passkey.transports,
      },
    });

    if (!verification.verified) {
      return NextResponse.json(
        {
          ok: false,
          error: "Nao foi possivel confirmar o rosto ou a senha do aparelho",
        },
        { status: 401 }
      );
    }

    passkey.counter = verification.authenticationInfo.newCounter;
    passkey.backedUp = verification.authenticationInfo.credentialBackedUp;
    passkey.deviceType = verification.authenticationInfo.credentialDeviceType;
    await passkey.save();

    user.lastLoginAt = new Date();
    await user.save();

    const token = await createSessionToken({
      id: String(user._id),
      name: user.name,
      email: user.email,
    });

    const response = NextResponse.json({
      ok: true,
      user: serializeAuthUser(user),
      credentialId: passkey.credentialId,
    });

    applySessionCookie(response, token);
    clearWebAuthnChallengeCookie(response);
    return response;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Erro ao autenticar com o aparelho" },
      { status: 500 }
    );
  }
}
