/**
 * This file defines the contract every X data provider must satisfy.
 *
 * Nothing outside lib/x/** should ever import from a specific provider
 * (official or mock) directly — always go through getXProvider() in
 * client.ts. That's what lets us swap or update the X integration without
 * touching pages, API routes, or the sync engine.
 */

export interface XUserProfile {
  xUserId: string;
  username: string;
  displayName: string;
  profileImageUrl: string | null;
}

export interface XFollowerProfile {
  xUserId: string;
  username: string;
  displayName: string;
  profileImageUrl: string | null;
}

export interface OAuthTokens {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: Date;
}

export interface FollowersPage {
  followers: XFollowerProfile[];
  nextToken: string | null;
}

/**
 * Raised for any failure talking to X. Callers (the sync engine, API
 * routes) branch on `kind` to decide what to show the user — see
 * lib/x/errors.ts and the mapping in section 19 of the product spec.
 */
export type XProviderErrorKind =
  | "AUTH_FAILED"
  | "RATE_LIMITED"
  | "UNAVAILABLE"
  | "INSUFFICIENT_ACCESS"
  | "UNKNOWN";

export class XProviderError extends Error {
  kind: XProviderErrorKind;
  retryAfterSeconds?: number;

  constructor(kind: XProviderErrorKind, message: string, retryAfterSeconds?: number) {
    super(message);
    this.name = "XProviderError";
    this.kind = kind;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export interface XProvider {
  /** Build the URL the user is redirected to in order to approve access. */
  getAuthorizationUrl(params: { state: string; codeChallenge: string }): string;

  /** Exchange an OAuth authorization code for tokens. */
  exchangeCodeForTokens(params: { code: string; codeVerifier: string }): Promise<OAuthTokens>;

  /** Refresh an expired access token. */
  refreshTokens(refreshToken: string): Promise<OAuthTokens>;

  /** Fetch the profile of the person who just authenticated. */
  getAuthenticatedUser(accessToken: string): Promise<XUserProfile>;

  /**
   * Fetch one page of followers. Callers page through with `paginationToken`
   * until `nextToken` comes back null. Providers that lack the access tier
   * required for this endpoint should throw XProviderError("INSUFFICIENT_ACCESS").
   */
  getFollowersPage(params: {
    accessToken: string;
    xUserId: string;
    paginationToken: string | null;
  }): Promise<FollowersPage>;

  /** Fetch accounts this user follows, for the Relationships page. */
  getFollowingPage(params: {
    accessToken: string;
    xUserId: string;
    paginationToken: string | null;
  }): Promise<FollowersPage>;
}
