import { describe, expect, it } from "vitest"

import { documenterNeed, repoChecks } from "@/helpers/repo-checks"
import type { RepoCheckInput } from "@/helpers/repo-checks"

const complete: RepoCheckInput = {
  name: "app",
  stars: 10,
  isArchived: false,
  hasDescription: true,
  hasHomepage: true,
  topicCount: 2,
  license: "MIT",
  readmeBytes: 4000
}

describe("repoChecks", () => {
  it("lists only what a repo lacks and skips complete ones", () => {
    expect(
      repoChecks("ada", [
        complete,
        { ...complete, name: "lib", hasHomepage: false, license: null, readmeBytes: 200 }
      ])
    ).toEqual([{ name: "lib", stars: 10, missing: ["readme", "license", "homepage"] }])
  })

  it("leaves out archived, profile and .github repos", () => {
    const bare = { ...complete, hasDescription: false }
    expect(
      repoChecks("Ada", [
        { ...bare, isArchived: true },
        { ...bare, name: "ada" },
        { ...bare, name: ".github" }
      ])
    ).toEqual([])
  })

  it("looks at the ten most starred repos", () => {
    const repos = Array.from({ length: 12 }, (_, index) => ({
      ...complete,
      name: `r${index}`,
      stars: index,
      license: null
    }))
    expect(repoChecks("ada", repos).map((repo) => repo.name)).toEqual([
      "r11",
      "r10",
      "r9",
      "r8",
      "r7",
      "r6",
      "r5",
      "r4",
      "r3",
      "r2"
    ])
  })
})

describe("documenterNeed", () => {
  const bare = { ...complete, hasDescription: false }

  it("counts the live repos still missing for 80% documented", () => {
    // 10 live repos, 5 documented: the badge needs 8, so 3 more.
    const repos = [
      ...Array.from({ length: 5 }, (_, index) => ({ ...complete, name: `d${index}` })),
      ...Array.from({ length: 5 }, (_, index) => ({ ...bare, name: `b${index}` })),
      { ...bare, name: "old", isArchived: true }
    ]
    expect(documenterNeed(repos)).toBe(3)
  })

  it("is null once earned or with fewer than five live repos", () => {
    expect(documenterNeed(Array.from({ length: 5 }, () => complete))).toBeNull()
    expect(documenterNeed([bare, bare, bare])).toBeNull()
  })
})
