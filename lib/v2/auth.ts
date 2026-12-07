/**
 * V2 Auth adapter stub for /v2/sign-in (S0).
 *
 * Per V2_RULES.md Rule 22:
 * - Single auth adapter module with explicit TODOs for Supabase Auth wiring.
 * - Non-blocking: V1 and V2 remain accessible without gating until authentication
 *   is explicitly enabled by the project owner.
 */

import { supabase } from "@/lib/supabase";

export interface AuthResult {
  ok: boolean;
  message: string;
  userEmail?: string;
}

export interface AuthSession {
  signedIn: boolean;
  email: string | null;
}

export async function getAuthSession(): Promise<AuthSession> {
  // TODO(auth): Wire to supabase.auth.getSession() once RLS policies and auth users are configured.
  try {
    const { data } = await supabase.auth.getSession();
    const email = data.session?.user?.email ?? null;
    return { signedIn: Boolean(email), email };
  } catch {
    return { signedIn: false, email: null };
  }
}

export async function signInWithEmail(email: string, password: string): Promise<AuthResult> {
  const cleanEmail = email.trim();
  if (!cleanEmail || !password) {
    return { ok: false, message: "Enter both email and password." };
  }

  // TODO(auth): Enable production email/password verification once Supabase Auth accounts are seeded.
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error) {
      return {
        ok: false,
        message: `${error.message} (Auth enforcement is not yet active for single-user mode.)`,
      };
    }
    return {
      ok: true,
      message: "Signed in.",
      userEmail: data.user?.email ?? cleanEmail,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Could not sign in right now.",
    };
  }
}

export async function signUpWithEmail(email: string, password: string): Promise<AuthResult> {
  const cleanEmail = email.trim();
  if (!cleanEmail || password.length < 6) {
    return { ok: false, message: "Enter a valid email and a password of at least 6 characters." };
  }

  // TODO(auth): Add display name profile provisioning on sign-up when multi-user mode launches.
  try {
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
    });
    if (error) {
      return { ok: false, message: error.message };
    }
    return {
      ok: true,
      message: data.session
        ? "Account created and signed in."
        : "Account created. Check your inbox if confirmation is enabled.",
      userEmail: data.user?.email ?? cleanEmail,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Could not create account.",
    };
  }
}

export async function signOut(): Promise<void> {
  // TODO(auth): Clear V2 workspace cache when multi-user isolation is active.
  await supabase.auth.signOut().catch(() => undefined);
}
