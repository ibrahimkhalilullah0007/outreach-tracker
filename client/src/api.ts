import type { Prospect } from "./model";
import { sampleProspects } from "./sampleData";

export type { Prospect, ProspectStatus } from "./model";

const base = "http://localhost:4000";
const storageKey = "outreachTrackerDemoProspectsV2";

export type ProspectInput = Omit<Prospect, "id" | "createdAt" | "activity">;

function normalise(raw: Partial<Prospect> & { id: string; website: string }): Prospect {
  return {
    id: raw.id,
    website: raw.website,
    contactName: raw.contactName ?? "",
    contactRole: raw.contactRole ?? "",
    email: raw.email ?? "",
    category: raw.category ?? "Business",
    status: raw.status ?? "new",
    priority: raw.priority ?? "medium",
    opportunity: raw.opportunity ?? "Guest article",
    domainRating: typeof raw.domainRating === "number" ? raw.domainRating : 0,
    notes: raw.notes ?? "",
    nextFollowUpDate: raw.nextFollowUpDate ?? null,
    lastContactedDate: raw.lastContactedDate ?? null,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    activity: Array.isArray(raw.activity) ? raw.activity : [],
  };
}

function readLocal(): Prospect[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as Prospect[];
      if (Array.isArray(parsed)) return parsed.map(normalise);
    }
  } catch {
    // Fall through to a fresh sample set below.
  }
  const seed = sampleProspects();
  writeLocal(seed);
  return seed;
}

function writeLocal(list: Prospect[]): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(list));
  } catch {
    // Storage can be unavailable in some browser modes. The in memory
    // list still keeps the demo working for the current visit.
  }
}

async function request(path: string, options?: RequestInit, token?: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1500);
  try {
    return await fetch(`${base}${path}`, {
      ...options,
      headers: {
        ...(options?.headers ?? {}),
        ...(token && token !== "demo" ? { Authorization: `Bearer ${token}` } : {}),
      },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export interface LoadResult {
  prospects: Prospect[];
  mode: "server" | "demo";
}

export async function fetchProspects(token?: string): Promise<LoadResult> {
  try {
    const res = await request("/api/prospects", undefined, token);
    if (!res.ok) throw new Error("Could not load prospects");
    const data = (await res.json()) as Prospect[];
    return { prospects: data.map(normalise), mode: "server" };
  } catch {
    return { prospects: readLocal(), mode: "demo" };
  }
}

export async function createProspect(input: ProspectInput, mode: "server" | "demo", token?: string): Promise<Prospect> {
  if (mode === "server") {
    try {
      const res = await request(
        "/api/prospects",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        },
        token,
      );
      if (!res.ok) throw new Error("Could not add prospect");
      return normalise((await res.json()) as Prospect);
    } catch {
      // Save locally so work is never lost when the API drops out.
    }
  }
  const created: Prospect = {
    ...input,
    id: `prospect${Date.now()}`,
    createdAt: new Date().toISOString(),
    activity: [
      { id: `note${Date.now()}`, date: new Date().toISOString().slice(0, 10), text: "Added to the pipeline." },
    ],
  };
  writeLocal([...readLocal(), created]);
  return created;
}

export async function saveProspect(prospect: Prospect, mode: "server" | "demo", token?: string): Promise<Prospect> {
  if (mode === "server") {
    try {
      const res = await request(
        `/api/prospects/${prospect.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(prospect),
        },
        token,
      );
      if (!res.ok) throw new Error("Could not update prospect");
      return normalise((await res.json()) as Prospect);
    } catch {
      // Keep the local copy in step below.
    }
  }
  writeLocal(readLocal().map((item) => (item.id === prospect.id ? prospect : item)));
  return prospect;
}

export async function deleteProspect(id: string, mode: "server" | "demo", token?: string): Promise<void> {
  if (mode === "server") {
    try {
      await request(`/api/prospects/${id}`, { method: "DELETE" }, token);
    } catch {
      // The local removal below still applies.
    }
  }
  writeLocal(readLocal().filter((item) => item.id !== id));
}

export function resetDemoData(): Prospect[] {
  const seed = sampleProspects();
  writeLocal(seed);
  return seed;
}
