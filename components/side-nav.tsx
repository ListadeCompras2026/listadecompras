"use client";

import {
  CreditCard,
  Home,
  LayoutGrid,
  ListTodo,
  Plus,
  Wallet,
} from "lucide-react";
import { APP_NAME } from "@/lib/types";
import type { TabType } from "./main-app";
import { cn } from "@/lib/utils";

interface SideNavProps {
  activeTab: TabType;
  userName: string;
  onTabChange: (tab: TabType) => void;
  onFabClick: () => void;
}

const tabs = [
  { id: "expenses" as TabType, label: "Início", icon: Home },
  { id: "lists" as TabType, label: "Listas", icon: ListTodo },
  { id: "cards" as TabType, label: "Cartões", icon: CreditCard },
  { id: "settings" as TabType, label: "Mais", icon: LayoutGrid },
];

export function SideNav({
  activeTab,
  userName,
  onTabChange,
  onFabClick,
}: SideNavProps) {
  return (
    <aside className="app-glass relative z-20 hidden h-full w-64 shrink-0 flex-col border-r border-border/70 px-4 py-5 md:flex">
      <div className="mb-8 flex items-center gap-3 px-2">
        <div className="login-logo flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <Wallet className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">
            {APP_NAME}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            Olá, {userName}
          </p>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            activeTab === tab.id ||
            (tab.id === "settings" &&
              (activeTab === "reports" || activeTab === "history"));

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
              )}
            >
              <Icon className="h-5 w-5" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={onFabClick}
        className="mt-4 flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-semibold text-primary-foreground shadow-[0_10px_28px_rgba(16,185,129,0.28)]"
      >
        <Plus className="h-5 w-5" />
        Adicionar
      </button>
    </aside>
  );
}
