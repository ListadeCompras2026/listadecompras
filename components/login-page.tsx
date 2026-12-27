"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { APP_NAME } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Wallet,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ScanFace,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import {
  canUseDeviceUnlock,
  getDeviceUnlockErrorMessage,
  isDeviceUnlockMarkedEnabled,
} from "@/lib/device-unlock";

type AuthMode = "login" | "register" | "forgot";

const fieldClassName =
  "h-12 rounded-2xl border-white/10 bg-white/5 pl-10 text-white shadow-none placeholder:text-white/35 focus-visible:border-emerald-300/70 focus-visible:ring-emerald-300/25";

async function parseJson(response: Response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function PasswordToggle({
  showPassword,
  onToggle,
}: {
  showPassword: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
      aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
    >
      {showPassword ? (
        <EyeOff className="h-4 w-4" />
      ) : (
        <Eye className="h-4 w-4" />
      )}
    </button>
  );
}

export function LoginPage() {
  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isDeviceLoading, setIsDeviceLoading] = useState(false);
  const [deviceUnlockAvailable, setDeviceUnlockAvailable] = useState(false);
  const [deviceUnlockEnabled, setDeviceUnlockEnabled] = useState(false);

  const { login, loginWithDeviceUnlock } = useAppStore();

  useEffect(() => {
    let cancelled = false;

    const detectDeviceUnlock = async () => {
      const available = await canUseDeviceUnlock();
      if (!cancelled) {
        setDeviceUnlockAvailable(available);
        setDeviceUnlockEnabled(isDeviceUnlockMarkedEnabled());
      }
    };

    void detectDeviceUnlock();

    return () => {
      cancelled = true;
    };
  }, []);

  const resetFormState = (nextMode: AuthMode) => {
    setMode(nextMode);
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    await new Promise((resolve) => setTimeout(resolve, 500));

    const success = await login(email, password);
    if (success) {
      toast.success("Bem-vindo de volta!");
    } else {
      toast.error("E-mail ou senha incorretos");
    }

    setIsLoading(false);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast.error("As senhas não coincidem");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await parseJson(response);

      if (!response.ok) {
        toast.error(
          data?.error === "E-mail ja cadastrado"
            ? "Este e-mail já está cadastrado"
            : "Não foi possível criar o usuário"
        );
        return;
      }

      const success = await login(email, password);
      if (success) {
        toast.success("Conta criada com sucesso!");
      } else {
        toast.success("Conta criada. Entre com seu e-mail e senha.");
        resetFormState("login");
      }
    } catch {
      toast.error("Não foi possível criar o usuário");
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast.error("As senhas não coincidem");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await parseJson(response);

      if (!response.ok) {
        toast.error(
          data?.error === "Nao encontramos uma conta com este e-mail"
            ? "Não encontramos uma conta com este e-mail"
            : "Não foi possível redefinir a senha"
        );
        return;
      }

      toast.success("Senha atualizada. Entre com a nova senha.");
      resetFormState("login");
    } catch {
      toast.error("Não foi possível redefinir a senha");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeviceUnlock = async () => {
    setIsDeviceLoading(true);

    try {
      const success = await loginWithDeviceUnlock();
      if (success) {
        toast.success("Bem-vindo de volta!");
      }
    } catch (error) {
      const message = getDeviceUnlockErrorMessage(error);
      if (message === "cancelled") {
        toast.message("Login pelo aparelho cancelado");
      } else if (
        error instanceof Error &&
        error.message.includes("ainda nao esta cadastrado")
      ) {
        toast.error(
          "Entre com e-mail e senha uma vez e ative o rosto ou a senha do celular."
        );
      } else if (
        error instanceof Error &&
        error.message &&
        !error.message.includes("WebAuthn")
      ) {
        toast.error(error.message);
      } else {
        toast.error(message);
      }
    } finally {
      setIsDeviceLoading(false);
    }
  };

  const title =
    mode === "register"
      ? "Criar novo usuário"
      : mode === "forgot"
        ? "Esqueci minha senha"
        : "Entrar";
  const subtitle =
    mode === "register"
      ? "Preencha os dados para criar sua conta"
      : mode === "forgot"
        ? "Informe o e-mail da conta e escolha uma nova senha"
        : "Use suas credenciais para continuar";

  return (
    <div className="login-shell relative flex min-h-dvh flex-col overflow-x-hidden overflow-y-auto text-white">
      <div className="login-grid pointer-events-none absolute inset-0" />
      <div className="login-orb pointer-events-none absolute -left-16 top-16 h-56 w-56 rounded-full bg-emerald-400/20 blur-3xl" />
      <div className="login-orb-delayed pointer-events-none absolute -right-10 top-40 h-64 w-64 rounded-full bg-cyan-400/15 blur-3xl" />
      <div className="login-orb pointer-events-none absolute bottom-0 left-1/3 h-48 w-48 rounded-full bg-teal-300/10 blur-3xl" />

      <div className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 pb-8 pt-[max(2.25rem,env(safe-area-inset-top))] md:max-w-lg">
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="login-logo flex h-16 w-16 items-center justify-center rounded-[1.35rem] bg-emerald-400/15 text-emerald-200">
            <Wallet className="h-8 w-8" />
          </div>
          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-white">
            {APP_NAME}
          </h1>
        </div>

        <div className="login-card rounded-[1.75rem] px-5 py-6">
          <h2 className="text-xl font-semibold text-white">{title}</h2>
          <p className="mb-6 mt-1 text-sm text-white/55">{subtitle}</p>

          {mode === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-white/70">
                  E-mail
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-200/70" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={fieldClassName}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-white/70">
                    Senha
                  </Label>
                  <button
                    type="button"
                    onClick={() => resetFormState("forgot")}
                    className="text-xs font-medium text-cyan-200"
                  >
                    Esqueci minha senha
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-200/70" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="******"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${fieldClassName} pr-10`}
                    required
                    minLength={6}
                  />
                  <PasswordToggle
                    showPassword={showPassword}
                    onToggle={() => setShowPassword((prev) => !prev)}
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="login-cta h-12 w-full rounded-2xl border-0 text-base font-semibold text-white hover:bg-transparent"
                disabled={isLoading || isDeviceLoading}
              >
                {isLoading ? "Aguarde..." : "Entrar"}
              </Button>
            </form>
          ) : null}

          {mode === "register" ? (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-white/70">
                  Nome
                </Label>
                <div className="relative">
                  <UserRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-200/70" />
                  <Input
                    id="name"
                    type="text"
                    placeholder="Seu nome"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={fieldClassName}
                    required
                    minLength={2}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="register-email" className="text-white/70">
                  E-mail
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-200/70" />
                  <Input
                    id="register-email"
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={fieldClassName}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="register-password" className="text-white/70">
                  Senha
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-200/70" />
                  <Input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="******"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${fieldClassName} pr-10`}
                    required
                    minLength={6}
                  />
                  <PasswordToggle
                    showPassword={showPassword}
                    onToggle={() => setShowPassword((prev) => !prev)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="register-confirm" className="text-white/70">
                  Confirmar senha
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-200/70" />
                  <Input
                    id="register-confirm"
                    type={showPassword ? "text" : "password"}
                    placeholder="******"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={fieldClassName}
                    required
                    minLength={6}
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="login-cta h-12 w-full rounded-2xl border-0 text-base font-semibold text-white hover:bg-transparent"
                disabled={isLoading}
              >
                {isLoading ? "Aguarde..." : "Criar novo usuário"}
              </Button>
            </form>
          ) : null}

          {mode === "forgot" ? (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="forgot-email" className="text-white/70">
                  E-mail
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-200/70" />
                  <Input
                    id="forgot-email"
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={fieldClassName}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="forgot-password" className="text-white/70">
                  Nova senha
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-200/70" />
                  <Input
                    id="forgot-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="******"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${fieldClassName} pr-10`}
                    required
                    minLength={6}
                  />
                  <PasswordToggle
                    showPassword={showPassword}
                    onToggle={() => setShowPassword((prev) => !prev)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="forgot-confirm" className="text-white/70">
                  Confirmar nova senha
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-200/70" />
                  <Input
                    id="forgot-confirm"
                    type={showPassword ? "text" : "password"}
                    placeholder="******"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={fieldClassName}
                    required
                    minLength={6}
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="login-cta h-12 w-full rounded-2xl border-0 text-base font-semibold text-white hover:bg-transparent"
                disabled={isLoading}
              >
                {isLoading ? "Aguarde..." : "Salvar nova senha"}
              </Button>
            </form>
          ) : null}

          {mode === "login" && deviceUnlockAvailable ? (
            <div className="mt-5 space-y-3">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-white/10" />
                </div>
                <div className="relative flex justify-center text-xs uppercase tracking-[0.22em]">
                  <span className="rounded-full bg-[#0b1218]/90 px-3 text-white/40">
                    ou
                  </span>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                className="h-12 w-full rounded-2xl border-white/15 bg-white/5 text-base font-semibold text-white hover:bg-white/10 hover:text-white"
                disabled={isLoading || isDeviceLoading}
                onClick={() => void handleDeviceUnlock()}
              >
                <ScanFace className="h-5 w-5 text-cyan-200" />
                {isDeviceLoading
                  ? "Aguarde..."
                  : "Entrar com o rosto ou senha do celular"}
              </Button>
              <p className="text-center text-xs leading-relaxed text-white/45">
                {deviceUnlockEnabled
                  ? "No iPhone usa Face ID ou o código. No Android usa o rosto, a digital ou a senha do aparelho."
                  : "Na primeira vez, entre com e-mail e senha e ative essa opção neste aparelho."}
              </p>
            </div>
          ) : null}

          <div className="mt-6 text-center text-sm text-white/50">
            {mode === "login" ? (
              <button
                type="button"
                onClick={() => resetFormState("register")}
                className="font-medium text-emerald-200"
              >
                Criar novo usuário
              </button>
            ) : (
              <button
                type="button"
                onClick={() => resetFormState("login")}
                className="font-medium text-emerald-200"
              >
                Voltar para entrar
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
