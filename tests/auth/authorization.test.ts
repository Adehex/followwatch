import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * Verifies the mechanism described in lib/queries/*.ts: every lookup of a
 * user-owned resource is filtered by userId in the Prisma `where` clause
 * itself, not checked after the fact. That's what stops "User A opens User
 * B's data by editing an id in the URL" — there's no query that can return
 * B's rows when called with A's userId, because B's rows never match A's
 * userId filter in the first place.
 *
 * We assert this at the query-construction level with a mocked Prisma
 * client rather than a live database, so this suite runs anywhere without
 * infrastructure.
 */

const findManyMock = vi.fn().mockResolvedValue([]);

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    followerEvent: { findMany: (...args: unknown[]) => findManyMock(...args) },
    userFollower: { findMany: (...args: unknown[]) => findManyMock(...args) },
  },
}));

beforeEach(() => {
  findManyMock.mockClear();
  findManyMock.mockResolvedValue([]);
});

describe("query authorization scoping", () => {
  it("getUnfollowers always scopes the FollowerEvent lookup by the caller's userId", async () => {
    const { getUnfollowers } = await import("@/lib/queries/unfollowers");

    await getUnfollowers("user_A");
    const callArgs = findManyMock.mock.calls[0]?.[0];
    expect(callArgs.where.userId).toEqual("user_A");
    expect(callArgs.where.userId).not.toEqual("user_B");
  });

  it("getRelationships always scopes the UserFollower lookup by the caller's userId", async () => {
    const { getRelationships } = await import("@/lib/queries/relationships");

    await getRelationships("user_B", "mutual");
    const callArgs = findManyMock.mock.calls[0]?.[0];
    expect(callArgs.where.userId).toEqual("user_B");
  });

  it("different callers produce independently-scoped queries, never a shared or missing filter", async () => {
    const { getUnfollowers } = await import("@/lib/queries/unfollowers");

    await getUnfollowers("user_A");
    const firstCallUserId = findManyMock.mock.calls[0]?.[0]?.where?.userId;

    findManyMock.mockClear();
    findManyMock.mockResolvedValue([]);

    await getUnfollowers("user_B");
    const secondCallUserId = findManyMock.mock.calls[0]?.[0]?.where?.userId;

    expect(firstCallUserId).toEqual("user_A");
    expect(secondCallUserId).toEqual("user_B");
    expect(firstCallUserId).not.toEqual(secondCallUserId);
  });
});
