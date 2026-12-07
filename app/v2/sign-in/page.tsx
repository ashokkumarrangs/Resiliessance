"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, LogOut, Moon, Sun } from "lucide-react";
import { useV2Theme } from "@/lib/v2/theme";
import {
  getAuthSession,
  signInWithEmail,
  signOut,
  signUpWithEmail,
} from "@/lib/v2/auth";
import {
  Banner,
  Button,
  Card,
  Field,
  Input,
  SegmentedControl,
  v2Toast,
} from "@/components/v2/ui";

type AuthMode = "signin" | "signup";

export default function V2SignInPage() {
  const { resolvedTheme, toggleTheme } = useV2Theme();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "ok" | "warn"; text: string } | null>(null);

  useEffect(() => {
    getAuthSession().then((s) => setSessionEmail(s.email));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res =
        mode === "signin"
          ? await signInWithEmail(email, password)
          : await signUpWithEmail(email, password);
      if (res.ok) {
        setSessionEmail(res.userEmail || email.trim());
        setFeedback({ tone: "ok", text: res.message });
        v2Toast.success(res.message);
      } else {
        setFeedback({ tone: "warn", text: res.message });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    setSessionEmail(null);
    setFeedback({ tone: "ok", text: "Signed out locally." });
    v2Toast.info("Signed out");
  };

  return (
    <div className="min-h-dvh flex flex-col justify-between bg-canvas text-ink px-4 py-6 sm:px-6">
      {/* Top strip */}
      <div className="mx-auto flex w-full max-w-[440px] items-center justify-between">
        <Link href="/v2" className="inline-flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.svg"
            alt="Resiliessance logo"
            className="h-8 w-8 rounded-[var(--rs-r-md)]"
          />
          <span className="font-display text-[17px] font-semibold tracking-tight text-ink">
            Resiliessance
          </span>
        </Link>

        <Button
          variant="secondary"
          size="sm"
          icon
          aria-label="Toggle theme"
          onClick={toggleTheme}
        >
          {resolvedTheme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
        </Button>
      </div>

      {/* Main Auth Card */}
      <div className="mx-auto my-8 w-full max-w-[440px]">
        <Card className="p-6 sm:p-7 space-y-5">
          <div className="space-y-1">
            <h1 className="rs-h1 text-ink">
              {mode === "signin" ? "Sign in" : "Create account"}
            </h1>
            <p className="rs-sm text-ink-2">
              Personal operating system across money, routines, body, and life.
            </p>
          </div>

          <SegmentedControl<AuthMode>
            full
            value={mode}
            onChange={(val) => {
              setMode(val);
              setFeedback(null);
            }}
            aria-label="Authentication mode"
            options={[
              { value: "signin", label: "Sign in" },
              { value: "signup", label: "Create account" },
            ]}
          />

          {sessionEmail && (
            <Banner
              variant="ok"
              action={
                <Button variant="ghost" size="sm" onClick={handleSignOut}>
                  <LogOut size={13} />
                  Sign out
                </Button>
              }
            >
              Active session: <span className="font-medium">{sessionEmail}</span>
            </Banner>
          )}

          {feedback && (
            <Banner variant={feedback.tone}>{feedback.text}</Banner>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Email" htmlFor="v2-auth-email" required>
              <Input
                id="v2-auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
              />
            </Field>

            <Field label="Password" htmlFor="v2-auth-password" required>
              <Input
                id="v2-auth-password"
                type="password"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
              />
            </Field>

            <Button type="submit" variant="primary" block loading={busy}>
              {mode === "signin" ? "Sign in" : "Create account"}
            </Button>
          </form>

          <div className="border-t border-line pt-4 flex items-center justify-between gap-2">
            <span className="rs-xs text-subtle">
              Auth adapter preview (single-user workspace open)
            </span>
            <Link href="/v2">
              <Button variant="ghost" size="sm">
                Continue to V2
                <ArrowRight size={14} />
              </Button>
            </Link>
          </div>
        </Card>
      </div>

      {/* Footer note */}
      <p className="mx-auto w-full max-w-[440px] text-center rs-xs text-subtle">
        Shares the same Supabase project as V1 · Theme preference is stored per interface.
      </p>
    </div>
  );
}
