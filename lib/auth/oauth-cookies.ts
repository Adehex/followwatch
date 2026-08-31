// Short-lived cookies that exist only for the duration of the OAuth
// handshake (login -> X consent screen -> callback). Kept separate from the
// long-lived session cookie in lib/auth/session.ts.
export const STATE_COOKIE = "followwatch_oauth_state";
export const VERIFIER_COOKIE = "followwatch_oauth_verifier";

export const OAUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 10, // 10 minutes is plenty for a login round trip
};
