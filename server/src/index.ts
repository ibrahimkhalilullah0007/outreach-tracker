import express from "express";
import cors from "cors";
import { addProspect, deleteProspect, listProspects, updateProspect, ProspectInput } from "./store";
import { connectDb } from "./db";
import { cleanActivity, isDateKey, isPriority, isStatus } from "./types";

const app = express();
app.use(cors());
app.use(express.json());

const port = Number(process.env.PORT || 4000);

function readInput(body: Record<string, unknown>): { input?: ProspectInput; error?: string } {
  const followUp = body.nextFollowUpDate;
  const lastContacted = body.lastContactedDate;
  if (followUp !== undefined && followUp !== null && followUp !== "" && !isDateKey(followUp)) {
    return { error: "nextFollowUpDate must be a date like 2026-12-15" };
  }
  if (lastContacted !== undefined && lastContacted !== null && lastContacted !== "" && !isDateKey(lastContacted)) {
    return { error: "lastContactedDate must be a date like 2026-12-15" };
  }
  if (body.status !== undefined && !isStatus(body.status)) {
    return { error: "status must be new, contacted, replied, won or lost" };
  }
  if (body.priority !== undefined && !isPriority(body.priority)) {
    return { error: "priority must be high, medium or low" };
  }
  if (
    body.domainRating !== undefined &&
    (typeof body.domainRating !== "number" || body.domainRating < 0 || body.domainRating > 100)
  ) {
    return { error: "domainRating must be a number from 0 to 100" };
  }
  const text = (value: unknown) => (typeof value === "string" ? value : undefined);
  return {
    input: {
      website: text(body.website) ?? "",
      contactName: text(body.contactName),
      contactRole: text(body.contactRole),
      email: text(body.email),
      category: text(body.category),
      status: isStatus(body.status) ? body.status : undefined,
      priority: isPriority(body.priority) ? body.priority : undefined,
      opportunity: text(body.opportunity),
      domainRating: typeof body.domainRating === "number" ? body.domainRating : undefined,
      notes: text(body.notes),
      nextFollowUpDate: followUp === undefined ? undefined : followUp === "" ? null : (followUp as string | null),
      lastContactedDate:
        lastContacted === undefined ? undefined : lastContacted === "" ? null : (lastContacted as string | null),
      activity: body.activity === undefined ? undefined : cleanActivity(body.activity),
    },
  };
}

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/prospects", (_req, res) => {
  res.json(listProspects());
});

app.post("/api/prospects", (req, res) => {
  const { input, error } = readInput(req.body ?? {});
  if (error || !input) {
    res.status(400).json({ error: error ?? "Invalid prospect" });
    return;
  }
  if (!input.website.trim()) {
    res.status(400).json({ error: "website is required" });
    return;
  }
  res.status(201).json(addProspect(input));
});

app.patch("/api/prospects/:id", (req, res) => {
  const { input, error } = readInput(req.body ?? {});
  if (error || !input) {
    res.status(400).json({ error: error ?? "Invalid prospect" });
    return;
  }
  const updated = updateProspect(req.params.id, input);
  if (!updated) {
    res.status(404).json({ error: "prospect not found" });
    return;
  }
  res.json(updated);
});

app.delete("/api/prospects/:id", (req, res) => {
  const removed = deleteProspect(req.params.id);
  if (!removed) {
    res.status(404).json({ error: "prospect not found" });
    return;
  }
  res.status(204).send();
});

async function start() {
  const connected = await connectDb(process.env.MONGO_URI).catch(() => false);
  console.log(connected ? "MongoDB connected" : "Using in memory store. Set MONGO_URI to use MongoDB.");
  app.listen(port, () => {
    console.log(`Outreach Tracker API on http://localhost:${port}`);
  });
}

start();
