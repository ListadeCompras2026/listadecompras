import { Schema, model, models, type InferSchemaType } from "mongoose";

const passkeySchema = new Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    credentialId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    publicKey: {
      type: String,
      required: true,
    },
    counter: {
      type: Number,
      required: true,
      default: 0,
    },
    transports: {
      type: [String],
      required: false,
      default: [],
    },
    deviceType: {
      type: String,
      required: false,
    },
    backedUp: {
      type: Boolean,
      required: false,
      default: false,
    },
    webauthnUserId: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

passkeySchema.index({ userId: 1, credentialId: 1 }, { unique: true });

export type PasskeyDocument = InferSchemaType<typeof passkeySchema> & {
  _id: string;
};

export const PasskeyModel = models.Passkey || model("Passkey", passkeySchema);
