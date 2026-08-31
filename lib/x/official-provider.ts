import {
  FollowersPage,
  OAuthTokens,
  XFollowerProfile,
  XProvider,
  XProviderError,
  XUserProfile,
} from "./types";

/**
 * Talks to the real X API (OAuth 2.0 + API v2). This is the only file that
 * should know X's actual endpoint shapes — if X changes an endpoint, this is
 * the only place that needs to change.
 *
 * IMPORTANT / KNOWN LIMITATION:
 * X API v2's `GET /2/users/:id/followers` endpoint requires an elevated
 * access tier that is not available on all plans. This provider does NOT
 * attempt to work around that with scraping or unofficial endpoints — if
 * the API rejects the request for access-tier reasons, it surfaces a typed
 * INSUFFICIENT_ACCESS error so the UI can explain the limitation honestly
 * instead of failing silently or faking data. See README.md "Known API
 * limitations" for details and links to X's current developer docs.
 */

const AUTH_BASE = "https://x.com/i/oauth2/authorize";
const TOKEN_URL = "https://api.x.com/2/oauth2/token";
const API_BASE = "https://api.x.com/2";

// Minimum scopes needed: read our own profile, read followers/following,
// and offline.access so we can refresh without re-prompting the user.
const SCOPES = ["tweet.read", "users.read", "follows.read", "offline.access"].join(" ");

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

async function parseJsonOrThrow(response: Response, context: string): Promise<any> {
  const text = await response.text();
  let body: any = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    // Non-JSON body (e.g. an upstream outage page) — fall through below.
  }

  if (response.status === 429) {
    const retryAfterHeader = response.headers.get("retry-after");
    const resetHeader = response.headers.get("x-rate-limit-reset");
    let retryAfterSeconds = retryAfterHeader ? Number(retryAfterHeader) : undefined;
    if (!retryAfterSeconds && resetHeader) {
      retryAfterSeconds = Math.max(0, Number(resetHeader) - Math.floor(Date.now() / 1000));
    }
    throw new XProviderError("RATE_LIMITED", `${context}: rate limited by X API`, retryAfterSeconds);
  }

  if (response.status === 401 || response.status === 403) {
    // 403 on the followers endpoint specifically usually means the app's
    // access tier doesn't include that endpoint, not a real auth failure.
    if (context === "getFollowersPage" || context === "getFollowingPage") {
      throw new XProviderError(
        "INSUFFICIENT_ACCESS",
        `${context}: the connected X API access tier does not permit this endpoint`
      );
    }
    throw new XProviderError("AUTH_FAILED", `${context}: authentication rejected by X`);
  }

  if (response.status >= 500) {
    throw new XProviderError("UNAVAILABLE", `${context}: X API returned ${response.status}`);
  }

  if (!response.ok) {
    throw new XProviderError("UNKNOWN", `${context}: unexpected status ${response.status}`);
  }

  return body;
}

function toUserProfile(apiUser: any): XUserProfile {
  return {
    xUserId: apiUser.id,
    username: apiUser.username,
    displayName: apiUser.name,
    profileImageUrl: apiUser.profile_image_url ?? null,
  };
}

export class OfficialXProvider implements XProvider {
  private clientId = requiredEnv("X_CLIENT_ID");
  private redirectUri = requiredEnv("X_REDIRECT_URI");

  getAuthorizationUrl(params: { state: string; codeChallenge: string }): string {
    const url = new URL(AUTH_BASE);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("client_id", this.clientId);
    url.searchParams.set("redirect_uri", this.redirectUri);
    url.searchParams.set("scope", SCOPES);
    url.searchParams.set("state", params.state);
    url.searchParams.set("code_challenge", params.codeChallenge);
    url.searchParams.set("code_challenge_method", "S256");
    return url.toString();
  }

  private authHeader(): string {
    // X's confidential-client token endpoint accepts HTTP Basic auth of
    // client_id:client_secret, or client_secret in the body for public
    // clients. We use confidential-client Basic auth here.
    const secret = requiredEnv("X_CLIENT_SECRET");
    return "Basic " + Buffer.from(`${this.clientId}:${secret}`).toString("base64");
  }

  async exchangeCodeForTokens(params: { code: string; codeVerifier: string }): Promise<OAuthTokens> {
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      code: params.code,
      redirect_uri: this.redirectUri,
      code_verifier: params.codeVerifier,
      client_id: this.clientId,
    });

    const response = await fetch(TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: this.authHeader(),
      },
      body,
    });

    const data = await parseJsonOrThrow(response, "exchangeCodeForTokens");
    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? null,
      expiresAt: new Date(Date.now() + data.expires_in * 1000),
    };
  }

  async refreshTokens(refreshToken: string): Promise<OAuthTokens> {
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: this.clientId,
    });

    const response = await fetch(TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: this.authHeader(),
      },
      body,
    });

    const data = await parseJsonOrThrow(response, "refreshTokens");
    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? refreshToken,
      expiresAt: new Date(Date.now() + data.expires_in * 1000),
    };
  }

  async getAuthenticatedUser(accessToken: string): Promise<XUserProfile> {
    const response = await fetch(
      `${API_BASE}/users/me?user.fields=profile_image_url`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const data = await parseJsonOrThrow(response, "getAuthenticatedUser");
    return toUserProfile(data.data);
  }

  private async getRelationsPage(
    endpoint: "followers" | "following",
    params: { accessToken: string; xUserId: string; paginationToken: string | null }
  ): Promise<FollowersPage> {
    const url = new URL(`${API_BASE}/users/${params.xUserId}/${endpoint}`);
    url.searchParams.set("max_results", "1000");
    url.searchParams.set("user.fields", "profile_image_url");
    if (params.paginationToken) {
      url.searchParams.set("pagination_token", params.paginationToken);
    }

    const response = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${params.accessToken}` },
    });
    const data = await parseJsonOrThrow(
      response,
      endpoint === "followers" ? "getFollowersPage" : "getFollowingPage"
    );

    const followers: XFollowerProfile[] = (data.data ?? []).map((u: any) => ({
      xUserId: u.id,
      username: u.username,
      displayName: u.name,
      profileImageUrl: u.profile_image_url ?? null,
    }));

    return {
      followers,
      nextToken: data.meta?.next_token ?? null,
    };
  }

  getFollowersPage(params: {
    accessToken: string;
    xUserId: string;
    paginationToken: string | null;
  }): Promise<FollowersPage> {
    return this.getRelationsPage("followers", params);
  }

  getFollowingPage(params: {
    accessToken: string;
    xUserId: string;
    paginationToken: string | null;
  }): Promise<FollowersPage> {
    return this.getRelationsPage("following", params);
  }
}
