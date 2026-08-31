import { NextRequest, NextResponse } from "next/server";
import { getXProvider } from "@/lib/x/client";
import { prisma } from "@/lib/db/prisma";
import { encryptToken } from "@/lib/auth/crypto";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth/session";
import { STATE_COOKIE, VERIFIER_COOKIE } from "@/lib/auth/oauth-cookies";
import { logServerError, toUserMessage } from "@/lib/x/errors";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const returnedState = url.searchParams.get("state");

  const expectedState = request.cookies.get(STATE_COOKIE)?.value;
  const codeVerifier = request.cookies.get(VERIFIER_COOKIE)?.value;

  const failure = (message: string) => {
    const response = NextResponse.redirect(
      new URL(`/?auth_error=${encodeURIComponent(message)}`, request.url)
    );
    response.cookies.delete(STATE_COOKIE);
    response.cookies.delete(VERIFIER_COOKIE);
    return response;
  };

  // CSRF protection for the OAuth flow: the state we get back must match
  // the one we generated and stashed in an httpOnly cookie before redirecting.
  if (!code || !returnedState || !expectedState || !codeVerifier || returnedState !== expectedState) {
    return failure("Unable to connect your X account. Please try again.");
  }

  try {
    const provider = getXProvider();
    const tokens = await provider.exchangeCodeForTokens({ code, codeVerifier });
    const profile = await provider.getAuthenticatedUser(tokens.accessToken);

    const user = await prisma.user.upsert({
      where: { xUserId: profile.xUserId },
      create: {
        xUserId: profile.xUserId,
        username: profile.username,
        displayName: profile.displayName,
        profileImageUrl: profile.profileImageUrl,
        accessTokenEncrypted: encryptToken(tokens.accessToken),
        refreshTokenEncrypted: tokens.refreshToken ? encryptToken(tokens.refreshToken) : null,
        tokenExpiresAt: tokens.expiresAt,
      },
      update: {
        username: profile.username,
        displayName: profile.displayName,
        profileImageUrl: profile.profileImageUrl,
        accessTokenEncrypted: encryptToken(tokens.accessToken),
        refreshTokenEncrypted: tokens.refreshToken ? encryptToken(tokens.refreshToken) : null,
        tokenExpiresAt: tokens.expiresAt,
      },
    });

    const sessionToken = await createSessionToken(user.id);
    const response = NextResponse.redirect(new URL("/dashboard", request.url));
    response.cookies.set(SESSION_COOKIE, sessionToken, sessionCookieOptions());
    response.cookies.delete(STATE_COOKIE);
    response.cookies.delete(VERIFIER_COOKIE);
    return response;
  } catch (error) {
    logServerError("oauth callback", error);
    return failure(toUserMessage(error));
  }
}
