export type ProspectStatus = "new" | "contacted" | "replied" | "won" | "lost";
export type Priority = "high" | "medium" | "low";
export type Opportunity =
  "Guest article" | "Resource page" | "Broken link" | "Digital PR" | "Partnership" | "Directory listing";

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
  opportunity: Opportunity;
  domainRating: number;
  notes: string;
  nextFollowUpDate: string | null;
  lastContactedDate: string | null;
  createdAt: string;
  activity: ActivityNote[];
}

export const STAGES: { value: ProspectStatus; label: string; hint: string }[] = [
  { value: "new", label: "New", hint: "Found, not contacted yet" },
  { value: "contacted", label: "Contacted", hint: "First message sent" },
  { value: "replied", label: "Replied", hint: "Conversation is open" },
  { value: "won", label: "Won", hint: "Link or placement secured" },
  { value: "lost", label: "Lost", hint: "Closed with no placement" },
];

export const CATEGORIES = [
  "Health and wellness",
  "Technology",
  "Business",
  "Education",
  "Travel",
  "Food",
  "Finance",
  "Lifestyle",
];

export const OPPORTUNITIES: Opportunity[] = [
  "Guest article",
  "Resource page",
  "Broken link",
  "Digital PR",
  "Partnership",
  "Directory listing",
];

export const PRIORITIES: Priority[] = ["high", "medium", "low"];

export function stageLabel(status: ProspectStatus): string {
  return STAGES.find((stage) => stage.value === status)?.label ?? status;
}

export function todayKey(): string {
  return toDateKey(new Date());
}

export function toDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function dateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

export type DueState = "overdue" | "today" | "soon" | "later" | "none" | "closed";

export function dueState(prospect: Prospect): DueState {
  if (prospect.status === "won" || prospect.status === "lost") return "closed";
  if (!prospect.nextFollowUpDate) return "none";
  const today = todayKey();
  if (prospect.nextFollowUpDate < today) return "overdue";
  if (prospect.nextFollowUpDate === today) return "today";
  const soonLimit = dateOffset(3);
  if (prospect.nextFollowUpDate <= soonLimit) return "soon";
  return "later";
}

export function daysBetween(fromKey: string, toKey: string): number {
  const from = new Date(`${fromKey}T00:00:00`);
  const to = new Date(`${toKey}T00:00:00`);
  return Math.round((to.getTime() - from.getTime()) / 86400000);
}

export function dueLabel(prospect: Prospect): string {
  const state = dueState(prospect);
  if (state === "closed") return prospect.status === "won" ? "Placement secured" : "Closed";
  if (state === "none" || !prospect.nextFollowUpDate) return "No date set";
  const diff = daysBetween(todayKey(), prospect.nextFollowUpDate);
  if (diff < 0) return diff === -1 ? "Overdue by 1 day" : `Overdue by ${Math.abs(diff)} days`;
  if (diff === 0) return "Due today";
  if (diff === 1) return "Due tomorrow";
  return `Due in ${diff} days`;
}

export function formatDate(key: string | null): string {
  if (!key) return "Not set";
  const date = new Date(`${key}T00:00:00`);
  if (Number.isNaN(date.getTime())) return key;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export interface PipelineSummary {
  total: number;
  active: number;
  dueToday: number;
  overdue: number;
  contactedEver: number;
  replies: number;
  replyRate: number;
  won: number;
  lost: number;
  winRate: number;
  averageRating: number;
  stageCounts: Record<ProspectStatus, number>;
}

export function summarise(prospects: Prospect[]): PipelineSummary {
  const stageCounts: Record<ProspectStatus, number> = {
    new: 0,
    contacted: 0,
    replied: 0,
    won: 0,
    lost: 0,
  };
  for (const prospect of prospects) stageCounts[prospect.status] += 1;
  const contactedEver = prospects.length - stageCounts.new;
  const replies = stageCounts.replied + stageCounts.won;
  const closed = stageCounts.won + stageCounts.lost;
  const ratingTotal = prospects.reduce((sum, prospect) => sum + prospect.domainRating, 0);
  return {
    total: prospects.length,
    active: prospects.length - closed,
    dueToday: prospects.filter((prospect) => dueState(prospect) === "today").length,
    overdue: prospects.filter((prospect) => dueState(prospect) === "overdue").length,
    contactedEver,
    replies,
    replyRate: contactedEver === 0 ? 0 : Math.round((replies / contactedEver) * 100),
    won: stageCounts.won,
    lost: stageCounts.lost,
    winRate: closed === 0 ? 0 : Math.round((stageCounts.won / closed) * 100),
    averageRating: prospects.length === 0 ? 0 : Math.round(ratingTotal / prospects.length),
    stageCounts,
  };
}

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function prospectsToCsv(prospects: Prospect[]): string {
  const header = [
    "Website",
    "Contact name",
    "Contact role",
    "Email",
    "Category",
    "Stage",
    "Priority",
    "Opportunity",
    "Domain rating",
    "Last contacted",
    "Next follow up",
    "Notes",
  ];
  const rows = prospects.map((prospect) =>
    [
      prospect.website,
      prospect.contactName,
      prospect.contactRole,
      prospect.email,
      prospect.category,
      stageLabel(prospect.status),
      prospect.priority,
      prospect.opportunity,
      prospect.domainRating,
      prospect.lastContactedDate ?? "",
      prospect.nextFollowUpDate ?? "",
      prospect.notes,
    ]
      .map(csvCell)
      .join(","),
  );
  return [header.join(","), ...rows].join("\n");
}

export interface ProspectFilters {
  search: string;
  stage: ProspectStatus | "all";
  category: string;
  priority: Priority | "all";
  due: DueState | "all";
}

export type ProspectSortKey = "followUp" | "rating" | "newest" | "website" | "priority";

const priorityRank: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export function filterProspects(prospects: Prospect[], filters: ProspectFilters): Prospect[] {
  const query = filters.search.trim().toLowerCase();
  return prospects.filter((prospect) => {
    if (filters.stage !== "all" && prospect.status !== filters.stage) return false;
    if (filters.category !== "all" && prospect.category !== filters.category) return false;
    if (filters.priority !== "all" && prospect.priority !== filters.priority) return false;
    if (filters.due !== "all" && dueState(prospect) !== filters.due) return false;
    if (!query) return true;
    const haystack = [
      prospect.website,
      prospect.contactName,
      prospect.contactRole,
      prospect.email,
      prospect.category,
      prospect.opportunity,
      prospect.notes,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(query);
  });
}

export function sortProspects(prospects: Prospect[], sortKey: ProspectSortKey): Prospect[] {
  return [...prospects].sort((a, b) => {
    if (sortKey === "rating") return b.domainRating - a.domainRating;
    if (sortKey === "newest") return b.createdAt.localeCompare(a.createdAt);
    if (sortKey === "website") return a.website.localeCompare(b.website);
    if (sortKey === "priority") return priorityRank[a.priority] - priorityRank[b.priority];
    const aDate = a.nextFollowUpDate ?? "9999-12-31";
    const bDate = b.nextFollowUpDate ?? "9999-12-31";
    return aDate.localeCompare(bDate);
  });
}

// Moving a prospect to a closed stage clears the follow up date, since
// there is nothing left to chase. Every move is written to the activity
// timeline so the history stays honest.
export function applyStageChange(prospect: Prospect, status: ProspectStatus, today: string = todayKey()): Prospect {
  if (status === prospect.status) return prospect;
  return {
    ...prospect,
    status,
    nextFollowUpDate: status === "won" || status === "lost" ? null : prospect.nextFollowUpDate,
    activity: [
      ...prospect.activity,
      {
        id: `note${Date.now()}`,
        date: today,
        text: `Moved from ${stageLabel(prospect.status)} to ${stageLabel(status)}.`,
      },
    ],
  };
}

export function markContactedToday(prospect: Prospect, today: string = todayKey()): Prospect {
  const followUp = new Date(`${today}T00:00:00`);
  followUp.setDate(followUp.getDate() + 4);
  return {
    ...prospect,
    status: prospect.status === "new" ? "contacted" : prospect.status,
    lastContactedDate: today,
    nextFollowUpDate: toDateKey(followUp),
    activity: [
      ...prospect.activity,
      { id: `note${Date.now()}`, date: today, text: "Message sent. Follow up set for four days from now." },
    ],
  };
}

export interface ProspectFieldErrors {
  website?: string;
  email?: string;
  domainRating?: string;
  nextFollowUpDate?: string;
}

export function cleanWebsite(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");
}

export function validateProspectFields(fields: {
  website: string;
  email: string;
  domainRating: number;
  nextFollowUpDate: string;
  lastContactedDate: string;
}): ProspectFieldErrors {
  const errors: ProspectFieldErrors = {};
  const website = cleanWebsite(fields.website);
  if (!website) errors.website = "Add the website you want to reach.";
  else if (!/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/.test(website))
    errors.website = "Use a plain domain such as example.com.";
  if (fields.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim()))
    errors.email = "That email does not look complete.";
  if (Number.isNaN(fields.domainRating) || fields.domainRating < 0 || fields.domainRating > 100)
    errors.domainRating = "Use a number from 0 to 100.";
  if (fields.nextFollowUpDate && fields.lastContactedDate && fields.nextFollowUpDate < fields.lastContactedDate)
    errors.nextFollowUpDate = "The follow up date sits before the last contact date.";
  return errors;
}
