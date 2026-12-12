import mongoose from "mongoose";

const prospectSchema = new mongoose.Schema(
  {
    website: { type: String, required: true, trim: true },
    contactName: { type: String, default: "" },
    email: { type: String, default: "" },
    status: {
      type: String,
      enum: ["new", "contacted", "replied", "won", "lost"],
      default: "new",
    },
    notes: { type: String, default: "" },
    nextFollowUpDate: { type: String, default: null },
  },
  { timestamps: true }
);

export const ProspectModel = mongoose.model("Prospect", prospectSchema);

export async function connectDb(uri?: string): Promise<boolean> {
  if (!uri) return false;
  await mongoose.connect(uri);
  return true;
}
