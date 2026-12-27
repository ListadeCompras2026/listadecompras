import type { BudgetEntryDocument } from "@/lib/models/budget";
import type { BudgetEntry, BudgetEnvelope } from "@/lib/types";

export function toBudgetEnvelope(envelope: {
  id: string;
  name: string;
  percentage: number;
}): BudgetEnvelope {
  return {
    id: envelope.id,
    name: envelope.name,
    percentage: envelope.percentage,
  };
}

export function toBudgetEntry(doc: BudgetEntryDocument): BudgetEntry {
  return {
    id: String(doc._id),
    envelopeId: doc.envelopeId,
    name: doc.name,
    amount: doc.amount,
    year: doc.year,
    month: doc.month,
    recurring: doc.recurring,
    source: doc.source === "house" ? "house" : "manual",
    createdAt: new Date(doc.createdAt),
    updatedAt: new Date(doc.updatedAt),
  };
}
