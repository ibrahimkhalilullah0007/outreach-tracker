export interface Session {
  name: string;
  email: string;
  token: string;
  mode: "server" | "demo";
  demo: boolean;
}

export const DEMO_EMAIL = "demo@outreach.example";
export const DEMO_PASSWORD = "demo1234";

const storageKey = "outreachTrackerSessionV1";
const apiBase = "http://localhost:4000";

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validateAuthForm(input: {
  name?: string;
  email: string;
  password: string;
  requireName?: boolean;
}): string | null {
  if (input.requireName && (input.name ?? "").trim().length < 2) {
    return "Please enter your name.";
  }
  if (!isValidEmail(input.email)) return "Please enter a valid email address.";
  if (input.password.length < 8) return "Password must be at least 8 characters.";
  return null;
}

export function demoSession(): Session {
  return { name: "Demo workspace", email: DEMO_EMAIL, token: "demo", mode: "demo", demo: true };
}

export function isDemoCredentials(email: string, password: string): boolean {
  return email.trim().toLowerCase() === DEMO_EMAIL && password === DEMO_PASSWORD;
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    if (!parsed.email || !parsed.token || !parsed.name) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(session));
  } catch {
    // The session still works for this visit when storage is unavailable.
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(storageKey);
  } catch {
    // Nothing else to clear.
  }
}

interface AuthResponse {
  user: { name: string; email: string; demo: boolean };
  token: string;
}

async function postAuth(path: string, body: Record<string, string>): Promise<Session> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(`${apiBase}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = (await res.json().catch(() => ({}))) as Partial<AuthResponse> & { error?: string };
    if (!res.ok || !data.user || !data.token) {
      throw new Error(data.error || "Sign in failed. Please check your details and try again.");
    }
    return {
      name: data.user.name,
      email: data.user.email,
      token: data.token,
      mode: "server",
      demo: data.user.demo,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function signIn(email: string, password: string): Promise<Session> {
  try {
    return await postAuth("/api/auth/login", { email: email.trim(), password });
  } catch (error) {
    // The public demo has no hosted server, so the labelled demo account
    // opens the sample workspace in the browser instead.
    if (isDemoCredentials(email, password)) return demoSession();
    if (error instanceof Error && error.message.includes("not correct")) throw error;
    throw new Error(
      "Could not reach the local server. Start the server to use your own account, or enter the demo workspace.",
      { cause: error },
    );
  }
}

export async function createAccount(name: string, email: string, password: string): Promise<Session> {
  try {
    return await postAuth("/api/auth/register", { name: name.trim(), email: email.trim(), password });
  } catch (error) {
    if (error instanceof Error && error.message.includes("already exists")) throw error;
    throw new Error(
      "Could not reach the local server. Start the server to create an account, or enter the demo workspace.",
      { cause: error },
    );
  }
}
