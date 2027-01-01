import { NextResponse } from "next/server";
import {
  getAuthError,
  getSupabaseAuthConfig,
  parseAuthPayload,
  setAuthCookies,
  toAuthUser,
} from "@/lib/supabase-auth";

interface SignupBody {
  email?: unknown;
  password?: unknown;
}

export async function POST(request: Request) {
  const config = getSupabaseAuthConfig();
  if (!config) return NextResponse.json({ error: "Account creation is not configured yet." }, { status: 503 });

  const body = (await request.json().catch(() => null)) as SignupBody | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || password.length > 128) {
    return NextResponse.json({ error: "Enter a valid email and a password between 8 and 128 characters." }, { status: 400 });
  }

  try {
    const response = await fetch(`${config.url}/auth/v1/signup`, {
      method: "POST",
      headers: {
        apikey: config.anonKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });
    const payload = await parseAuthPayload(response);
    if (!response.ok) {
      return NextResponse.json({ error: getAuthError(payload, response.status) }, { status: response.status === 429 ? 429 : 400 });
    }

    const user = toAuthUser(payload);
    const result = NextResponse.json({
      user,
      needsEmailConfirmation: !payload.access_token,
    });
    setAuthCookies(result, payload);
    return result;
  } catch {
    return NextResponse.json({ error: "Account service is temporarily unavailable." }, { status: 502 });
  }
}