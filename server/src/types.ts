export type ProspectStatus = "new" | "contacted" | "replied" | "won" | "lost";

export interface Prospect {
  id: string;
  website: string;
  contactName: string;
  email: string;
  status: ProspectStatus;
  notes: string;
  nextFollowUpDate: string | null;
  createdAt: string;
}

export const STATUSES: ProspectStatus[] = ["new", "contacted", "replied", "won", "lost"];

export function isStatus(value: unknown): value is ProspectStatus {
  return typeof value === "string" && (STATUSES as string[]).includes(value);
}

export function isFollowUpDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}
