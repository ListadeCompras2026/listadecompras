"use client";

import {
  browserSupportsWebAuthn,
  startAuthentication,
  startRegistration,
  WebAuthnError,
} from "@simplewebauthn/browser";
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/browser";

const ENABLED_KEY = "device-unlock-enabled";
const CREDENTIAL_KEY = "device-unlock-credential-id";
const PROMPT_DISMISS_KEY = "device-unlock-prompt-dismissed";

export type DeviceUnlockUser = {
  id: string;
  name: string;
  email: string;
  avatar?: string;
};

async function parseJson(response: Response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export function isDeviceUnlockMarkedEnabled() {
  if (typeof window === "undefined") {
    return false;
  }

  return window.localStorage.getItem(ENABLED_KEY) === "1";
}

export function getStoredDeviceUnlockCredentialId() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage.getItem(CREDENTIAL_KEY);
}

export function markDeviceUnlockEnabled(credentialId: string) {
  window.localStorage.setItem(ENABLED_KEY, "1");
  window.localStorage.setItem(CREDENTIAL_KEY, credentialId);
  window.localStorage.removeItem(PROMPT_DISMISS_KEY);
}

export function clearDeviceUnlockMark() {
  window.localStorage.removeItem(ENABLED_KEY);
  window.localStorage.removeItem(CREDENTIAL_KEY);
}

export function isDeviceUnlockPromptDismissed() {
  if (typeof window === "undefined") {
    return false;
  }

  return window.localStorage.getItem(PROMPT_DISMISS_KEY) === "1";
}

export function dismissDeviceUnlockPrompt() {
  window.localStorage.setItem(PROMPT_DISMISS_KEY, "1");
}

export async function canUseDeviceUnlock() {
  if (typeof window === "undefined") {
    return false;
  }

  return browserSupportsWebAuthn();
}

export function getDeviceUnlockErrorMessage(error: unknown) {
  if (error instanceof WebAuthnError) {
    if (
      error.code === "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY" &&
      error.cause instanceof Error &&
      error.cause.name === "NotAllowedError"
    ) {
      return "cancelled";
    }

    if (error.code === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED") {
      return "Este aparelho já está cadastrado.";
    }
  }

  if (error instanceof Error && error.name === "NotAllowedError") {
    return "cancelled";
  }

  return "Não foi possível usar o rosto ou a senha do aparelho.";
}

export async function registerDeviceUnlock() {
  const optionsResponse = await fetch("/api/auth/webauthn/register/options", {
    method: "POST",
  });
  const optionsData = await parseJson(optionsResponse);

  if (!optionsResponse.ok || !optionsData?.ok || !optionsData.options) {
    throw new Error(
      optionsData?.error || "Não foi possível iniciar o cadastro do aparelho."
    );
  }

  const attestation = await startRegistration({
    optionsJSON: optionsData.options as PublicKeyCredentialCreationOptionsJSON,
  });

  const verifyResponse = await fetch("/api/auth/webauthn/register/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(attestation as RegistrationResponseJSON),
  });
  const verifyData = await parseJson(verifyResponse);

  if (!verifyResponse.ok || !verifyData?.ok || !verifyData.credentialId) {
    throw new Error(
      verifyData?.error || "Não foi possível ativar o desbloqueio do aparelho."
    );
  }

  markDeviceUnlockEnabled(verifyData.credentialId);
  return verifyData.credentialId as string;
}

export async function loginWithDeviceUnlock() {
  const optionsResponse = await fetch("/api/auth/webauthn/login/options", {
    method: "POST",
  });
  const optionsData = await parseJson(optionsResponse);

  if (!optionsResponse.ok || !optionsData?.ok || !optionsData.options) {
    throw new Error(
      optionsData?.error || "Não foi possível iniciar o login pelo aparelho."
    );
  }

  const assertion = await startAuthentication({
    optionsJSON: optionsData.options as PublicKeyCredentialRequestOptionsJSON,
  });

  const verifyResponse = await fetch("/api/auth/webauthn/login/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(assertion as AuthenticationResponseJSON),
  });
  const verifyData = await parseJson(verifyResponse);

  if (!verifyResponse.ok || !verifyData?.ok || !verifyData.user) {
    throw new Error(
      verifyData?.error ||
        "Não foi possível entrar com o rosto ou a senha do aparelho."
    );
  }

  if (verifyData.credentialId) {
    markDeviceUnlockEnabled(verifyData.credentialId);
  }

  return verifyData.user as DeviceUnlockUser;
}

export async function disableDeviceUnlock() {
  const credentialId = getStoredDeviceUnlockCredentialId();
  const response = await fetch("/api/auth/webauthn", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentialId ? { credentialId } : {}),
  });
  const data = await parseJson(response);

  if (!response.ok || !data?.ok) {
    throw new Error(
      data?.error || "Não foi possível desativar o desbloqueio do aparelho."
    );
  }

  clearDeviceUnlockMark();
}

export async function fetchDeviceUnlockStatus() {
  const response = await fetch("/api/auth/webauthn", {
    method: "GET",
    cache: "no-store",
  });
  const data = await parseJson(response);

  if (!response.ok || !data?.ok) {
    return { enabled: false, credentialIds: [] as string[] };
  }

  return {
    enabled: Boolean(data.enabled),
    credentialIds: Array.isArray(data.credentialIds)
      ? (data.credentialIds as string[])
      : [],
  };
}
