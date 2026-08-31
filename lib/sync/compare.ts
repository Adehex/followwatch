/**
 * The core unfollow-detection algorithm (spec section 15), kept as a pure,
 * side-effect-free function so it's trivial to unit test exhaustively
 * (see tests/sync/compare.test.ts) independent of the database or the X API.
 *
 *   newFollowers = current - previous
 *   unfollowers  = previous - current
 *   remaining    = previous ∩ current
 *
 * Followers are identified by xUserId (stable even across username
 * changes), not by @username.
 */

export interface SnapshotDiff {
  newFollowerIds: string[];
  unfollowerIds: string[];
  remainingIds: string[];
}

export function compareSnapshots(
  previousFollowerIds: Iterable<string>,
  currentFollowerIds: Iterable<string>
): SnapshotDiff {
  const previous = new Set(previousFollowerIds);
  const current = new Set(currentFollowerIds);

  const newFollowerIds: string[] = [];
  const remainingIds: string[] = [];
  for (const id of current) {
    if (previous.has(id)) {
      remainingIds.push(id);
    } else {
      newFollowerIds.push(id);
    }
  }

  const unfollowerIds: string[] = [];
  for (const id of previous) {
    if (!current.has(id)) {
      unfollowerIds.push(id);
    }
  }

  return { newFollowerIds, unfollowerIds, remainingIds };
}
