import { describe, it, expect } from "vitest";
import { compareSnapshots } from "@/lib/sync/compare";

describe("compareSnapshots", () => {
  it("reports no changes when the sets are identical", () => {
    const result = compareSnapshots(["A", "B", "C"], ["A", "B", "C"]);
    expect(result.newFollowerIds).toEqual([]);
    expect(result.unfollowerIds).toEqual([]);
    expect(result.remainingIds.sort()).toEqual(["A", "B", "C"]);
  });

  it("detects new followers", () => {
    const result = compareSnapshots(["A", "B"], ["A", "B", "C"]);
    expect(result.newFollowerIds).toEqual(["C"]);
    expect(result.unfollowerIds).toEqual([]);
  });

  it("detects unfollowers", () => {
    const result = compareSnapshots(["A", "B", "C"], ["A", "B"]);
    expect(result.unfollowerIds).toEqual(["C"]);
    expect(result.newFollowerIds).toEqual([]);
  });

  it("detects both new followers and unfollowers in the same sync (spec example)", () => {
    // Previous: A, B, C, D  →  Current: A, B, D, E
    // Expected: new follower E, unfollowed C
    const result = compareSnapshots(["A", "B", "C", "D"], ["A", "B", "D", "E"]);
    expect(result.newFollowerIds).toEqual(["E"]);
    expect(result.unfollowerIds).toEqual(["C"]);
    expect(result.remainingIds.sort()).toEqual(["A", "B", "D"]);
  });

  it("treats an empty previous snapshot as everyone being new", () => {
    const result = compareSnapshots([], ["A", "B"]);
    expect(result.newFollowerIds.sort()).toEqual(["A", "B"]);
    expect(result.unfollowerIds).toEqual([]);
  });

  it("treats an empty current snapshot as everyone having unfollowed", () => {
    const result = compareSnapshots(["A", "B"], []);
    expect(result.unfollowerIds.sort()).toEqual(["A", "B"]);
    expect(result.newFollowerIds).toEqual([]);
  });

  it("handles two empty snapshots without error", () => {
    const result = compareSnapshots([], []);
    expect(result.newFollowerIds).toEqual([]);
    expect(result.unfollowerIds).toEqual([]);
    expect(result.remainingIds).toEqual([]);
  });

  it("is idempotent: diffing the same pair twice yields the same result", () => {
    const first = compareSnapshots(["A", "B", "C"], ["A", "D"]);
    const second = compareSnapshots(["A", "B", "C"], ["A", "D"]);
    expect(second).toEqual(first);
  });

  it("ignores duplicate ids within a single snapshot", () => {
    const result = compareSnapshots(["A", "A", "B"], ["A", "B", "B", "C"]);
    expect(result.newFollowerIds).toEqual(["C"]);
    expect(result.unfollowerIds).toEqual([]);
    expect(result.remainingIds.sort()).toEqual(["A", "B"]);
  });
});
