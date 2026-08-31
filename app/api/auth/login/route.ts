import { NextResponse } from "next/server";
import { getXProvider } from "@/lib/x/client";

// This route reads env-derived provider config and sets response cookies,
// neither of which Next.js can detect as "dynamic" on its own — without
// this, Next tries to statically render it at build time and fails on
// missing X API credentials that only exist at runtime.
export const dynamic = "force-dynamic";
import { generateState, generateCodeVerifier, deriveCodeChallenge } from "@/lib/auth/pkce";
import { STATE_COOKIE, VERIFIER_COOKIE, OAUTH_COOKIE_OPTIONS } from "@/lib/auth/oauth-cookies";

export async function GET() {
  const provider = getXProvider();
  const state = generateState();
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = deriveCodeChallenge(codeVerifier);

  const authorizationUrl = provider.getAuthorizationUrl({ state, codeChallenge });
  const redirectBase = process.env.X_REDIRECT_URI ?? "http://localhost:3000";

  const response = NextResponse.redirect(new URL(authorizationUrl, redirectBase));
  response.cookies.set(STATE_COOKIE, state, OAUTH_COOKIE_OPTIONS);
  response.cookies.set(VERIFIER_COOKIE, codeVerifier, OAUTH_COOKIE_OPTIONS);
  return response;
}
