import { describe, expect, it } from "vitest"

import { seasonLanguages } from "@/helpers/season/season-languages"

describe("seasonLanguages", () => {
  it("weights each repo's language mix by the square root of the player's commits to it", () => {
    const shares = seasonLanguages([
      {
        languages: [
          { name: "Crystal", size: 900 },
          { name: "Shell", size: 100 }
        ],
        commits: 90
      },
      { languages: [{ name: "Python", size: 50 }], commits: 10 }
    ])
    expect(shares.map((language) => language.name)).toEqual(["Crystal", "Python", "Shell"])
    // Weights 0.9·√90, √10 and 0.1·√90.
    expect(shares[0]?.share).toBeCloseTo(0.675, 2)
    expect(shares[1]?.share).toBeCloseTo(0.25, 2)
    expect(shares[2]?.share).toBeCloseTo(0.075, 2)
  })

  it("keeps one commit to a huge repo from deciding the year", () => {
    const shares = seasonLanguages([
      { languages: [{ name: "C", size: 1_000_000_000 }], commits: 1 },
      { languages: [{ name: "TypeScript", size: 10_000 }], commits: 99 }
    ])
    expect(shares[0]?.name).toBe("TypeScript")
    expect(shares[0]?.share).toBeCloseTo(0.909, 2)
  })

  it("keeps one busy repo of content from hiding the rest of the year's code", () => {
    // A prompt library: thousands of commits to a repo that is mostly MDX and HTML by size.
    const shares = seasonLanguages([
      {
        languages: [
          { name: "MDX", size: 16_000 },
          { name: "HTML", size: 13_000 },
          { name: "TypeScript", size: 6_000 }
        ],
        commits: 2800
      },
      ...Array.from({ length: 12 }, () => ({
        languages: [{ name: "JavaScript", size: 1000 }],
        commits: 60
      })),
      ...Array.from({ length: 5 }, () => ({
        languages: [{ name: "Swift", size: 1000 }],
        commits: 40
      }))
    ])
    expect(shares[0]?.name).toBe("JavaScript")
  })

  it("leaves out repos without commits or code", () => {
    expect(
      seasonLanguages([
        { languages: [{ name: "Ruby", size: 5000 }], commits: 0 },
        { languages: [], commits: 12 }
      ])
    ).toEqual([])
  })
})
