import { readFileSync } from "node:fs"

import { describe, expect, it } from "vitest"

import { readmeBadgeSnippet } from "@/helpers/card/readme-badge"

describe("readmeBadgeSnippet", () => {
  it("mini rozeti Markdown olarak oyuncu sayfasına bağlar", () => {
    expect(readmeBadgeSnippet("https://gitscout.io", "octocat")).toBe(
      "[![Gitscout](https://gitscout.io/badge/octocat.svg)](https://gitscout.io/u/octocat)"
    )
  })

  it("kartları iki kat PNG'yi küçülten HTML olarak verir", () => {
    expect(readmeBadgeSnippet("https://gitscout.io", "octocat", "medium")).toBe(
      '<a href="https://gitscout.io/u/octocat"><img src="https://gitscout.io/badge/octocat.png?size=medium" alt="Gitscout" width="220"></a>'
    )
    expect(readmeBadgeSnippet("https://gitscout.io", "octocat", "full")).toContain(
      'badge/octocat.png?size=full" alt="Gitscout" width="320"'
    )
  })

  it("İngilizce dışındaki dili adrese ekler, varsayılanı eklemez", () => {
    expect(readmeBadgeSnippet("https://gitscout.io", "octocat", "mini", "tr")).toContain(
      "https://gitscout.io/badge/octocat.svg?lang=tr"
    )
    expect(readmeBadgeSnippet("https://gitscout.io", "octocat", "full", "tr")).toContain(
      "https://gitscout.io/badge/octocat.png?size=full&lang=tr"
    )
    expect(readmeBadgeSnippet("https://gitscout.io", "octocat", "full", "en")).not.toContain(
      "lang="
    )
  })

  it("kod rozetini type=code ile SVG Markdown olarak verir, dili sona ekler", () => {
    expect(readmeBadgeSnippet("https://gitscout.io", "octocat", "code")).toBe(
      "[![Gitscout](https://gitscout.io/badge/octocat.svg?type=code)](https://gitscout.io/u/octocat)"
    )
    expect(readmeBadgeSnippet("https://gitscout.io", "octocat", "code", "tr")).toContain(
      "https://gitscout.io/badge/octocat.svg?type=code&lang=tr"
    )
  })

  it.each(["mini", "medium", "full", "code"] as const)(
    "llms.txt içindeki %s örneğiyle aynı biçimde",
    (size) => {
      const llms = readFileSync("public/llms.txt", "utf8")
      expect(llms).toContain(readmeBadgeSnippet("https://gitscout.io", "<username>", size))
    }
  )

  it("pixel ve LEGO rozetlerini type ile SVG Markdown olarak verir", () => {
    expect(readmeBadgeSnippet("https://gitscout.io", "torvalds", "pixel")).toBe(
      "[![Gitscout](https://gitscout.io/badge/torvalds.svg?type=pixel)](https://gitscout.io/u/torvalds)"
    )
    expect(readmeBadgeSnippet("https://gitscout.io", "torvalds", "lego", "tr")).toBe(
      "[![Gitscout](https://gitscout.io/badge/torvalds.svg?type=lego&lang=tr)](https://gitscout.io/u/torvalds)"
    )
  })
})
