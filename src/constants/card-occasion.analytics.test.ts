import { describe, expect, it } from "vitest"

import { CARD_OCCASIONS } from "@/constants/card-occasion.constants"
import { CREATOR_IDS } from "@/constants/creator-cards.constants"
import { TEAMS } from "@/constants/team.constants"
import { analyticsEventSchema } from "@/schemas/analytics.schema"

describe("special card ids in analytics", () => {
  // A saved special card is reported by its id; one the schema rejects would never be counted.
  it("accepts every occasion, team and creator card", () => {
    const ids = [...Object.keys(CARD_OCCASIONS), ...TEAMS, ...CREATOR_IDS]
    const rejected = ids.filter(
      (occasion) =>
        !analyticsEventSchema.safeParse({
          name: "special_card_saved",
          login: "shadcn",
          occasion,
          via: "download"
        }).success
    )
    expect(rejected).toEqual([])
  })
})
