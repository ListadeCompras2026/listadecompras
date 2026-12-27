"use client";

import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronDown, CreditCard } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import type { HouseholdExpenses } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

const personStyles = [
  "bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200",
  "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200",
];

export function HouseholdExpensesCard({
  household,
  onOpenCards,
}: {
  household: HouseholdExpenses | null;
  onOpenCards?: () => void;
}) {
  const bills = useAppStore((state) => state.bills);
  const creditCards = useAppStore((state) => state.creditCards);
  const updateBill = useAppStore((state) => state.updateBill);
  const [open, setOpen] = useState(false);
  const [defineOpen, setDefineOpen] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  const members = household?.members ?? [];
  const sharedCard = creditCards.find((card) => card.isShared);
  const hasHouse = members.length >= 2 || (household?.rows.length ?? 0) > 0;

  const toggleSplit = async (billId: string, split: boolean) => {
    setSavingId(billId);
    const success = await updateBill(billId, { split });
    setSavingId(null);
    toast[success ? "success" : "error"](
      success
        ? split
          ? "Conta entra na divisão da casa"
          : "Conta saiu da divisão da casa"
        : "Não foi possível atualizar"
    );
  };

  return (
    <>
      <section className="soft-shadow overflow-hidden rounded-2xl bg-card">
        <div className="flex items-start justify-between gap-3 px-4 pb-2 pt-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Gastos da casa
            </h2>
            <p className="text-xs text-muted-foreground">
              {members.length >= 2
                ? "Meio a meio nas contas marcadas; cartão por quem lançou"
                : "Defina as pessoas e o que entra na divisão"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDefineOpen(true)}
            className="text-xs font-medium text-primary"
          >
            Definir
          </button>
        </div>

        {!hasHouse ? (
          <p className="px-4 pb-4 text-sm text-muted-foreground">
            Toque em Definir para escolher quem aparece nas colunas e quais
            contas são divididas.
          </p>
        ) : (
          <>
            <div
              className="grid border-t border-border text-xs font-medium"
              style={{
                gridTemplateColumns: `minmax(0,1.4fr) repeat(${members.length}, minmax(0,1fr))`,
              }}
            >
              <div className="px-3 py-2 text-muted-foreground">Gastos</div>
              {members.map((member, index) => (
                <div
                  key={member.id}
                  className={cn(
                    "px-2 py-2 text-center",
                    personStyles[index % personStyles.length]
                  )}
                >
                  {member.name.split(" ")[0]}
                </div>
              ))}
            </div>

            {household?.rows.map((row) => (
              <div
                key={row.id}
                className="grid items-center border-t border-border/70 text-sm"
                style={{
                  gridTemplateColumns: `minmax(0,1.4fr) repeat(${members.length}, minmax(0,1fr))`,
                }}
              >
                <div className="min-w-0 px-3 py-2.5">
                  <p className="truncate font-medium text-foreground">
                    {row.name}
                  </p>
                  {row.status === "paid" && row.paidAt ? (
                    <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      Pago{" "}
                      {format(new Date(row.paidAt), "dd/MM", { locale: ptBR })}
                    </p>
                  ) : null}
                </div>
                {members.map((member, index) => (
                  <p
                    key={member.id}
                    className={cn(
                      "px-2 py-2.5 text-center text-xs font-semibold tabular-nums",
                      personStyles[index % personStyles.length]
                    )}
                  >
                    {formatCurrency(row.shares[member.id] || 0)}
                  </p>
                ))}
              </div>
            ))}

            <div
              className="grid items-center border-t border-border bg-muted/40 text-sm font-semibold"
              style={{
                gridTemplateColumns: `minmax(0,1.4fr) repeat(${members.length}, minmax(0,1fr))`,
              }}
            >
              <p className="px-3 py-2.5 text-foreground">Total</p>
              {members.map((member, index) => (
                <p
                  key={member.id}
                  className={cn(
                    "px-2 py-2.5 text-center text-xs tabular-nums",
                    personStyles[index % personStyles.length]
                  )}
                >
                  {formatCurrency(household?.totals[member.id] || 0)}
                </p>
              ))}
            </div>

            {(household?.charges.length ?? 0) > 0 ? (
              <Collapsible open={open} onOpenChange={setOpen}>
                <CollapsibleTrigger className="flex w-full items-center justify-between border-t border-border px-4 py-3 text-left text-sm font-medium text-foreground">
                  Lançamentos do cartão
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 text-muted-foreground transition-transform",
                      open && "rotate-180"
                    )}
                  />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="max-h-72 space-y-0 overflow-auto border-t border-border pb-2">
                    {household?.charges.map((charge) => (
                      <div
                        key={charge.id}
                        className="grid items-center px-3 py-2 text-xs"
                        style={{
                          gridTemplateColumns: `minmax(0,1.4fr) repeat(${members.length}, minmax(0,1fr))`,
                        }}
                      >
                        <div className="min-w-0 pr-2">
                          <p className="truncate text-foreground">
                            {charge.description}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {format(new Date(charge.date), "dd/MM", {
                              locale: ptBR,
                            })}
                          </p>
                        </div>
                        {members.map((member, index) => (
                          <p
                            key={member.id}
                            className={cn(
                              "text-center tabular-nums",
                              member.id === charge.personId
                                ? cn(
                                    "font-semibold",
                                    personStyles[index % personStyles.length]
                                  )
                                : "text-muted-foreground/40"
                            )}
                          >
                            {member.id === charge.personId
                              ? formatCurrency(charge.amount)
                              : "—"}
                          </p>
                        ))}
                      </div>
                    ))}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            ) : null}
          </>
        )}
      </section>

      <Dialog open={defineOpen} onOpenChange={setDefineOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Definir gastos da casa</DialogTitle>
            <DialogDescription>
              Escolha as pessoas das colunas, o que divide na metade e como o
              cartão entra na tabela.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <section className="space-y-2">
              <p className="text-sm font-semibold text-foreground">
                1. Pessoas nas colunas
              </p>
              {members.length >= 2 ? (
                <div className="flex flex-wrap gap-2">
                  {members.map((member, index) => (
                    <span
                      key={member.id}
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-medium",
                        personStyles[index % personStyles.length]
                      )}
                    >
                      {member.name.split(" ")[0]}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  As colunas vêm das pessoas do cartão compartilhado.
                </p>
              )}
              {sharedCard ? (
                <p className="text-xs text-muted-foreground">
                  Agora usam o cartão {sharedCard.name}. Para mudar quem
                  aparece, compartilhe ou tire o compartilhamento nesse cartão.
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Compartilhe um cartão de crédito com a outra pessoa. As
                  colunas passam a ser vocês dois.
                </p>
              )}
              {onOpenCards ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={() => {
                    setDefineOpen(false);
                    onOpenCards();
                  }}
                >
                  <CreditCard className="h-4 w-4" />
                  Ir para cartões
                </Button>
              ) : null}
            </section>

            <section className="space-y-2">
              <p className="text-sm font-semibold text-foreground">
                2. Contas pela metade
              </p>
              <p className="text-xs text-muted-foreground">
                Ligue o que é da casa (luz, internet, condomínio). O valor total
                da conta é partido igualmente nas colunas.
              </p>
              {bills.length === 0 ? (
                <p className="rounded-xl bg-muted/60 px-3 py-3 text-sm text-muted-foreground">
                  Ainda não há contas neste mês. Em Pendências, adicione a conta
                  e marque Dividir com a casa.
                </p>
              ) : (
                <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">
                  {bills.map((bill) => (
                    <div
                      key={bill.id}
                      className="flex items-center gap-3 px-3 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {bill.name}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {formatCurrency(bill.amount)}
                        </p>
                      </div>
                      <Switch
                        checked={bill.split}
                        disabled={savingId === bill.id}
                        onCheckedChange={(checked) =>
                          void toggleSplit(bill.id, checked)
                        }
                        aria-label={`Dividir ${bill.name}`}
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-2">
              <p className="text-sm font-semibold text-foreground">
                3. Cartão de crédito
              </p>
              <p className="text-sm text-muted-foreground">
                O cartão não vai pela metade. Cada compra fica na coluna de quem
                lançou (cupom QR, despesa ou lista). Quem pagou no cartão
                compartilhado aparece no nome do lançamento.
              </p>
            </section>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
