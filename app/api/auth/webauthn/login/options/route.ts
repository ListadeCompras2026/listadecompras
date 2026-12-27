import { NextResponse } from "next/server";
import { generateAuthenticationOptions } from "@simplewebauthn/server";
import {
  applyWebAuthnChallengeCookie,
  createWebAuthnChallengeToken,
  getRelyingParty,
} from "@/lib/webauthn";

export async function POST(request: Request) {
  try {
    const { rpID } = getRelyingParty(request);

    const options = await generateAuthenticationOptions({
      rpID,
      userVerification: "required",
    });

    const token = await createWebAuthnChallengeToken({
      challenge: options.challenge,
      purpose: "authentication",
    });

    const response = NextResponse.json({ ok: true, options });
    applyWebAuthnChallengeCookie(response, token);
    return response;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Nao foi possivel iniciar o login pelo aparelho" },
      { status: 500 }
    );
  }
}
