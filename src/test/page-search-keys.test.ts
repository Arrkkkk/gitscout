import { describe, expect, it } from "vitest"

import { homeSearchSchema, leaderboardPageSearchSchema } from "@/schemas/leaderboard-search.schema"

import { pageSearchKeys } from "@/helpers/cacheable-page"

import { duelSearchSchema } from "@/features/duels/schemas/duel-search.schema"
import { specialCardsSearchSchema } from "@/features/players/schemas/special-cards-search.schema"
import { seasonSearchSchema } from "@/features/recaps/schemas/season-search.schema"

// The redirect that drops unknown query keys must never drop one a page reads.
describe("pageSearchKeys", () => {
  it.each([
    ["/", homeSearchSchema],
    ["/tr", homeSearchSchema],
    ["/leaderboard", leaderboardPageSearchSchema],
    ["/tr/vs", duelSearchSchema],
    ["/special-cards", specialCardsSearchSchema],
    ["/u/torvalds/recap", seasonSearchSchema]
  ])("keeps every key %s reads", (path, schema) => {
    expect([...(pageSearchKeys(path) ?? [])].sort()).toEqual(Object.keys(schema.shape).sort())
  })
})
