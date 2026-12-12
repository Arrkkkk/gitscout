import { describe, expect, it } from "vitest"

import {
  listPlayerSchema,
  scoredPlayerSchema,
  storedPlayerSchema,
  usernameSchema
} from "@/schemas/player.schema"

const minimalFacts = {
  login: "octocat",
  name: "The Octocat",
  avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
  bio: null,
  company: null,
  followers: 10,
  createdAt: "2011-01-25T18:44:36Z",
  topOrg: null,
  mergedExternalPrs: 2,
  lastYear: { commits: 5, prs: 1, reviews: 0, issues: 0, restricted: 0 },
  ownedRepos: [],
  activeRepos: [],
  commits: [
    {
      repo: "octocat/Hello-World",
      message: "feat: initial commit",
      date: "2026-01-01T00:00:00Z",
      changedFiles: 1
    }
  ],
  calendar: [],
  yearly: []
}

describe("usernameSchema", () => {
  it("trims and accepts valid GitHub usernames", () => {
    expect(usernameSchema.parse("  octo-cat1  ")).toBe("octo-cat1")
    expect(usernameSchema.parse("a")).toBe("a")
    expect(usernameSchema.parse("a".repeat(39))).toBe("a".repeat(39))
  })

  it("rejects empty, overlong, or malformed GitHub usernames", () => {
    expect(usernameSchema.safeParse("   ").success).toBe(false)
    expect(usernameSchema.safeParse("a".repeat(40)).success).toBe(false)
    expect(usernameSchema.safeParse("-octocat").success).toBe(false)
    expect(usernameSchema.safeParse("octocat-").success).toBe(false)
    expect(usernameSchema.safeParse("octo--cat").success).toBe(false)
    expect(usernameSchema.safeParse("octo_cat").success).toBe(false)
  })
})

describe("storedPlayerSchema", () => {
  it("applies legacy defaults on commits missing sha and isMerge", () => {
    const parsed = storedPlayerSchema.parse({
      login: "octocat",
      fetchedAt: "2026-11-29T00:00:00Z",
      facts: minimalFacts
    })

    expect(parsed.facts.commits?.[0]).toMatchObject({ sha: "", isMerge: false })
  })
})

describe("listPlayerSchema & scoredPlayerSchema", () => {
  it("accepts minimal valid summaries and rejects malformed values", () => {
    expect(listPlayerSchema.safeParse({ login: "a", ovrExact: 80, stats: {} }).success).toBe(true)
    expect(listPlayerSchema.safeParse({ login: "a", ovrExact: "80", stats: {} }).success).toBe(
      false
    )
    expect(listPlayerSchema.safeParse(null).success).toBe(false)

    expect(scoredPlayerSchema.safeParse({ login: "a", ovr: 80, stats: {} }).success).toBe(true)
    expect(scoredPlayerSchema.safeParse({ login: "a", ovr: "80", stats: {} }).success).toBe(false)
  })
})
