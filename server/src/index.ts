import express from "express";
import cors from "cors";
import { addProspect, deleteProspect, listProspects, updateProspect, ProspectInput } from "./store";
import { connectDb } from "./db";
import { cleanActivity, isDateKey, isPriority, isStatus } from "./types";
import {
  authRateLimit,
  findUserForLogin,
  isValidEmail,
  normaliseEmail,
  publicUser,
  registerUser,
  requireAuth,
  signToken,
  validateCredentials,
  type AuthRequest,
} from "./auth";

const app = express();
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "100kb" }));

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
  if (typeof body.email === "string" && body.email.trim() && !isValidEmail(normaliseEmail(body.email))) {
    return { error: "email must be a valid email address" };
  }
  const text = (value: unknown, max = 300) =>
    typeof value === "string" ? value.slice(0, max) : undefined;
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
      notes: text(body.notes, 2000),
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

app.post("/api/auth/register", authRateLimit, (req, res) => {
  const body = req.body ?? {};
  const error = validateCredentials({ ...body, requireName: true });
  if (error) {
    res.status(400).json({ error });
    return;
  }
  const user = registerUser(String(body.name), String(body.email), String(body.password));
  if (!user) {
    res.status(409).json({ error: "an account with this email already exists" });
    return;
  }
  const profile = publicUser(user);
  res.status(201).json({ user: profile, token: signToken(profile) });
});

app.post("/api/auth/login", authRateLimit, (req, res) => {
  const body = req.body ?? {};
  const error = validateCredentials(body);
  if (error) {
    res.status(400).json({ error });
    return;
  }
  const user = findUserForLogin(String(body.email), String(body.password));
  if (!user) {
    res.status(401).json({ error: "email or password is not correct" });
    return;
  }
  const profile = publicUser(user);
  res.json({ user: profile, token: signToken(profile) });
});

app.get("/api/auth/me", requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.user });
});

app.use("/api/prospects", requireAuth);

app.get("/api/prospects", (req: AuthRequest, res) => {
  res.json(listProspects(req.user!.id));
});

app.post("/api/prospects", (req: AuthRequest, res) => {
  const { input, error } = readInput(req.body ?? {});
  if (error || !input) {
    res.status(400).json({ error: error ?? "Invalid prospect" });
    return;
  }
  if (!input.website.trim()) {
    res.status(400).json({ error: "website is required" });
    return;
  }
  res.status(201).json(addProspect(input, req.user!.id));
});

app.patch("/api/prospects/:id", (req: AuthRequest, res) => {
  const { input, error } = readInput(req.body ?? {});
  if (error || !input) {
    res.status(400).json({ error: error ?? "Invalid prospect" });
    return;
  }
  const updated = updateProspect(req.params.id, input, req.user!.id);
  if (!updated) {
    res.status(404).json({ error: "prospect not found" });
    return;
  }
  res.json(updated);
});

app.delete("/api/prospects/:id", (req: AuthRequest, res) => {
  const removed = deleteProspect(req.params.id, req.user!.id);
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
