import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_TOKEN_COOKIE,
  clearAuthCookies,
  getSupabaseAuthConfig,
  getSupabaseUser,
  REFRESH_TOKEN_COOKIE,
  refreshSupabaseSession,
  setAuthCookies,
} from "@/lib/supabase-auth";

export async function GET(request: NextRequest) {
  if (!getSupabaseAuthConfig()) {
    return NextResponse.json({ configured: false, user: null });
  }

  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  if (accessToken) {
    try {
      const user = await getSupabaseUser(accessToken);
      if (user) return NextResponse.json({ configured: true, user });
    } catch {
      // Try the refresh token below.
    }
  }

  if (refreshToken) {
    try {
      const refreshed = await refreshSupabaseSession(refreshToken);
      if (refreshed) {
        const response = NextResponse.json({ configured: true, user: refreshed.user });
        setAuthCookies(response, refreshed.payload);
        return response;
      }
    } catch {
      // Clear an expired or revoked session below.
    }
  }

  const response = NextResponse.json({ configured: true, user: null });
  if (accessToken || refreshToken) clearAuthCookies(response);
  return response;
}