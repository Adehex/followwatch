import {
  FollowersPage,
  OAuthTokens,
  XFollowerProfile,
  XProvider,
  XUserProfile,
} from "./types";

/**
 * Deterministic fake X provider for local development, so the app can be
 * built and demoed without hammering the real API or requiring approved
 * X developer credentials.
 *
 * Determinism matters here: the same "day" always produces the same
 * follower set, shifted by a small, seeded set of joins/leaves. That lets
 * you demo the unfollow-detection flow (run sync twice, see real diffs)
 * without random flakiness.
 *
 * Hard gate: getXProvider() in client.ts refuses to return this provider
 * when NODE_ENV === "production", regardless of X_PROVIDER, so mock data
 * can never leak into a production deployment by misconfiguration.
 */

const MOCK_AUTH_CODE = "mock-authorization-code";
const BASE_FOLLOWER_COUNT = 42;

function seededRandom(seed: number): () => number {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function dayBucket(): number {
  // Changes once per day so repeated syncs within a day are idempotent,
  // but running the demo on consecutive days shows follower churn.
  return Math.floor(Date.now() / (1000 * 60 * 60 * 24));
}

function buildMockFollowerSet(day: number): XFollowerProfile[] {
  const rand = seededRandom(day * 7919 + 13);
  const followers: XFollowerProfile[] = [];

  for (let i = 0; i < BASE_FOLLOWER_COUNT; i++) {
    // Each follower has a ~6% chance per day of "leaving" the set, and we
    // separately add a couple of new arrivals below — this keeps the
    // example small and readable while still exercising both code paths.
    if (rand() < 0.06) continue;
    followers.push({
      xUserId: `mock-${i}`,
      username: `mock_user_${i}`,
      displayName: `Mock User ${i}`,
      profileImageUrl: `https://i.pravatar.cc/150?u=mock-${i}`,
    });
  }

  const newArrivals = 1 + Math.floor(rand() * 3);
  for (let j = 0; j < newArrivals; j++) {
    const id = `mock-new-${day}-${j}`;
    followers.push({
      xUserId: id,
      username: `new_follower_${day}_${j}`,
      displayName: `New Follower ${j}`,
      profileImageUrl: `https://i.pravatar.cc/150?u=${id}`,
    });
  }

  return followers;
}

export class MockXProvider implements XProvider {
  getAuthorizationUrl(_params: { state: string; codeChallenge: string }): string {
    // In mock mode /api/auth/login redirects straight to the callback with
    // a fixed code, so there's no real consent screen to render.
    return `/api/auth/callback?code=${MOCK_AUTH_CODE}&state=${_params.state}`;
  }

  async exchangeCodeForTokens(_params: { code: string; codeVerifier: string }): Promise<OAuthTokens> {
    return {
      accessToken: "mock-access-token",
      refreshToken: "mock-refresh-token",
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 2),
    };
  }

  async refreshTokens(_refreshToken: string): Promise<OAuthTokens> {
    return {
      accessToken: "mock-access-token",
      refreshToken: "mock-refresh-token",
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 2),
    };
  }

  async getAuthenticatedUser(_accessToken: string): Promise<XUserProfile> {
    return {
      xUserId: "mock-current-user",
      username: "demo_user",
      displayName: "Demo User",
      profileImageUrl: "https://i.pravatar.cc/150?u=mock-current-user",
    };
  }

  async getFollowersPage(params: {
    accessToken: string;
    xUserId: string;
    paginationToken: string | null;
  }): Promise<FollowersPage> {
    const all = buildMockFollowerSet(dayBucket());
    const pageSize = 20;
    const start = params.paginationToken ? Number(params.paginationToken) : 0;
    const page = all.slice(start, start + pageSize);
    const nextStart = start + pageSize;
    return {
      followers: page,
      nextToken: nextStart < all.length ? String(nextStart) : null,
    };
  }

  async getFollowingPage(params: {
    accessToken: string;
    xUserId: string;
    paginationToken: string | null;
  }): Promise<FollowersPage> {
    // Reuse a shifted slice of the same deterministic set so "You Follow"
    // and "Mutual" categories on /relationships have something to show.
    const all = buildMockFollowerSet(dayBucket() - 1);
    const pageSize = 20;
    const start = params.paginationToken ? Number(params.paginationToken) : 0;
    const page = all.slice(start, start + pageSize);
    const nextStart = start + pageSize;
    return {
      followers: page,
      nextToken: nextStart < all.length ? String(nextStart) : null,
    };
  }
}
