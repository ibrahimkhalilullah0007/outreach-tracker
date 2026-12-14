import { ActivityNote, Priority, Prospect, ProspectStatus } from "./types";
import { DEMO_USER_ID } from "./auth";

function dateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// Sample data only. These are invented example websites, not real clients.
const seed: Prospect[] = [
  {
    id: "sample01",
    website: "harborhealth.example",
    contactName: "Maya Rahman",
    contactRole: "Editor",
    email: "maya@harborhealth.example",
    category: "Health and wellness",
    status: "replied",
    priority: "high",
    opportunity: "Guest article",
    domainRating: 58,
    notes: "Asked for two headline ideas about sleep routines for shift workers.",
    nextFollowUpDate: dateOffset(-2),
    lastContactedDate: dateOffset(-6),
    createdAt: new Date().toISOString(),
    ownerId: DEMO_USER_ID,
    activity: [{ id: "sample01note0", date: dateOffset(-6), text: "Sent first pitch with two headline options." }],
  },
  {
    id: "sample02",
    website: "cloudledger.example",
    contactName: "Tom Alvarez",
    contactRole: "Content lead",
    email: "tom@cloudledger.example",
    category: "Finance",
    status: "contacted",
    priority: "high",
    opportunity: "Resource page",
    domainRating: 64,
    notes: "Their small business tools page lists invoicing guides. Ours fits the gap.",
    nextFollowUpDate: dateOffset(0),
    lastContactedDate: dateOffset(-4),
    createdAt: new Date().toISOString(),
    ownerId: DEMO_USER_ID,
    activity: [{ id: "sample02note0", date: dateOffset(-4), text: "Sent a short message pointing to the exact section." }],
  },
  {
    id: "sample03",
    website: "trailnotes.example",
    contactName: "Priya Nair",
    contactRole: "Founder",
    email: "hello@trailnotes.example",
    category: "Travel",
    status: "new",
    priority: "medium",
    opportunity: "Broken link",
    domainRating: 41,
    notes: "Found three dead links on the hill walking guide. Offer our updated route page.",
    nextFollowUpDate: dateOffset(1),
    lastContactedDate: null,
    createdAt: new Date().toISOString(),
    ownerId: DEMO_USER_ID,
    activity: [],
  },
  {
    id: "sample04",
    website: "devweekly.example",
    contactName: "Jonas Weber",
    contactRole: "Newsletter editor",
    email: "jonas@devweekly.example",
    category: "Technology",
    status: "won",
    priority: "high",
    opportunity: "Digital PR",
    domainRating: 71,
    notes: "Included our survey summary in the Friday roundup with a link to the full piece.",
    nextFollowUpDate: null,
    lastContactedDate: dateOffset(-12),
    createdAt: new Date().toISOString(),
    ownerId: DEMO_USER_ID,
    activity: [{ id: "sample04note0", date: dateOffset(-12), text: "Placement confirmed and link checked live." }],
  },
];

let prospects: Prospect[] = [...seed];
let nextId = 5;

export interface ProspectInput {
  website: string;
  contactName?: string;
  contactRole?: string;
  email?: string;
  category?: string;
  status?: ProspectStatus;
  priority?: Priority;
  opportunity?: string;
  domainRating?: number;
  notes?: string;
  nextFollowUpDate?: string | null;
  lastContactedDate?: string | null;
  activity?: ActivityNote[];
}

export function listProspects(ownerId: string): Prospect[] {
  return prospects.filter((prospect) => prospect.ownerId === ownerId);
}

export function addProspect(input: ProspectInput, ownerId: string): Prospect {
  const prospect: Prospect = {
    id: `prospect${nextId++}`,
    website: input.website.trim(),
    contactName: (input.contactName || "").trim(),
    contactRole: (input.contactRole || "").trim(),
    email: (input.email || "").trim(),
    category: (input.category || "Business").trim(),
    status: input.status || "new",
    priority: input.priority || "medium",
    opportunity: (input.opportunity || "Guest article").trim(),
    domainRating: typeof input.domainRating === "number" ? input.domainRating : 0,
    notes: (input.notes || "").trim(),
    nextFollowUpDate: input.nextFollowUpDate || null,
    lastContactedDate: input.lastContactedDate || null,
    createdAt: new Date().toISOString(),
    ownerId,
    activity: input.activity ?? [],
  };
  prospects.push(prospect);
  return prospect;
}

export function updateProspect(id: string, patch: Partial<ProspectInput>, ownerId: string): Prospect | null {
  const found = prospects.find((p) => p.id === id && p.ownerId === ownerId);
  if (!found) return null;
  if (typeof patch.website === "string" && patch.website.trim()) found.website = patch.website.trim();
  if (typeof patch.contactName === "string") found.contactName = patch.contactName.trim();
  if (typeof patch.contactRole === "string") found.contactRole = patch.contactRole.trim();
  if (typeof patch.email === "string") found.email = patch.email.trim();
  if (typeof patch.category === "string" && patch.category.trim()) found.category = patch.category.trim();
  if (patch.status) found.status = patch.status;
  if (patch.priority) found.priority = patch.priority;
  if (typeof patch.opportunity === "string" && patch.opportunity.trim()) found.opportunity = patch.opportunity.trim();
  if (typeof patch.domainRating === "number") found.domainRating = patch.domainRating;
  if (typeof patch.notes === "string") found.notes = patch.notes;
  if (patch.nextFollowUpDate !== undefined) found.nextFollowUpDate = patch.nextFollowUpDate;
  if (patch.lastContactedDate !== undefined) found.lastContactedDate = patch.lastContactedDate;
  if (patch.activity !== undefined) found.activity = patch.activity;
  return found;
}

export function deleteProspect(id: string, ownerId: string): boolean {
  const before = prospects.length;
  prospects = prospects.filter((p) => !(p.id === id && p.ownerId === ownerId));
  return prospects.length < before;
}
