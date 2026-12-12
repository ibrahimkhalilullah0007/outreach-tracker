import { Prospect, ProspectStatus } from "./types";

// Sample data only. These are example websites, not real clients.
const seed: Prospect[] = [
  {
    id: "sample-1",
    website: "example-shop.com",
    contactName: "Sample Owner",
    email: "hello@example-shop.com",
    status: "new",
    notes: "Sample prospect. Replace with a real outreach target.",
    nextFollowUpDate: null,
    createdAt: new Date().toISOString(),
  },
  {
    id: "sample-2",
    website: "example-blog.com",
    contactName: "Sample Editor",
    email: "editor@example-blog.com",
    status: "contacted",
    notes: "Sample prospect. First message sent, waiting for a reply.",
    nextFollowUpDate: null,
    createdAt: new Date().toISOString(),
  },
  {
    id: "sample-3",
    website: "example-agency.com",
    contactName: "Sample Manager",
    email: "team@example-agency.com",
    status: "replied",
    notes: "Sample prospect. Replied once, follow up with a useful idea.",
    nextFollowUpDate: null,
    createdAt: new Date().toISOString(),
  },
];

let prospects: Prospect[] = [...seed];
let nextId = 4;

export function listProspects(): Prospect[] {
  return prospects;
}

export function addProspect(input: {
  website: string;
  contactName?: string;
  email?: string;
  notes?: string;
  nextFollowUpDate?: string | null;
}): Prospect {
  const prospect: Prospect = {
    id: `prospect-${nextId++}`,
    website: input.website.trim(),
    contactName: (input.contactName || "").trim(),
    email: (input.email || "").trim(),
    status: "new",
    notes: (input.notes || "").trim(),
    nextFollowUpDate: input.nextFollowUpDate || null,
    createdAt: new Date().toISOString(),
  };
  prospects.push(prospect);
  return prospect;
}

export function updateProspect(
  id: string,
  patch: { status?: ProspectStatus; notes?: string; nextFollowUpDate?: string | null }
): Prospect | null {
  const found = prospects.find((p) => p.id === id);
  if (!found) return null;
  if (patch.status) found.status = patch.status;
  if (typeof patch.notes === "string") found.notes = patch.notes;
  if (patch.nextFollowUpDate !== undefined) found.nextFollowUpDate = patch.nextFollowUpDate;
  return found;
}

export function deleteProspect(id: string): boolean {
  const before = prospects.length;
  prospects = prospects.filter((p) => p.id !== id);
  return prospects.length < before;
}
