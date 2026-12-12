import { describe, expect, it } from "vitest"

import { aboutFaqItems, aboutFaqJsonLd, plainFaqText } from "@/features/content/helpers/about-faq"

describe("plainFaqText", () => {
  it("drops marks, list dashes and link targets", () => {
    expect(
      plainFaqText("**Bold** and _soft_.\n- `code` line\n> See the [rating page](/rating).")
    ).toBe("Bold and soft. code line See the rating page.")
  })
})

describe("aboutFaqJsonLd", () => {
  it("lists every question with a plain answer", () => {
    const data = JSON.parse(aboutFaqJsonLd()) as {
      mainEntity: { name: string; acceptedAnswer: { text: string } }[]
    }
    expect(data.mainEntity).toHaveLength(aboutFaqItems().length)
    for (const entry of data.mainEntity) {
      expect(entry.name.length).toBeGreaterThan(0)
      expect(entry.acceptedAnswer.text).not.toMatch(/\*\*|\]\(/)
    }
  })

  it("gives every question a distinct anchor id", () => {
    const ids = aboutFaqItems().map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
