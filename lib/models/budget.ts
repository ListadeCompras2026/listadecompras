import { Schema, model, models, type InferSchemaType } from "mongoose";

const envelopeSchema = new Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    percentage: { type: Number, required: true, min: 0, max: 100 },
  },
  { _id: false }
);

const budgetSettingsSchema = new Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    salary: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    envelopes: {
      type: [envelopeSchema],
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const budgetEntrySchema = new Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    envelopeId: {
      type: String,
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    year: {
      type: Number,
      required: true,
      index: true,
    },
    month: {
      type: Number,
      required: true,
      min: 0,
      max: 11,
      index: true,
    },
    recurring: {
      type: Boolean,
      required: true,
      default: false,
    },
    source: {
      type: String,
      enum: ["manual", "house"],
      required: true,
      default: "manual",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

budgetEntrySchema.index({ userId: 1, year: 1, month: 1 });

export type BudgetSettingsDocument = InferSchemaType<
  typeof budgetSettingsSchema
> & { _id: string };

export type BudgetEntryDocument = InferSchemaType<typeof budgetEntrySchema> & {
  _id: string;
};

if (models.BudgetSettings) {
  delete models.BudgetSettings;
}
if (models.BudgetEntry) {
  delete models.BudgetEntry;
}

export const BudgetSettingsModel =
  models.BudgetSettings || model("BudgetSettings", budgetSettingsSchema);

export const BudgetEntryModel =
  models.BudgetEntry || model("BudgetEntry", budgetEntrySchema);
