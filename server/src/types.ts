export type ProspectStatus = "new" | "contacted" | "replied" | "won" | "lost";
export type Priority = "high" | "medium" | "low";

export interface ActivityNote {
  id: string;
  date: string;
  text: string;
}

export interface Prospect {
  id: string;
  website: string;
  contactName: string;
  contactRole: string;
  email: string;
  category: string;
  status: ProspectStatus;
  priority: Priority;
  opportunity: string;
  domainRating: number;
  notes: string;
  nextFollowUpDate: string | null;
  lastContactedDate: string | null;
  createdAt: string;
  activity: ActivityNote[];
  ownerId?: string;
}

export const STATUSES: ProspectStatus[] = ["new", "contacted", "replied", "won", "lost"];
export const PRIORITIES: Priority[] = ["high", "medium", "low"];

export function isStatus(value: unknown): value is ProspectStatus {
  return typeof value === "string" && (STATUSES as string[]).includes(value);
}

export function isPriority(value: unknown): value is Priority {
  return typeof value === "string" && (PRIORITIES as string[]).includes(value);
}

export function isDateKey(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function cleanActivity(value: unknown): ActivityNote[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (entry): entry is ActivityNote =>
        typeof entry === "object" &&
        entry !== null &&
        typeof (entry as ActivityNote).id === "string" &&
        isDateKey((entry as ActivityNote).date) &&
        typeof (entry as ActivityNote).text === "string",
    )
    .slice(0, 200)
    .map((entry) => ({ id: entry.id, date: entry.date, text: entry.text.slice(0, 1000) }));
}
