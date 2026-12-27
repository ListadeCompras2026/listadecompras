"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import { formatCurrency, parseMoney, roundMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Budget, BudgetEnvelope, BudgetEntry } from "@/lib/types";

const envelopeColors = [
  "bg-emerald-500",
  "bg-rose-400",
  "bg-sky-500",
  "bg-amber-400",
  "bg-slate-400",
  "bg-violet-500",
];

export function BudgetControlCard({
  budget,
  userName,
}: {
  budget: Budget | null;
  userName?: string;
}) {
  const saveBudget = useAppStore((state) => state.saveBudget);
  const createBudgetEntry = useAppStore((state) => state.createBudgetEntry);
  const updateBudgetEntry = useAppStore((state) => state.updateBudgetEntry);
  const deleteBudgetEntry = useAppStore((state) => state.deleteBudgetEntry);

  const [salaryOpen, setSalaryOpen] = useState(false);
  const [envelopesOpen, setEnvelopesOpen] = useState(false);
  const [entryOpen, setEntryOpen] = useState(false);
  const [salaryInput, setSalaryInput] = useState("");
  const [envelopeDraft, setEnvelopeDraft] = useState<BudgetEnvelope[]>([]);
  const [editingEntry, setEditingEntry] = useState<BudgetEntry | null>(null);
  const [entryEnvelopeId, setEntryEnvelopeId] = useState("");
  const [entryName, setEntryName] = useState("");
  const [entryAmount, setEntryAmount] = useState("");
  const [entryRecurring, setEntryRecurring] = useState(false);

  const spentTotal = useMemo(
    () => (budget?.entries ?? []).reduce((sum, entry) => sum + entry.amount, 0),
    [budget]
  );

  if (!budget) {
    return (
      <section className="soft-shadow rounded-2xl bg-card p-4">
        <h2 className="text-sm font-semibold text-foreground">
          Controle financeiro
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Informe o salário para montar os envelopes (Essencial, Educação,
          Outros, Aposentadoria e Superfluo).
        </p>
      </section>
    );
  }

  const remaining = roundMoney(budget.salary - spentTotal);
  const salarySet = budget.salary > 0;

  const openNewEntry = (envelopeId: string) => {
    setEditingEntry(null);
    setEntryEnvelopeId(envelopeId);
    setEntryName("");
    setEntryAmount("");
    setEntryRecurring(true);
    setEntryOpen(true);
  };

  const openEditEntry = (entry: BudgetEntry) => {
    if (entry.source === "house") return;
    setEditingEntry(entry);
    setEntryEnvelopeId(entry.envelopeId);
    setEntryName(entry.name);
    setEntryAmount(String(entry.amount).replace(".", ","));
    setEntryRecurring(entry.recurring);
    setEntryOpen(true);
  };

  const handleSaveEntry = async (event: React.FormEvent) => {
    event.preventDefault();
    const amount = parseMoney(entryAmount);
    if (!entryName.trim() || !Number.isFinite(amount) || amount < 0) {
      toast.error("Preencha nome e valor");
      return;
    }

    const success = editingEntry
      ? await updateBudgetEntry(editingEntry.id, {
          envelopeId: entryEnvelopeId,
          name: entryName.trim(),
          amount,
          recurring: entryRecurring,
        })
      : await createBudgetEntry({
          envelopeId: entryEnvelopeId,
          name: entryName.trim(),
          amount,
          recurring: entryRecurring,
        });

    toast[success ? "success" : "error"](
      success
        ? editingEntry
          ? "Item atualizado"
          : "Item adicionado"
        : "Não foi possível salvar"
    );
    if (success) setEntryOpen(false);
  };

  const handleSaveSalary = async (event: React.FormEvent) => {
    event.preventDefault();
    const salary = parseMoney(salaryInput);
    if (!Number.isFinite(salary) || salary < 0) {
      toast.error("Informe um salário válido");
      return;
    }
    const success = await saveBudget({ salary });
    toast[success ? "success" : "error"](
      success ? "Salário atualizado" : "Não foi possível salvar"
    );
    if (success) setSalaryOpen(false);
  };

  const handleSaveEnvelopes = async (event: React.FormEvent) => {
    event.preventDefault();
    const total = envelopeDraft.reduce(
      (sum, envelope) => sum + envelope.percentage,
      0
    );
    if (Math.abs(total - 100) > 0.05) {
      toast.error("Os percentuais precisam somar 100%");
      return;
    }
    const success = await saveBudget({ envelopes: envelopeDraft });
    toast[success ? "success" : "error"](
      success ? "Envelopes atualizados" : "Não foi possível salvar"
    );
    if (success) setEnvelopesOpen(false);
  };

  return (
    <section className="soft-shadow space-y-4 rounded-2xl bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            Controle financeiro
            {userName ? ` · ${userName.split(" ")[0]}` : ""}
          </h2>
          <p className="text-xs text-muted-foreground">
            Salário dividido em envelopes
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEnvelopeDraft(
              budget.envelopes.map((envelope) => ({ ...envelope }))
            );
            setEnvelopesOpen(true);
          }}
          className="text-xs font-medium text-primary"
        >
          Ajustar %
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          setSalaryInput(
            budget.salary ? String(budget.salary).replace(".", ",") : ""
          );
          setSalaryOpen(true);
        }}
        className="flex w-full items-center justify-between rounded-xl bg-muted/60 px-3 py-3 text-left"
      >
        <span className="text-sm text-muted-foreground">Salário</span>
        <span className="flex items-center gap-2 text-base font-semibold text-foreground">
          {salarySet ? formatCurrency(budget.salary) : "Definir"}
          <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
        </span>
      </button>

      {salarySet ? (
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-muted/50 px-3 py-2">
            <p className="text-[11px] text-muted-foreground">Gastos</p>
            <p className="text-sm font-semibold text-expense">
              {formatCurrency(spentTotal)}
            </p>
          </div>
          <div className="rounded-xl bg-muted/50 px-3 py-2">
            <p className="text-[11px] text-muted-foreground">Sobra</p>
            <p
              className={cn(
                "text-sm font-semibold",
                remaining >= 0
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-expense"
              )}
            >
              {formatCurrency(remaining)}
            </p>
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        {budget.envelopes.map((envelope, index) => {
          const allocated = roundMoney(
            (budget.salary * envelope.percentage) / 100
          );
          const entries = budget.entries.filter(
            (entry) => entry.envelopeId === envelope.id
          );
          const spent = roundMoney(
            entries.reduce((sum, entry) => sum + entry.amount, 0)
          );
          const ratio =
            allocated > 0 ? Math.min(100, (spent / allocated) * 100) : 0;
          const over = allocated > 0 && spent > allocated;

          return (
            <div
              key={envelope.id}
              className="rounded-xl border border-border/80 p-3"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {envelope.name}{" "}
                    <span className="font-medium text-muted-foreground">
                      · {envelope.percentage}%
                    </span>
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatCurrency(spent)} de {formatCurrency(allocated)}
                    {over ? " · passou" : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openNewEntry(envelope.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary"
                  aria-label={`Adicionar em ${envelope.name}`}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    "h-full rounded-full",
                    over
                      ? "bg-expense"
                      : envelopeColors[index % envelopeColors.length]
                  )}
                  style={{ width: `${ratio}%` }}
                />
              </div>
              <div className="space-y-1">
                {entries.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Nenhum item</p>
                ) : (
                  entries.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center gap-2 text-sm"
                    >
                      <p className="min-w-0 flex-1 truncate text-foreground">
                        {entry.name}
                        {entry.source === "house" ? (
                          <span className="ml-1 text-[10px] text-muted-foreground">
                            (sua parte)
                          </span>
                        ) : null}
                      </p>
                      <p className="font-medium tabular-nums text-foreground">
                        {entry.amount > 0 ? formatCurrency(entry.amount) : "—"}
                      </p>
                      {entry.source === "manual" ? (
                        <button
                          type="button"
                          onClick={() => openEditEntry(entry)}
                          className="text-muted-foreground"
                          aria-label={`Editar ${entry.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <span className="w-3.5" />
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={salaryOpen} onOpenChange={setSalaryOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Salário do mês</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveSalary} className="space-y-4">
            <div className="space-y-2">
              <Label>Valor</Label>
              <Input
                inputMode="decimal"
                value={salaryInput}
                onChange={(event) => setSalaryInput(event.target.value)}
                placeholder="0,00"
              />
            </div>
            <Button type="submit" className="w-full">
              Salvar
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={envelopesOpen} onOpenChange={setEnvelopesOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Percentuais dos envelopes</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveEnvelopes} className="space-y-4">
            {envelopeDraft.map((envelope, index) => (
              <div
                key={envelope.id}
                className="grid grid-cols-[1fr_5.5rem] gap-2"
              >
                <Input
                  value={envelope.name}
                  onChange={(event) => {
                    const next = [...envelopeDraft];
                    next[index] = { ...envelope, name: event.target.value };
                    setEnvelopeDraft(next);
                  }}
                />
                <Input
                  inputMode="decimal"
                  value={String(envelope.percentage)}
                  onChange={(event) => {
                    const value = Number.parseFloat(
                      event.target.value.replace(",", ".")
                    );
                    const next = [...envelopeDraft];
                    next[index] = {
                      ...envelope,
                      percentage: Number.isFinite(value) ? value : 0,
                    };
                    setEnvelopeDraft(next);
                  }}
                />
              </div>
            ))}
            <p className="text-xs text-muted-foreground">
              Soma:{" "}
              {envelopeDraft.reduce(
                (sum, envelope) => sum + envelope.percentage,
                0
              )}
              %
            </p>
            <Button type="submit" className="w-full">
              Salvar
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={entryOpen} onOpenChange={setEntryOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingEntry ? "Editar item" : "Novo item"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveEntry} className="space-y-4">
            <div className="space-y-2">
              <Label>Nome</Label>
              <Input
                value={entryName}
                onChange={(event) => setEntryName(event.target.value)}
                placeholder="MBA, academia, espanhol..."
              />
            </div>
            <div className="space-y-2">
              <Label>Valor</Label>
              <Input
                inputMode="decimal"
                value={entryAmount}
                onChange={(event) => setEntryAmount(event.target.value)}
                placeholder="0,00"
              />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-muted/60 px-3 py-2">
              <Label htmlFor="entry-recurring">Repetir no próximo mês</Label>
              <Switch
                id="entry-recurring"
                checked={entryRecurring}
                onCheckedChange={setEntryRecurring}
              />
            </div>
            <div className="flex gap-2">
              {editingEntry ? (
                <Button
                  type="button"
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  onClick={async () => {
                    const success = await deleteBudgetEntry(editingEntry.id);
                    toast[success ? "success" : "error"](
                      success ? "Item excluído" : "Não foi possível excluir"
                    );
                    if (success) setEntryOpen(false);
                  }}
                >
                  <Trash2 className="mr-1 h-4 w-4" />
                  Excluir
                </Button>
              ) : null}
              <Button type="submit" className="flex-1">
                {editingEntry ? "Salvar" : "Adicionar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
