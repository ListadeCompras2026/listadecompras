"use client";

import { useEffect, useState } from "react";
import { ScanFace } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  canUseDeviceUnlock,
  dismissDeviceUnlockPrompt,
  fetchDeviceUnlockStatus,
  getDeviceUnlockErrorMessage,
  getStoredDeviceUnlockCredentialId,
  isDeviceUnlockPromptDismissed,
  registerDeviceUnlock,
} from "@/lib/device-unlock";

export function DeviceUnlockPrompt() {
  const [visible, setVisible] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const detect = async () => {
      if (isDeviceUnlockPromptDismissed()) {
        return;
      }

      const available = await canUseDeviceUnlock();
      if (!available || cancelled) {
        return;
      }

      const status = await fetchDeviceUnlockStatus();
      const storedCredentialId = getStoredDeviceUnlockCredentialId();
      const alreadyEnabledOnThisDevice =
        storedCredentialId !== null &&
        status.credentialIds.includes(storedCredentialId);

      if (!cancelled && !alreadyEnabledOnThisDevice) {
        setVisible(true);
      }
    };

    void detect();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleEnable = async () => {
    setIsSaving(true);

    try {
      await registerDeviceUnlock();
      toast.success(
        "Pronto. Da próxima vez você entra com o rosto ou a senha do celular."
      );
      setVisible(false);
    } catch (error) {
      const message = getDeviceUnlockErrorMessage(error);
      if (message !== "cancelled") {
        toast.error(
          error instanceof Error && error.message ? error.message : message
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (!visible) {
    return null;
  }

  return (
    <div className="px-4 pt-3">
      <Alert className="soft-shadow rounded-2xl border-primary/20 bg-card">
        <ScanFace className="h-4 w-4" />
        <AlertTitle>Entrar com o rosto ou a senha do celular</AlertTitle>
        <AlertDescription className="space-y-3">
          <p>
            Ative o Face ID, a digital ou a senha do iPhone ou Android para
            abrir o app sem digitar a senha da conta.
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              className="rounded-xl"
              disabled={isSaving}
              onClick={() => void handleEnable()}
            >
              {isSaving ? "Aguarde..." : "Ativar"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="rounded-xl"
              disabled={isSaving}
              onClick={() => {
                dismissDeviceUnlockPrompt();
                setVisible(false);
              }}
            >
              Agora não
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    </div>
  );
}
