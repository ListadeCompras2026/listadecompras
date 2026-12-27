export function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function parseMoney(value: string) {
  const normalized = value
    .replace(/\s/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  const amount = Number.parseFloat(normalized);
  return Number.isFinite(amount) ? amount : Number.NaN;
}

export function parseBrNumber(value: string) {
  const normalized = value.trim().replace(/\./g, "").replace(",", ".");
  const amount = Number.parseFloat(normalized);
  return Number.isFinite(amount) ? amount : Number.NaN;
}

export function roundMoney(amount: number) {
  return Math.round(amount * 100) / 100;
}

export function splitAmount(amount: number, parts: number): number[] {
  if (parts <= 0) return [];
  if (parts === 1) return [roundMoney(amount)];
  const cents = Math.round(amount * 100);
  const base = Math.floor(cents / parts);
  const remainder = cents - base * parts;
  return Array.from({ length: parts }, (_, index) => {
    const extra = index === parts - 1 ? remainder : 0;
    return (base + extra) / 100;
  });
}
