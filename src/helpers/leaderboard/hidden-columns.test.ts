import { describe, expect, it } from "vitest"

import {
  hideableColumnOf,
  parseHiddenColumns,
  serializeHiddenColumns,
  showsChange
} from "@/helpers/leaderboard/hidden-columns"

describe("parseHiddenColumns", () => {
  it("hides nothing by default", () => {
    expect(parseHiddenColumns({ hide: undefined, sort: "ovr" })).toEqual([])
  })

  it("keeps the fixed order and never hides the name or the score", () => {
    expect(parseHiddenColumns({ hide: "stats, role,name,ovr", sort: "ovr" })).toEqual([
      "role",
      "stats"
    ])
  })

  it("hides the languages, which nothing sorts by", () => {
    expect(parseHiddenColumns({ hide: "language", sort: "position" })).toEqual(["language"])
  })

  it("keeps the sorted column visible", () => {
    expect(parseHiddenColumns({ hide: "role,stats", sort: "act" })).toEqual(["role"])
    expect(parseHiddenColumns({ hide: "role,stats", sort: "position" })).toEqual(["stats"])
    expect(parseHiddenColumns({ hide: "role,stats", sort: "followers" })).toEqual(["role", "stats"])
  })
})

describe("showsChange", () => {
  it("is on until the reader hides it", () => {
    expect(showsChange(undefined)).toBe(true)
    expect(showsChange("role")).toBe(true)
    expect(showsChange("change,stats")).toBe(false)
  })

  it("is hidden with the others in their fixed order", () => {
    expect(parseHiddenColumns({ hide: "stats,change", sort: "ovr" })).toEqual(["change", "stats"])
  })
})

describe("hideableColumnOf", () => {
  it("groups the six stats and leaves always visible columns out", () => {
    expect(hideableColumnOf("exp")).toBe("stats")
    expect(hideableColumnOf("position")).toBe("role")
    expect(hideableColumnOf("ovr")).toBeUndefined()
    expect(hideableColumnOf("stars")).toBeUndefined()
  })
})

describe("serializeHiddenColumns", () => {
  it("drops the parameter when nothing is hidden", () => {
    expect(serializeHiddenColumns([])).toBeUndefined()
    expect(serializeHiddenColumns(["role", "stats"])).toBe("role,stats")
  })
})
