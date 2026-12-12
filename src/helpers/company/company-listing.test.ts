import { describe, expect, it } from "vitest"

import { COMPANY_LEAGUE_MIN, LEAGUE_ACTIVE_MIN } from "@/constants/league.constants"

import { isListedCompany } from "@/helpers/company/company-listing"

const people = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ login: `dev${index}` }))
const company = (count: number, org: string | null = "acme") => ({ org, members: people(count) })
const nobody = () => false
const everyone = () => true

describe("isListedCompany", () => {
  it("lists a company once enough people name it", () => {
    expect(isListedCompany(company(COMPANY_LEAGUE_MIN), nobody)).toBe(true)
  })

  it("leaves a small company without verified members off the list", () => {
    expect(isListedCompany(company(COMPANY_LEAGUE_MIN - 1), nobody)).toBe(false)
  })

  it("leaves a one-person company off the list even when that person is verified", () => {
    expect(isListedCompany(company(1), everyone)).toBe(false)
  })

  it("lists a small company with as many verified members as an active league", () => {
    expect(isListedCompany(company(LEAGUE_ACTIVE_MIN), everyone)).toBe(true)
    expect(isListedCompany(company(LEAGUE_ACTIVE_MIN), (login) => login !== "dev0")).toBe(false)
  })

  it("always lists the hand-picked companies, whatever the case of the handle", () => {
    expect(isListedCompany(company(1, "ViraStack"), nobody)).toBe(true)
  })
})
