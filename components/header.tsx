"use client";

import { useAppStore } from "@/lib/store";
import { APP_NAME } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { LogOut, Wallet } from "lucide-react";

interface HeaderProps {
  userName: string;
}

export function Header({ userName }: HeaderProps) {
  const logout = useAppStore((state) => state.logout);

  const handleLogout = () => {
    void logout();
  };

  return (
    <header className="app-glass sticky top-0 z-50 border-b border-border/70 pt-[env(safe-area-inset-top)]">
      <div className="flex items-center justify-between px-4 h-14">
        <div className="flex min-w-0 items-center gap-2">
          <div className="login-logo flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Wallet className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground leading-tight">
              {APP_NAME}
            </p>
            <p className="text-xs text-muted-foreground">Olá, {userName}</p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={handleLogout}
          className="text-muted-foreground hover:text-foreground"
        >
          <LogOut className="w-5 h-5" />
          <span className="sr-only">Sair</span>
        </Button>
      </div>
    </header>
  );
}
