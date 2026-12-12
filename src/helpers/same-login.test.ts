import { describe, expect, it } from "vitest"

import { sameLogin } from "@/helpers/same-login"

describe("sameLogin", () => {
  it("ignores case", () => {
    expect(sameLogin("OmerGulcicek", "omergulcicek")).toBe(true)
    expect(sameLogin("octocat", "octocat")).toBe(true)
  })

  it("tells different logins apart", () => {
    expect(sameLogin("octocat", "octodog")).toBe(false)
  })

  it("is false when either login is missing", () => {
    expect(sameLogin(undefined, "octocat")).toBe(false)
    expect(sameLogin("octocat", null)).toBe(false)
    expect(sameLogin(undefined, undefined)).toBe(false)
    expect(sameLogin(null, null)).toBe(false)
  })
})
