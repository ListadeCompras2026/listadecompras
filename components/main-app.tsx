"use client";

import { useState } from "react";
import { CreditCard, ListTodo, QrCode, Receipt, Wallet } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { ShoppingListsView } from "./shopping-lists-view";
import { HistoryView } from "./history-view";
import { ReportsView } from "./reports-view";
import { ExpensesView } from "./expenses-view";
import { CardsView } from "./cards-view";
import { BottomNav } from "./bottom-nav";
import { SideNav } from "./side-nav";
import { PushNotificationPrompt } from "./push-notification-prompt";
import { DeviceUnlockPrompt } from "./device-unlock-prompt";
import { SettingsView } from "./settings-view";
import { ExpenseDialog } from "./expense-dialog";
import { QuickReceiptDialog } from "./quick-receipt-dialog";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

export type TabType =
  "lists" | "expenses" | "cards" | "history" | "reports" | "settings";
export type QuickAction = "bill" | "card" | "list" | "receipt" | null;

export function MainApp() {
  const [activeTab, setActiveTab] = useState<TabType>("expenses");
  const [quickAction, setQuickAction] = useState<QuickAction>(null);
  const [fabOpen, setFabOpen] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const currentUser = useAppStore((state) => state.currentUser);

  if (!currentUser) return null;

  const handleQuickAction = (
    action: Exclude<QuickAction, null> | "expense" | "receipt"
  ) => {
    setFabOpen(false);
    if (action === "expense") {
      setExpenseOpen(true);
      return;
    }
    if (action === "receipt") {
      setReceiptOpen(true);
      return;
    }
    if (action === "list") {
      setActiveTab("lists");
    } else if (action === "card") {
      setActiveTab("cards");
    } else {
      setActiveTab("expenses");
    }
    setQuickAction(action);
  };

  return (
    <div className="app-shell relative flex h-dvh overflow-hidden">
      <div className="app-grid pointer-events-none absolute inset-0" />
      <SideNav
        activeTab={activeTab}
        userName={currentUser.name}
        onTabChange={setActiveTab}
        onFabClick={() => setFabOpen(true)}
      />
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <PushNotificationPrompt />
        <DeviceUnlockPrompt />

        <main className="flex-1 overflow-x-hidden overflow-y-auto pb-[var(--bottom-nav-height)] md:pb-6">
          <div className="mx-auto w-full max-w-6xl">
            {activeTab === "lists" && (
              <ShoppingListsView
                quickAction={quickAction}
                onQuickActionConsumed={() => setQuickAction(null)}
              />
            )}
            {activeTab === "expenses" && (
              <ExpensesView
                userName={currentUser.name}
                onOpenSettings={() => setActiveTab("settings")}
                onOpenCards={() => setActiveTab("cards")}
                onOpenHistory={() => setActiveTab("history")}
                quickAction={quickAction}
                onQuickActionConsumed={() => setQuickAction(null)}
              />
            )}
            {activeTab === "cards" && (
              <CardsView
                quickAction={quickAction}
                onQuickActionConsumed={() => setQuickAction(null)}
              />
            )}
            {activeTab === "history" && <HistoryView />}
            {activeTab === "reports" && (
              <ReportsView onBack={() => setActiveTab("settings")} />
            )}
            {activeTab === "settings" && (
              <SettingsView
                userName={currentUser.name}
                onOpenReports={() => setActiveTab("reports")}
                onOpenHistory={() => setActiveTab("history")}
              />
            )}
          </div>
        </main>

        <div className="md:hidden">
          <BottomNav
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onFabClick={() => setFabOpen(true)}
          />
        </div>

        <Drawer open={fabOpen} onOpenChange={setFabOpen}>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>O que você quer adicionar?</DrawerTitle>
            </DrawerHeader>
            <div className="mx-auto grid w-full max-w-lg grid-cols-2 gap-3 px-4 pb-[max(2rem,env(safe-area-inset-bottom))] md:max-w-2xl md:grid-cols-3">
              <button
                type="button"
                onClick={() => handleQuickAction("receipt")}
                className="soft-shadow flex min-h-24 flex-col items-center gap-2 rounded-2xl bg-card px-3 py-4 text-sm font-medium text-foreground"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                  <QrCode className="h-5 w-5" />
                </span>
                Cupom QR
              </button>
              <button
                type="button"
                onClick={() => handleQuickAction("expense")}
                className="soft-shadow flex min-h-24 flex-col items-center gap-2 rounded-2xl bg-card px-3 py-4 text-sm font-medium text-foreground"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-300">
                  <Receipt className="h-5 w-5" />
                </span>
                Despesa
              </button>
              <button
                type="button"
                onClick={() => handleQuickAction("bill")}
                className="soft-shadow flex min-h-24 flex-col items-center gap-2 rounded-2xl bg-card px-3 py-4 text-sm font-medium text-foreground"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300">
                  <Wallet className="h-5 w-5" />
                </span>
                Conta
              </button>
              <button
                type="button"
                onClick={() => handleQuickAction("card")}
                className="soft-shadow flex min-h-24 flex-col items-center gap-2 rounded-2xl bg-card px-3 py-4 text-sm font-medium text-foreground"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-500/15 text-violet-600 dark:text-violet-300">
                  <CreditCard className="h-5 w-5" />
                </span>
                Cartão
              </button>
              <button
                type="button"
                onClick={() => handleQuickAction("list")}
                className="soft-shadow col-span-2 flex min-h-20 flex-col items-center gap-2 rounded-2xl bg-card px-3 py-4 text-sm font-medium text-foreground md:col-span-1 md:min-h-24"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <ListTodo className="h-5 w-5" />
                </span>
                Lista
              </button>
            </div>
          </DrawerContent>
        </Drawer>

        <ExpenseDialog
          open={expenseOpen}
          onOpenChange={setExpenseOpen}
          onCreated={() => setActiveTab("history")}
        />
        <QuickReceiptDialog
          open={receiptOpen}
          onOpenChange={setReceiptOpen}
          onCreated={() => setActiveTab("history")}
        />
      </div>
    </div>
  );
}
