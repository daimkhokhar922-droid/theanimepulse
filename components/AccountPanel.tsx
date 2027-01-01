"use client";

import { ArrowRight, CheckCircle2, LoaderCircle, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

interface AccountUser {
  id: string;
  email: string | null;
}

interface SessionResponse {
  configured: boolean;
  user: AccountUser | null;
}

type AccountMode = "signin" | "signup";

export default function AccountPanel() {
  const [mode, setMode] = useState<AccountMode>("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [user, setUser] = useState<AccountUser | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    void fetch("/api/auth/session", { cache: "no-store" })
      .then(async (response) => response.ok ? response.json() as Promise<SessionResponse> : null)
      .then((session) => {
        if (!active || !session) return;
        setConfigured(session.configured);
        setUser(session.user);
      })
      .catch(() => {
        if (active) setConfigured(false);
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const submitAccountForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || configured !== true) return;
    setError("");
    setNotice("");

    if (mode === "signup" && password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json() as { user?: AccountUser | null; needsEmailConfirmation?: boolean; error?: string };
      if (!response.ok) throw new Error(result.error || "We couldn't complete that request.");

      if (result.needsEmailConfirmation) {
        setNotice("Check your inbox for a confirmation link, then come back to sign in.");
        setMode("signin");
        setPassword("");
        setConfirmPassword("");
      } else if (result.user) {
        setUser(result.user);
        window.dispatchEvent(new Event("tap-auth-change"));
        setNotice(mode === "signup" ? "Your account is ready." : "You are signed in.");
        setPassword("");
        setConfirmPassword("");
      } else {
        setNotice("Account request received. Check your email for next steps.");
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "We couldn't complete that request.");
    } finally {
      setSubmitting(false);
    }
  };

  const signOut = async () => {
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      window.dispatchEvent(new Event("tap-auth-change"));
      setMode("signin");
      setNotice("You are signed out.");
    } catch {
      setError("We couldn't sign you out. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="account-page">
      <header className="catalog-heading">
        <span className="section-kicker">THE MOVIES CLUB / ACCOUNT</span>
        <h1>Your account</h1>
        <p>Sign in or create an account to keep your profile with The Movies Club.</p>
      </header>

      <section aria-label="Account access" className="account-panel">
        {checkingSession ? (
          <p className="account-loading"><LoaderCircle aria-hidden="true" className="account-spinner" size={18} /> Checking account status...</p>
        ) : user ? (
          <div className="account-signed-in">
            <span aria-hidden="true" className="account-avatar"><UserRound size={23} /></span>
            <span className="account-state-label"><CheckCircle2 aria-hidden="true" size={15} /> SIGNED IN</span>
            <h2>Welcome back</h2>
            <p>{user.email}</p>
            <div className="account-actions">
              <Link className="account-primary-link" href="/">Browse titles <ArrowRight aria-hidden="true" size={16} /></Link>
              <button className="account-secondary-button" disabled={submitting} onClick={signOut} type="button"><LogOut aria-hidden="true" size={16} /> Sign out</button>
            </div>
          </div>
        ) : (
          <>
            <div aria-label="Choose account action" className="account-tabs" role="tablist">
              <button aria-selected={mode === "signup"} className={mode === "signup" ? "is-active" : ""} onClick={() => { setMode("signup"); setError(""); setNotice(""); }} role="tab" type="button">Create account</button>
              <button aria-selected={mode === "signin"} className={mode === "signin" ? "is-active" : ""} onClick={() => { setMode("signin"); setError(""); setNotice(""); }} role="tab" type="button">Sign in</button>
            </div>

            {!configured && (
              <p className="account-config-notice" role="status">Account service is not configured. Add `SUPABASE_URL` and `SUPABASE_ANON_KEY` to the server environment to enable sign-up and sign-in.</p>
            )}

            <form className="account-form" onSubmit={submitAccountForm}>
              <label className="account-field"><span>Email address</span><input autoComplete="email" autoCapitalize="none" disabled={!configured || submitting} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required type="email" value={email} /></label>
              <label className="account-field"><span>Password</span><input autoComplete={mode === "signup" ? "new-password" : "current-password"} disabled={!configured || submitting} minLength={8} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" required type="password" value={password} /></label>
              {mode === "signup" && <label className="account-field"><span>Confirm password</span><input autoComplete="new-password" disabled={!configured || submitting} minLength={8} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter the password again" required type="password" value={confirmPassword} /></label>}
              {error && <p className="account-message is-error" role="alert">{error}</p>}
              {notice && <p className="account-message is-success" role="status">{notice}</p>}
              <button className="account-submit" disabled={!configured || submitting} type="submit">
                {submitting ? <LoaderCircle aria-hidden="true" className="account-spinner" size={16} /> : null}
                {submitting ? "Please wait..." : mode === "signup" ? "Create account" : "Sign in"}
              </button>
              {mode === "signup" && configured && <p className="account-footnote">A confirmation email may be required before your first sign-in.</p>}
            </form>
          </>
        )}
        {notice && user && <p className="account-message is-success" role="status">{notice}</p>}
        {error && user && <p className="account-message is-error" role="alert">{error}</p>}
      </section>
    </main>
  );
}