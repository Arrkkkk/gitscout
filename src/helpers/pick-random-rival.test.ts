import { describe, expect, it } from "vitest"

import type { ListPlayer } from "@/types/player.types"

import { pickRandomRival } from "@/helpers/pick-random-rival"

const player = (login: string, ovrExact: number) => ({ login, ovrExact }) as ListPlayer
const players = [player("low", 41), player("near-a", 79), player("near-b", 84), player("top", 95)]

describe("pickRandomRival", () => {
  it("only draws players close to the given score", () => {
    const drawn = [0, 0.3, 0.6, 0.99].map(
      (value) => pickRandomRival(players, 80, () => value)?.login
    )
    expect(new Set(drawn)).toEqual(new Set(["near-a", "near-b"]))
  })

  it("falls back to anyone when nobody is close", () => {
    expect(pickRandomRival(players, 10, () => 0)?.login).toBe("low")
  })

  it("draws from everyone without a score and returns null for an empty list", () => {
    expect(pickRandomRival(players, undefined, () => 0.99)?.login).toBe("top")
    expect(pickRandomRival([], 80)).toBeNull()
  })
})
