import { describe, expect, it } from "vitest"

import { canSeeCompanyRace } from "@/helpers/company/company-race"

const members = [{ login: "Ada" }, { login: "linus" }]

describe("canSeeCompanyRace", () => {
  it("lets a verified member in, whatever the login's case", () => {
    expect(canSeeCompanyRace({ login: "ada", eligible: true }, members)).toBe(true)
  })

  it("keeps out a visitor", () => {
    expect(canSeeCompanyRace(null, members)).toBe(false)
  })

  it("keeps out a member whose account isn't verified", () => {
    expect(canSeeCompanyRace({ login: "ada", eligible: false }, members)).toBe(false)
  })

  it("keeps out a verified person from another company", () => {
    expect(canSeeCompanyRace({ login: "grace", eligible: true }, members)).toBe(false)
  })
})
