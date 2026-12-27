import { SignJWT, jwtVerify } from "jose";
import type { NextResponse } from "next/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import { getAuthSecret } from "@/lib/auth";
import { UserModel } from "@/lib/models/user";
import { APP_NAME } from "@/lib/types";

export const WEBAUTHN_CHALLENGE_COOKIE = "webauthn_challenge";
const CHALLENGE_MAX_AGE_SECONDS = 60 * 5;

export type WebAuthnChallengePurpose = "registration" | "authentication";

export type WebAuthnChallengePayload = {
  challenge: string;
  purpose: WebAuthnChallengePurpose;
  userId?: string;
};

export function getRelyingParty(request: Request) {
  const url = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host");
  const hostHeader = request.headers.get("host");
  const host =
    (forwardedHost || hostHeader || url.host).split(",")[0]?.trim() || url.host;
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const protocol =
    (forwardedProto || url.protocol.replace(":", "")).split(",")[0]?.trim() ||
    "http";
  const hostname = host.replace(/:\d+$/, "");

  return {
    rpName: APP_NAME,
    rpID: hostname,
    origin: `${protocol}://${host}`,
  };
}

export async function createWebAuthnChallengeToken(
  payload: WebAuthnChallengePayload
) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${CHALLENGE_MAX_AGE_SECONDS}s`)
    .sign(getAuthSecret());
}

export async function readWebAuthnChallengeToken(token: string | undefined) {
  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, getAuthSecret());
    const challenge =
      typeof payload.challenge === "string" ? payload.challenge : null;
    const purpose =
      payload.purpose === "registration" || payload.purpose === "authentication"
        ? payload.purpose
        : null;

    if (!challenge || !purpose) {
      return null;
    }

    return {
      challenge,
      purpose,
      userId: typeof payload.userId === "string" ? payload.userId : undefined,
    } satisfies WebAuthnChallengePayload;
  } catch {
    return null;
  }
}

export function applyWebAuthnChallengeCookie(
  response: NextResponse,
  token: string
) {
  response.cookies.set(WEBAUTHN_CHALLENGE_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: CHALLENGE_MAX_AGE_SECONDS,
  });
}

export function clearWebAuthnChallengeCookie(response: NextResponse) {
  response.cookies.set(WEBAUTHN_CHALLENGE_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function encodePublicKey(publicKey: Uint8Array) {
  return isoBase64URL.fromBuffer(new Uint8Array(publicKey), "base64");
}

export function decodePublicKey(publicKey: string) {
  return isoBase64URL.toBuffer(publicKey, "base64");
}

export async function ensureWebAuthnUserId(user: {
  webauthnUserId?: string | null;
  save: () => Promise<unknown>;
}) {
  if (user.webauthnUserId) {
    return user.webauthnUserId;
  }

  const webauthnUserId = isoBase64URL.fromBuffer(
    crypto.getRandomValues(new Uint8Array(32))
  );
  user.webauthnUserId = webauthnUserId;
  await user.save();
  return webauthnUserId;
}

export async function getOrCreateWebAuthnUserId(userId: string) {
  const user = await UserModel.findById(userId);
  if (!user) {
    return null;
  }

  const webauthnUserId = await ensureWebAuthnUserId(user);
  return { user, webauthnUserId };
}

export function serializeAuthUser(user: {
  _id: unknown;
  name: string;
  email: string;
  avatar?: string | null;
}) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    avatar: user.avatar ?? undefined,
  };
}
