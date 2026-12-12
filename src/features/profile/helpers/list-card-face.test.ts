import { describe, expect, it } from "vitest"

import type { ListPlayer } from "@/types/player.types"

import { listCardFace } from "@/features/profile/helpers/list-card-face"

const player = (extra: Partial<ListPlayer>) =>
  ({ login: "someone-unknown", ...extra }) as ListPlayer

describe("listCardFace", () => {
  it("seçilen pixel ya da LEGO kartını verir", () => {
    expect(listCardFace(player({ cardStyle: "lego" }))).toBe("lego")
    expect(listCardFace(player({ cardStyle: "pixel" }))).toBe("pixel")
  })

  it("seçim yoksa gerçek kart kalır", () => {
    expect(listCardFace(player({}))).toBeUndefined()
  })
})
