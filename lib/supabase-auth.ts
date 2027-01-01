import { NextResponse } from "next/server";

export const ACCESS_TOKEN_COOKIE = "tap-auth-access";
export const REFRESH_TOKEN_COOKIE = "tap-auth-refresh";

export interface AuthUser {
  id: string;
  email: string | null;
}

export interface AuthPayload {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  user?: { id?: string; email?: string };
  id?: string;
  email?: string;
  msg?: string;
  message?: string;
  error?: string;
  error_description?: string;
}

export function getSupabaseAuthConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const anonKey = process.env.SUPABASE_ANON_KEY;
  return url && anonKey ? { url, anonKey } : null;
}

export function toAuthUser(payload: AuthPayload): AuthUser | null {
  const id = payload.user?.id ?? payload.id;
  if (!id) return null;
  return { id, email: payload.user?.email ?? payload.email ?? null };
}

export async function parseAuthPayload(response: Response): Promise<AuthPayload> {
  return (await response.json().catch(() => ({}))) as AuthPayload;
}

export function getAuthError(payload: AuthPayload, status: number): string {
  const providerMessage = `${payload.msg ?? ""} ${payload.message ?? ""} ${payload.error_description ?? ""} ${payload.error ?? ""}`.toLowerCase();

  if (status === 429) return "Too many attempts. Please wait a little and try again.";
  if (providerMessage.includes("already registered") || providerMessage.includes("already exists")) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (providerMessage.includes("invalid login credentials")) {
    return "Email or password is incorrect.";
  }
  if (providerMessage.includes("email not confirmed")) {
    return "Confirm your email address before signing in.";
  }
  if (providerMessage.includes("password") && providerMessage.includes("weak")) {
    return "Choose a stronger password and try again.";
  }
  return "We couldn't complete that request. Check your details and try again.";
}

export function setAuthCookies(response: NextResponse, payload: AuthPayload) {
  if (!payload.access_token || !payload.refresh_token) return;
  const commonOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
  };

  response.cookies.set(ACCESS_TOKEN_COOKIE, payload.access_token, {
    ...commonOptions,
    maxAge: Math.max(60, payload.expires_in ?? 3600),
  });
  response.cookies.set(REFRESH_TOKEN_COOKIE, payload.refresh_token, {
    ...commonOptions,
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearAuthCookies(response: NextResponse) {
  response.cookies.delete(ACCESS_TOKEN_COOKIE);
  response.cookies.delete(REFRESH_TOKEN_COOKIE);
}

export async function getSupabaseUser(accessToken: string) {
  const config = getSupabaseAuthConfig();
  if (!config) return null;

  const response = await fetch(`${config.url}/auth/v1/user`, {
    headers: {
      apikey: config.anonKey,
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });
  if (!response.ok) return null;
  return toAuthUser(await parseAuthPayload(response));
}

export async function refreshSupabaseSession(refreshToken: string) {
  const config = getSupabaseAuthConfig();
  if (!config) return null;

  const response = await fetch(`${config.url}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: {
      apikey: config.anonKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ refresh_token: refreshToken }),
    cache: "no-store",
  });
  if (!response.ok) return null;
  const payload = await parseAuthPayload(response);
  const user = toAuthUser(payload);
  return user && payload.access_token && payload.refresh_token ? { payload, user } : null;
}