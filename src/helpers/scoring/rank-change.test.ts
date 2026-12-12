import { describe, expect, it } from "vitest"

import { rankChanges } from "@/helpers/scoring/rank-change"

describe("rankChanges", () => {
  it("counts the places everyone moved", () => {
    const changes = rankChanges(["c", "a", "b"], { a: 1, b: 2, c: 3 })
    expect(Object.fromEntries(changes)).toEqual({ c: 2, a: -1, b: -1 })
  })

  it("doesn't let new cards push anyone down", () => {
    const changes = rankChanges(["new-1", "a", "new-2", "b"], { a: 1, b: 2 })
    expect(Object.fromEntries(changes)).toEqual({ "new-1": "new", a: 0, "new-2": "new", b: 0 })
  })

  it("ignores people who left the list", () => {
    expect(rankChanges(["b"], { a: 1, b: 2 }).get("b")).toBe(0)
  })

  it("measures a filtered list against its own members only", () => {
    // y climbed from 3rd to 2nd overall but was already first among the filtered players.
    const changes = rankChanges(["y", "t"], { x: 1, w: 2, y: 3, t: 4 })
    expect(Object.fromEntries(changes)).toEqual({ y: 0, t: 0 })
  })

  it("reads logins in any letter case", () => {
    expect(rankChanges(["B", "A"], { a: 1, b: 2 }).get("b")).toBe(1)
  })

  it("shows nothing without a baseline", () => {
    expect(rankChanges(["a", "b"], {}).size).toBe(0)
  })
})
