import { describe, expect, it } from "vitest"

import { profileRise } from "@/helpers/profile-rise"

const weekly = [{ login: "Veysel", before: 40, after: 48 }]

describe("profileRise", () => {
  it("shows a verified card's gain since the newest snapshot", () => {
    expect(
      profileRise({ login: "veysel", ovr: 58, verified: true }, weekly, { veysel: 48 })
    ).toEqual({ before: 48, after: 58 })
  })

  it("hides a verified card's gain once the snapshot caught up", () => {
    expect(
      profileRise({ login: "veysel", ovr: 70, verified: true }, weekly, { veysel: 70 })
    ).toBeNull()
  })

  it("shows the weekly gain for a card that is not verified", () => {
    expect(profileRise({ login: "veysel", ovr: 58 }, weekly, { veysel: 48 })).toEqual({
      before: 40,
      after: 48
    })
  })

  it("shows nothing for a card that did not rise", () => {
    expect(profileRise({ login: "ada", ovr: 60 }, weekly, { ada: 60 })).toBeNull()
  })
})
