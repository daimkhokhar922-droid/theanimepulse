import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_TOKEN_COOKIE,
  clearAuthCookies,
  getSupabaseAuthConfig,
} from "@/lib/supabase-auth";

export async function POST(request: NextRequest) {
  const config = getSupabaseAuthConfig();
  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;

  if (config && accessToken) {
    try {
      await fetch(`${config.url}/auth/v1/logout`, {
        method: "POST",
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      });
    } catch {
      // The local session is cleared even if the provider is unavailable.
    }
  }

  const response = NextResponse.json({ ok: true });
  clearAuthCookies(response);
  return response;
}