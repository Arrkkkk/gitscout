import { describe, expect, it } from "vitest"

import { CREATOR_CARDS, CREATOR_IDS } from "@/constants/creator-cards.constants"

import {
  creatorCardFor,
  creatorCardVars,
  creatorHonorWish,
  isCreatorId,
  toFallbackCreatorPlayer
} from "@/helpers/card/creator-card"

describe("creator-card helpers", () => {
  it("matches creator logins case-insensitively and ignores unknown logins", () => {
    expect(creatorCardFor("josevalim")).toBe("josevalim")
    expect(creatorCardFor("TORVALDS")).toBe("torvalds")
    expect(creatorCardFor("Rich-Harris")).toBe("rich-harris")
    expect(creatorCardFor("rich-harris")).toBe("rich-harris")
    expect(creatorCardFor("octocat")).toBeUndefined()
  })

  it("narrows creator ids cleanly", () => {
    for (const id of CREATOR_IDS) expect(isCreatorId(id)).toBe(true)
    expect(isCreatorId("birthday")).toBe(false)
    expect(isCreatorId("arsenal")).toBe(false)
  })

  it("keeps proper nouns intact across English and Turkish honor wishes", () => {
    expect(creatorHonorWish("josevalim", "en")).toBe("Creator of Elixir")
    expect(creatorHonorWish("josevalim", "tr")).toBe("Elixir yaratıcısı")
    expect(creatorHonorWish("robpike", "en")).toBe("Creator of Go & UTF-8")
    expect(creatorHonorWish("robpike", "tr")).toBe("Go & UTF-8 yaratıcısı")
  })

  it("builds valid fallback players and CSS custom properties for every creator", () => {
    for (const spec of CREATOR_CARDS) {
      const player = toFallbackCreatorPlayer(spec)
      expect(player.login).toBe(spec.login)
      expect(player.avatarUrl).toBe(`https://avatars.githubusercontent.com/u/${spec.githubId}?v=4`)

      const vars = creatorCardVars(spec.id)
      expect(vars["--bg-1"]).toBe(spec.theme.face[0])
      expect(vars["--card-accent"]).toBe(spec.theme.accent)
      expect(vars.backgroundImage).toBe(spec.theme.frameGradient)
    }
  })
})
