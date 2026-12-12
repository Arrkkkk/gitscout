import { describe, expect, it } from "vitest"

import { socialLinks } from "@/helpers/social-links"

const links = (websiteUrl: string | null, ...urls: string[]) =>
  socialLinks({ websiteUrl, accounts: urls.map((url) => ({ url })) })

describe("socialLinks", () => {
  it("reads the website, X and LinkedIn and ignores other networks", () => {
    expect(
      links(
        "https://ada.dev",
        "https://www.linkedin.com/in/ada/",
        "https://twitter.com/ada",
        "https://bsky.app/profile/ada.dev"
      )
    ).toEqual({
      website: "https://ada.dev/",
      x: "https://x.com/ada",
      linkedin: "https://www.linkedin.com/in/ada/"
    })
  })

  it("is empty when the profile has no links", () => {
    expect(links(null)).toEqual({})
    expect(links("")).toEqual({})
  })

  it("adds the missing scheme to a website", () => {
    expect(links("ada.dev/blog")).toEqual({ website: "https://ada.dev/blog" })
  })

  it("drops addresses that aren't plain web links", () => {
    expect(links("javascript:alert(1)")).toEqual({})
    expect(links("data:text/html,hi")).toEqual({})
    expect(links("https://ada:secret@ada.dev")).toEqual({})
    expect(links("not a url")).toEqual({})
  })

  it("strips tracking parameters and country hosts from LinkedIn", () => {
    expect(links(null, "https://tr.linkedin.com/in/ada/?isSelfProfile=true")).toEqual({
      linkedin: "https://www.linkedin.com/in/ada/"
    })
  })

  it("recognises LinkedIn in the website field and doesn't repeat it as a website", () => {
    expect(links("linkedin.com/in/ada")).toEqual({ linkedin: "https://www.linkedin.com/in/ada/" })
  })

  it("prefers the social account over the website field", () => {
    expect(links("https://x.com/old", "https://x.com/ada")).toEqual({ x: "https://x.com/ada" })
  })

  it("rejects lookalike hosts and pages that aren't profiles", () => {
    expect(
      links(
        null,
        "https://notlinkedin.com/in/ada",
        "https://linkedin.com.evil.dev/in/ada",
        "https://www.linkedin.com/company/ada",
        "https://x.com/ada/status/1"
      )
    ).toEqual({})
  })
})
