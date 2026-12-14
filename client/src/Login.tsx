import { useState } from "react";
import { createAccount, demoSession, signIn, validateAuthForm, type Session } from "./auth";
import { HowItWorks } from "./journey";

export function LoginPage({ onSignedIn }: { onSignedIn: (session: Session) => void }) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const problem = validateAuthForm({ name, email, password, requireName: creating });
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const session = creating ? await createAccount(name, email, password) : await signIn(email, password);
      onSignedIn(session);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <header className="hero loginHero">
        <div className="heroText">
          <p className="eyebrow light">Link building pipeline</p>
          <h1>Outreach Tracker</h1>
          <p className="heroLead">
            Every prospect, pitch and follow up in one calm workspace. Sign in to your own pipeline, or look around the
            sample workspace first.
          </p>
          <p className="sampleNote">Portfolio demo. Sample websites and people are invented for demonstration.</p>
        </div>
        <section className="loginCard" aria-label={creating ? "Create account" : "Sign in"}>
          <h2>{creating ? "Create your account" : "Welcome back"}</h2>
          <p className="loginIntro">
            {creating
              ? "Your account keeps your prospects separate from every other workspace."
              : "Sign in to pick up your follow ups exactly where you left them."}
          </p>
          <form onSubmit={(event) => void submit(event)} noValidate>
            {creating ? (
              <label>
                Your name
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  placeholder="Your full name"
                />
              </label>
            ) : null}
            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={creating ? "new-password" : "current-password"}
                placeholder="At least 8 characters"
              />
            </label>
            {error ? (
              <p className="formError" role="alert">
                {error}
              </p>
            ) : null}
            <button type="submit" className="primaryButton loginSubmit" disabled={busy}>
              {busy ? "Please wait" : creating ? "Create account" : "Sign in"}
            </button>
          </form>
          <button
            type="button"
            className="ghostButton loginDemo"
            onClick={() => onSignedIn(demoSession())}
            disabled={busy}
          >
            Enter demo workspace
          </button>
          <p className="demoCredentials">
            Demo account: demo@outreach.example with password demo1234. It opens sample data in this browser, with no
            sign up needed.
          </p>
          <p className="loginSwitch">
            {creating ? "Already have an account?" : "New to Outreach Tracker?"}{" "}
            <button
              type="button"
              className="textButton"
              onClick={() => {
                setCreating(!creating);
                setError("");
              }}
            >
              {creating ? "Sign in" : "Create an account"}
            </button>
          </p>
        </section>
      </header>
      <main className="layout">
        <HowItWorks />
        <footer className="footer">
          <p>Built by Ibrahim Khalil Ullah as a portfolio project in December 2026.</p>
        </footer>
      </main>
    </div>
  );
}
