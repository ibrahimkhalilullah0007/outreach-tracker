import { describe, expect, it } from "vitest";
import { DEMO_EMAIL, DEMO_PASSWORD, demoSession, isDemoCredentials, isValidEmail, validateAuthForm } from "./auth";

describe("sign in helpers", () => {
  it("accepts a normal email and rejects a broken one", () => {
    expect(isValidEmail("person@example.com")).toBe(true);
    expect(isValidEmail("person at example")).toBe(false);
  });

  it("asks for a name only when creating an account", () => {
    expect(validateAuthForm({ email: "person@example.com", password: "password123" })).toBeNull();
    expect(
      validateAuthForm({ name: "", email: "person@example.com", password: "password123", requireName: true }),
    ).toContain("name");
  });

  it("rejects short passwords with a clear message", () => {
    expect(validateAuthForm({ email: "person@example.com", password: "short" })).toContain("8 characters");
  });

  it("recognises only the labelled demo account", () => {
    expect(isDemoCredentials(DEMO_EMAIL, DEMO_PASSWORD)).toBe(true);
    expect(isDemoCredentials(DEMO_EMAIL, "something else")).toBe(false);
    const session = demoSession();
    expect(session.demo).toBe(true);
    expect(session.mode).toBe("demo");
  });
});
