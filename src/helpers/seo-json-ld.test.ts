import { describe, expect, it } from "vitest"

import { profileJsonLd, websiteJsonLd } from "@/helpers/seo-json-ld"

describe("seo-json-ld", () => {
  it("describes a profile page and links the GitHub account", () => {
    const data = JSON.parse(
      profileJsonLd(
        {
          login: "Octocat",
          name: "The Octocat",
          avatarUrl: "https://a/1",
          fetchedAt: "2026-12-01T00:00:00Z"
        },
        "/u/octocat"
      )
    ) as { "@type": string; url: string; mainEntity: { name: string; sameAs: string[] } }

    expect(data["@type"]).toBe("ProfilePage")
    expect(data.url).toMatch(/\/u\/octocat$/)
    expect(data.mainEntity.name).toBe("The Octocat")
    expect(data.mainEntity.sameAs).toEqual(["https://github.com/Octocat"])
  })

  it("never lets a value close the script tag", () => {
    const json = profileJsonLd(
      { login: "x", name: "</script><b>", avatarUrl: "", fetchedAt: "" },
      "/u/x"
    )

    expect(json).not.toContain("</script>")
    expect(JSON.parse(websiteJsonLd())["@type"]).toBe("WebSite")
  })
})
