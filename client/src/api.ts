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

const base = "http://localhost:4000";
const storageKey = "outreachTrackerDemoProspects";

function dateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

const seed: Prospect[] = [
  {
    id: "sample1",
    website: "example-shop.com",
    contactName: "Sample Owner",
    email: "hello@example-shop.com",
    status: "new",
    notes: "Sample prospect. Replace with a real outreach target.",
    nextFollowUpDate: dateOffset(0),
    createdAt: new Date().toISOString(),
  },
  {
    id: "sample2",
    website: "example-blog.com",
    contactName: "Sample Editor",
    email: "editor@example-blog.com",
    status: "contacted",
    notes: "Sample prospect. First message sent, waiting for a reply.",
    nextFollowUpDate: dateOffset(2),
    createdAt: new Date().toISOString(),
  },
  {
    id: "sample3",
    website: "example-agency.com",
    contactName: "Sample Manager",
    email: "team@example-agency.com",
    status: "replied",
    notes: "Sample prospect. Replied once, follow up with a useful idea.",
    nextFollowUpDate: dateOffset(-1),
    createdAt: new Date().toISOString(),
  },
];

function readLocal(): Prospect[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) return JSON.parse(raw) as Prospect[];
  } catch {
    return [...seed];
  }
  localStorage.setItem(storageKey, JSON.stringify(seed));
  return [...seed];
}

function writeLocal(list: Prospect[]): void {
  localStorage.setItem(storageKey, JSON.stringify(list));
}

async function request(path: string, options?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1500);
  try {
    return await fetch(`${base}${path}`, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchProspects(): Promise<Prospect[]> {
  try {
    const res = await request("/api/prospects");
    if (!res.ok) throw new Error("Could not load prospects");
    return (await res.json()) as Prospect[];
  } catch {
    return readLocal();
  }
}

export async function createProspect(input: {
  website: string;
  contactName: string;
  email: string;
  notes: string;
  nextFollowUpDate: string | null;
}): Promise<Prospect> {
  try {
    const res = await request("/api/prospects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error("Could not add prospect");
    return (await res.json()) as Prospect;
  } catch {
    const created: Prospect = {
      id: `prospect${Date.now()}`,
      website: input.website.trim(),
      contactName: input.contactName.trim(),
      email: input.email.trim(),
      status: "new",
      notes: input.notes.trim(),
      nextFollowUpDate: input.nextFollowUpDate,
      createdAt: new Date().toISOString(),
    };
    writeLocal([...readLocal(), created]);
    return created;
  }
}

export async function updateProspect(
  id: string,
  patch: { status?: ProspectStatus; notes?: string; nextFollowUpDate?: string | null }
): Promise<Prospect> {
  try {
    const res = await request(`/api/prospects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) throw new Error("Could not update prospect");
    return (await res.json()) as Prospect;
  } catch {
    const list = readLocal().map((p) => (p.id === id ? { ...p, ...patch } : p));
    writeLocal(list);
    const found = list.find((p) => p.id === id);
    if (!found) throw new Error("Prospect not found");
    return found;
  }
}

export async function changeStatus(id: string, status: ProspectStatus): Promise<Prospect> {
  return updateProspect(id, { status });
}
