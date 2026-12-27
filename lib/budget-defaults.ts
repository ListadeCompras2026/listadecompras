import type { BudgetEnvelope } from "@/lib/types";

export const ESSENTIAL_ENVELOPE_ID = "essencial";
export const HOUSE_ENTRY_NAME = "Despesas casa";

export const DEFAULT_ENVELOPES: BudgetEnvelope[] = [
  { id: "essencial", name: "Essencial", percentage: 60 },
  { id: "educacao", name: "Educação", percentage: 5 },
  { id: "outros", name: "Outros", percentage: 20 },
  { id: "aposentadoria", name: "Aposentadoria", percentage: 5 },
  { id: "superfluo", name: "Superfluo", percentage: 10 },
];

export const HOUSEHOLD_BILL_KEYS = [
  "luz",
  "energia",
  "internet",
  "condominio",
  "agua",
  "gas",
];

export function normalizeBillName(name: string) {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export function isHouseholdBill(_name: string, split?: boolean) {
  return Boolean(split);
}

export function suggestHouseholdSplit(name: string) {
  const normalized = normalizeBillName(name);
  return HOUSEHOLD_BILL_KEYS.some(
    (key) => normalized === key || normalized.includes(key)
  );
}
