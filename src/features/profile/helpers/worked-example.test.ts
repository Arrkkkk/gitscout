import { describe, expect, it } from "vitest"

import { SAMPLE_PLAYERS } from "@/constants/sample-players.constants"

import { sampleFacts } from "@/helpers/sample-facts"
import { scorePlayer } from "@/helpers/scoring/score-player"

import { sampleWorkedExample, WORKED_EXAMPLE_DATE } from "@/features/profile/helpers/worked-example"

describe("workedExample", () => {
  it("adds up to the rating scorePlayer gives the same sample", () => {
    const example = sampleWorkedExample()
    const sample = SAMPLE_PLAYERS.find((item) => item.login === "sample-gold")
    if (!example || !sample) throw new Error("missing sample")
    const player = scorePlayer(sampleFacts(sample, WORKED_EXAMPLE_DATE), WORKED_EXAMPLE_DATE)

    expect(example.rows).toHaveLength(6)
    expect(Math.round(example.exact * 100) / 100).toBe(player.ovrExact)
    expect(Math.round(example.exact)).toBe(example.ovr)
    expect(example.rarity).toBe(player.rarity)
  })
})
