import express from "express";
import cors from "cors";
import { addProspect, deleteProspect, listProspects, updateProspect } from "./store";
import { connectDb } from "./db";
import { isFollowUpDate, isStatus } from "./types";

const app = express();
app.use(cors());
app.use(express.json());

const port = Number(process.env.PORT || 4000);

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/prospects", (_req, res) => {
  res.json(listProspects());
});

app.post("/api/prospects", (req, res) => {
  const website = typeof req.body?.website === "string" ? req.body.website.trim() : "";
  if (!website) {
    res.status(400).json({ error: "website is required" });
    return;
  }
  const followUp = req.body?.nextFollowUpDate;
  if (followUp !== undefined && followUp !== null && followUp !== "" && !isFollowUpDate(followUp)) {
    res.status(400).json({ error: "nextFollowUpDate must be a date like 2026-12-15" });
    return;
  }
  const created = addProspect({
    website,
    contactName: req.body?.contactName,
    email: req.body?.email,
    notes: req.body?.notes,
    nextFollowUpDate: followUp || null,
  });
  res.status(201).json(created);
});

app.patch("/api/prospects/:id", (req, res) => {
  if (req.body?.status !== undefined && !isStatus(req.body.status)) {
    res.status(400).json({ error: "status must be new, contacted, replied, won or lost" });
    return;
  }
  const followUp = req.body?.nextFollowUpDate;
  if (followUp !== undefined && followUp !== null && followUp !== "" && !isFollowUpDate(followUp)) {
    res.status(400).json({ error: "nextFollowUpDate must be a date like 2026-12-15" });
    return;
  }
  const updated = updateProspect(req.params.id, {
    status: req.body?.status,
    notes: req.body?.notes,
    nextFollowUpDate: followUp === undefined ? undefined : followUp || null,
  });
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
