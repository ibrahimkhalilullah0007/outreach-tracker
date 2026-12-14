import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import type { NextFunction, Request, Response } from "express";

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  demo: boolean;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  demo: boolean;
}

export interface AuthRequest extends Request {
  user?: PublicUser;
}

export const DEMO_USER_ID = "demo-user";
export const DEMO_EMAIL = "demo@outreach.example";
export const DEMO_PASSWORD = process.env.DEMO_PASSWORD || "demo1234";

const tokenLifetimeSeconds = 60 * 60 * 24 * 7;

function authSecret(): string {
  // Set AUTH_SECRET in the server environment for any real deployment.
  // The fallback keeps the local portfolio demo easy to run.
  return process.env.AUTH_SECRET || "local-demo-secret-change-me";
}

export function normaliseEmail(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

export function validateCredentials(input: {
  name?: unknown;
  email?: unknown;
  password?: unknown;
  requireName?: boolean;
}): string | null {
  if (input.requireName) {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (name.length < 2 || name.length > 80) return "name must be between 2 and 80 characters";
  }
  if (!isValidEmail(normaliseEmail(input.email))) return "a valid email is required";
  const password = typeof input.password === "string" ? input.password : "";
  if (password.length < 8 || password.length > 128) {
    return "password must be between 8 and 128 characters";
  }
  return null;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, expected] = stored.split(":");
  if (!salt || !expected) return false;
  const actual = scryptSync(password, salt, 64);
  const expectedBuffer = Buffer.from(expected, "hex");
  return actual.length === expectedBuffer.length && timingSafeEqual(actual, expectedBuffer);
}

function encode(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

export function signToken(user: PublicUser): string {
  const header = encode({ alg: "HS256", typ: "JWT" });
  const payload = encode({
    sub: user.id,
    name: user.name,
    email: user.email,
    demo: user.demo,
    exp: Math.floor(Date.now() / 1000) + tokenLifetimeSeconds,
  });
  const signature = createHmac("sha256", authSecret()).update(`${header}.${payload}`).digest("base64url");
  return `${header}.${payload}.${signature}`;
}

export function verifyToken(token: string): PublicUser | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  const expected = createHmac("sha256", authSecret()).update(`${header}.${payload}`).digest("base64url");
  const given = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Record<string, unknown>;
    if (typeof data.exp !== "number" || data.exp < Math.floor(Date.now() / 1000)) return null;
    if (typeof data.sub !== "string" || typeof data.email !== "string" || typeof data.name !== "string") {
      return null;
    }
    return { id: data.sub, name: data.name, email: data.email, demo: data.demo === true };
  } catch {
    return null;
  }
}

const users: User[] = [
  {
    id: DEMO_USER_ID,
    name: "Demo workspace",
    email: DEMO_EMAIL,
    passwordHash: hashPassword(DEMO_PASSWORD),
    createdAt: new Date().toISOString(),
    demo: true,
  },
];

let nextUserId = 1;

export function publicUser(user: User): PublicUser {
  return { id: user.id, name: user.name, email: user.email, demo: user.demo };
}

export function registerUser(name: string, email: string, password: string): User | null {
  const cleanEmail = normaliseEmail(email);
  if (users.some((user) => user.email === cleanEmail)) return null;
  const user: User = {
    id: `user${nextUserId++}`,
    name: name.trim(),
    email: cleanEmail,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
    demo: false,
  };
  users.push(user);
  return user;
}

export function findUserForLogin(email: string, password: string): User | null {
  const user = users.find((item) => item.email === normaliseEmail(email));
  if (!user || !verifyPassword(password, user.passwordHash)) return null;
  return user;
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.header("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const user = token ? verifyToken(token) : null;
  if (!user) {
    res.status(401).json({ error: "sign in required" });
    return;
  }
  req.user = user;
  next();
}

const attempts = new Map<string, { count: number; resetAt: number }>();

export function authRateLimit(req: Request, res: Response, next: NextFunction): void {
  const key = req.ip || "unknown";
  const now = Date.now();
  const current = attempts.get(key);
  if (!current || current.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    next();
    return;
  }
  current.count += 1;
  if (current.count > 30) {
    res.status(429).json({ error: "too many sign in attempts, please wait and try again" });
    return;
  }
  next();
}
