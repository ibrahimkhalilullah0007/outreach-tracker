import mongoose from "mongoose";

const activitySchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    date: { type: String, required: true },
    text: { type: String, required: true },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    demo: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const UserModel = mongoose.model("User", userSchema);

const prospectSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, index: true },
    website: { type: String, required: true, trim: true },
    contactName: { type: String, default: "" },
    contactRole: { type: String, default: "" },
    email: { type: String, default: "" },
    category: { type: String, default: "Business" },
    status: {
      type: String,
      enum: ["new", "contacted", "replied", "won", "lost"],
      default: "new",
    },
    priority: {
      type: String,
      enum: ["high", "medium", "low"],
      default: "medium",
    },
    opportunity: { type: String, default: "Guest article" },
    domainRating: { type: Number, default: 0, min: 0, max: 100 },
    notes: { type: String, default: "" },
    nextFollowUpDate: { type: String, default: null },
    lastContactedDate: { type: String, default: null },
    activity: { type: [activitySchema], default: [] },
  },
  { timestamps: true },
);

export const ProspectModel = mongoose.model("Prospect", prospectSchema);

export async function connectDb(uri?: string): Promise<boolean> {
  if (!uri) return false;
  await mongoose.connect(uri);
  return true;
}
