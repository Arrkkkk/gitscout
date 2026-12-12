import { describe, expect, it } from "vitest"

import { playerKeys } from "@/api/query-keys"

describe("playerKeys.season", () => {
  it("keeps each language's recap apart, since the language picks the rival", () => {
    expect(playerKeys.season("Octocat", undefined, "tr")).not.toEqual(
      playerKeys.season("octocat", undefined, "en")
    )
    expect(playerKeys.season("Octocat", 2026, "tr")).toEqual(
      playerKeys.season("octocat", 2026, "tr")
    )
  })
})
