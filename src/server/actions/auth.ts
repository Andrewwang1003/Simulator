"use server";

import { redirect } from "next/navigation";
import { dummyHash, hashPassword, verifyPassword } from "../password";
import { clearFailures, isLimited, recordFailure } from "../rate-limit";
import { createSession, destroySession } from "../session";
import { createUser, findUserByEmail } from "../users";

export type AuthState =
  | {
      error?: string;
      fieldErrors?: { email?: string; password?: string };
      email?: string;
    }
  | undefined;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Only allow redirects back into this site. */
function safeNext(value: FormDataEntryValue | null): string {
  const s = typeof value === "string" ? value : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/simulations/pid-arm";
}

/** One action for both forms; the hidden `mode` field says which. */
export async function authenticate(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const mode = formData.get("mode") === "signup" ? "signup" : "login";
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));

  const fieldErrors: NonNullable<AuthState>["fieldErrors"] = {};
  if (!EMAIL_RE.test(email) || email.length > 254) fieldErrors.email = "Enter a valid email address.";
  if (mode === "signup" && password.length < 8) fieldErrors.password = "Use at least 8 characters.";
  if (password.length === 0) fieldErrors.password = "Enter your password.";
  if (password.length > 128) fieldErrors.password = "Use 128 characters or fewer.";
  if (fieldErrors.email || fieldErrors.password) return { fieldErrors, email };

  let userId: number;
  try {
    userId = await checkCredentials(mode, email, password);
  } catch (err) {
    if (err instanceof CredentialError) return { error: err.message, email };
    // Misconfiguration (e.g. missing PASSWORD_PEPPER) or database down: log it, show a calm message.
    console.error("[auth]", err);
    return { error: "Accounts are unavailable right now. You can still run the simulation without logging in.", email };
  }

  await createSession(userId);
  redirect(next);
}

class CredentialError extends Error {}

/** Returns the user id, or throws CredentialError with a message safe to show the user. */
async function checkCredentials(mode: "login" | "signup", email: string, password: string): Promise<number> {
  if (mode === "signup") {
    if (await findUserByEmail(email)) throw new CredentialError("An account with this email already exists. Log in instead.");
    return createUser(email, await hashPassword(password));
  }
  if (isLimited(email)) throw new CredentialError("Too many attempts. Wait a few minutes and try again.");
  const user = await findUserByEmail(email);
  // Always run a hash check so a missing account takes as long as a wrong password.
  const ok = await verifyPassword(password, user?.passwordHash ?? (await dummyHash()));
  if (user && !user.passwordHash) {
    // Created through Google and never given a password. (Sign-up already reveals
    // which emails have accounts, so saying so here leaks nothing new.)
    throw new CredentialError("This account signs in with Google. Use Continue with Google.");
  }
  if (!user || !ok) {
    recordFailure(email);
    throw new CredentialError("Email or password is incorrect.");
  }
  clearFailures(email);
  return user.id;
}

export async function logout() {
  await destroySession();
  redirect("/");
}
