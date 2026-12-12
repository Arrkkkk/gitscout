import { describe, expect, it } from "vitest"

import { badgeCardSizeSchema, badgeLocaleSchema, badgeSizeSchema } from "@/schemas/badge.schema"

describe("badge schemas", () => {
  it("validates badge sizes and excludes mini from card sizes", () => {
    expect(badgeSizeSchema.parse("mini")).toBe("mini")
    expect(badgeSizeSchema.parse("medium")).toBe("medium")
    expect(badgeSizeSchema.parse("full")).toBe("full")

    expect(badgeCardSizeSchema.safeParse("mini").success).toBe(false)
    expect(badgeCardSizeSchema.parse("medium")).toBe("medium")
    expect(badgeCardSizeSchema.parse("full")).toBe("full")
  })

  it("validates supported badge locales", () => {
    expect(badgeLocaleSchema.parse("en")).toBe("en")
    expect(badgeLocaleSchema.parse("tr")).toBe("tr")
    expect(badgeLocaleSchema.safeParse("de").success).toBe(false)
  })
})
