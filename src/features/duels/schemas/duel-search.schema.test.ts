import { describe, expect, it } from "vitest"

import { duelSearchSchema } from "@/features/duels/schemas/duel-search.schema"

describe("duelSearchSchema", () => {
  it("accepts valid left username and challenge=1", () => {
    expect(duelSearchSchema.parse({ left: "octocat", challenge: 1 })).toEqual({
      left: "octocat",
      challenge: 1
    })
  })

  it("drops invalid usernames and non-1 challenge flags", () => {
    expect(duelSearchSchema.parse({ left: "bad--name", challenge: 2 })).toEqual({
      left: undefined,
      challenge: undefined
    })
  })
})
