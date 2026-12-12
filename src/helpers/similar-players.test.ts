import { describe, expect, it } from "vitest"

import type { ListPlayer } from "@/types/player.types"

import { similarCreators } from "@/helpers/similar-players"

const player = (login: string, position: ListPlayer["position"], ovrExact: number) =>
  ({ login, position, ovrExact }) as ListPlayer

describe("similarCreators", () => {
  const field = [
    player("mitchellh", "Systems", 95),
    player("someone", "Backend", 92),
    player("taylorotwell", "Backend", 93),
    player("torvalds", "Systems", 91),
    player("evanw", "Frontend", 82),
    player("robpike", "Backend", 75)
  ]

  it("pits a creator against the creators closest in score, whatever their position", () => {
    const me = { login: "Torvalds", ovrExact: 91 }
    expect(similarCreators(me, field, 3).map((entry) => entry.login)).toEqual([
      "taylorotwell",
      "mitchellh",
      "evanw"
    ])
  })

  it("is empty for anyone outside the Hall of Fame", () => {
    expect(similarCreators({ login: "someone", ovrExact: 92 }, field)).toEqual([])
  })
})
