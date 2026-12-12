import { describe, expect, it } from "vitest"

import type { ListPlayer } from "@/types/player.types"
import { leaderboardSearchDefaults } from "@/schemas/leaderboard-search.schema"

import { leaderboardFacets, queryLeaderboard } from "@/helpers/leaderboard/leaderboard-query"

// Only the fields the query reads; the list arrives sorted by OVR like the server cache.
const player = (
  login: string,
  name: string,
  ovrExact: number,
  extra: Partial<ListPlayer> = {}
): ListPlayer =>
  ({
    login,
    name,
    ovrExact,
    ovr: Math.round(ovrExact),
    position: "Frontend",
    rarity: "gold",
    stats: { act: { value: 50 } },
    ...extra
  }) as ListPlayer

const players = [
  player("ada", "Ada", 90, { rarity: "icon", claimedCountry: "TR", verified: true }),
  player("bob", "bob", 85, {
    position: "Backend",
    stats: { act: { value: 70 } } as ListPlayer["stats"]
  }),
  player("cem", "Cem", 85, { position: "Backend", claimedCountry: "TR" }),
  player("deniz", "Önder Deniz", 70, { rarity: "silver", cardTeam: "besiktas" }),
  player("eda", "Eda", 60, {
    rarity: "bronze",
    stats: { act: { value: 70 } } as ListPlayer["stats"]
  })
]

const base = { ...leaderboardSearchDefaults }
const logins = (list: { login: string }[]) => list.map((entry) => entry.login)

describe("queryLeaderboard", () => {
  it("returns everyone by OVR with ranks", () => {
    const result = queryLeaderboard(players, base, "en")
    expect(logins(result.players)).toEqual(["ada", "bob", "cem", "deniz", "eda"])
    expect(result.players.map((entry) => entry.rank)).toEqual([1, 2, 3, 4, 5])
    expect(result).toMatchObject({ matched: 5, total: 5 })
  })

  it("ranks inside the filtered pool", () => {
    const result = queryLeaderboard(players, { ...base, pos: "backend" }, "en")
    expect(logins(result.players)).toEqual(["bob", "cem"])
    expect(result.players.map((entry) => entry.rank)).toEqual([1, 2])
    expect(result).toMatchObject({ matched: 2, total: 5 })
  })

  it("keeps the real rank when searching", () => {
    const result = queryLeaderboard(players, { ...base, q: "onder" }, "tr")
    expect(result.players).toMatchObject([{ login: "deniz", rank: 4 }])
  })

  it("applies country, rarity, verified and team filters", () => {
    expect(logins(queryLeaderboard(players, { ...base, country: "tr" }, "en").players)).toEqual([
      "ada",
      "cem"
    ])
    expect(logins(queryLeaderboard(players, { ...base, rarity: "silver" }, "en").players)).toEqual([
      "deniz"
    ])
    expect(logins(queryLeaderboard(players, { ...base, verified: 1 }, "en").players)).toEqual([
      "ada"
    ])
    expect(logins(queryLeaderboard(players, { ...base, team: 1 }, "en").players)).toEqual(["deniz"])
  })

  it("sorts names case-insensitively", () => {
    const result = queryLeaderboard(players, { ...base, sort: "name", dir: "asc" }, "en")
    expect(logins(result.players)).toEqual(["ada", "bob", "cem", "eda", "deniz"])
  })

  it("breaks ties by OVR order in both directions", () => {
    const desc = queryLeaderboard(players, { ...base, sort: "act", dir: "desc" }, "en")
    expect(logins(desc.players)).toEqual(["bob", "eda", "ada", "cem", "deniz"])
    const asc = queryLeaderboard(players, { ...base, sort: "act", dir: "asc" }, "en")
    expect(logins(asc.players)).toEqual(["ada", "cem", "deniz", "bob", "eda"])
  })

  it("sorts by an added column", () => {
    const withPrs = [
      player("ada", "Ada", 90, { year: { prs: 3 } as ListPlayer["year"] }),
      player("bob", "Bob", 85, { year: { prs: 40 } as ListPlayer["year"] })
    ]
    const result = queryLeaderboard(withPrs, { ...base, sort: "prs" }, "en")
    expect(result.players).toMatchObject([
      { login: "bob", rank: 1 },
      { login: "ada", rank: 2 }
    ])
  })

  it("filters by language", () => {
    const coders = players.map((entry) => ({
      ...entry,
      languages: entry.login === "cem" || entry.login === "eda" ? ["Go", "HTML"] : ["Rust"]
    }))
    const go = queryLeaderboard(coders, { ...base, language: "go" }, "en")
    expect(logins(go.players)).toEqual(["cem", "eda"])
    expect(go.players.map((entry) => entry.rank)).toEqual([1, 2])
    expect(queryLeaderboard(coders, { ...base, language: "html" }, "en").matched).toBe(5)
  })

  it("sorts by profile views and keeps the OVR order on ties", () => {
    const viewed = players.map((entry) => ({ ...entry, views: entry.login === "eda" ? 9 : 0 }))
    const result = queryLeaderboard(viewed, { ...base, sort: "views" }, "en")
    expect(logins(result.players)).toEqual(["eda", "ada", "bob", "cem", "deniz"])
    expect(result.players[0]).toMatchObject({ rank: 1, views: 9 })
  })

  it("numbers the rows in the current sort, whatever the direction", () => {
    const asc = queryLeaderboard(players, { ...base, sort: "act", dir: "asc" }, "en")
    expect(asc.players.map((entry) => entry.rank)).toEqual([1, 2, 3, 4, 5])
  })

  it("keeps the rank of the current sort when searching", () => {
    const result = queryLeaderboard(players, { ...base, sort: "act", q: "eda" }, "en")
    expect(result.players).toMatchObject([{ login: "eda", rank: 2 }])
  })

  it("slices after sorting and still reports the full match count", () => {
    const result = queryLeaderboard(players, { ...base, sort: "ovr", dir: "asc", limit: 2 }, "en")
    expect(logins(result.players)).toEqual(["eda", "deniz"])
    expect(result.matched).toBe(5)
  })
})

describe("leaderboardFacets", () => {
  it("summarizes the whole list", () => {
    expect(leaderboardFacets(players)).toMatchObject({
      total: 5,
      rarityCounts: { icon: 1, gold: 2, silver: 1, bronze: 1 },
      positions: ["Frontend", "Backend"],
      hasVerified: true,
      hasTeam: true,
      countries: [{ country: "TR", count: 2 }],
      unknownCountry: 3,
      countryTotal: 5,
      languageTotal: 5
    })
  })

  const coders = players.map((entry) => ({
    ...entry,
    languages: { ada: ["Go"], bob: ["Go", "Lua"], cem: ["Rust"] }[entry.login] ?? []
  }))

  it("counts languages inside the picked country, and countries inside the picked language", () => {
    const turkish = leaderboardFacets(coders, { country: "tr" })
    expect(turkish.languages).toEqual([
      { language: "Go", count: 1 },
      { language: "Rust", count: 1 }
    ])
    expect(turkish).toMatchObject({ languageTotal: 2, countryTotal: 5, unknownCountry: 3 })
    expect(turkish.countries).toEqual([{ country: "TR", count: 2 }])

    const go = leaderboardFacets(coders, { language: "go" })
    expect(go).toMatchObject({ countryTotal: 2, unknownCountry: 1, languageTotal: 5 })
    expect(go.countries).toEqual([{ country: "TR", count: 1 }])
    expect(go.languages).toContainEqual({ language: "Lua", count: 1 })
  })

  it("applies the other filters too, but not to the summary", () => {
    const backend = leaderboardFacets(coders, { pos: "backend" })
    expect(backend).toMatchObject({ languageTotal: 2, total: 5, rarityCounts: { icon: 1 } })
    expect(backend.positions).toEqual(["Frontend", "Backend"])
  })

  it("keeps the picked option when nobody is left in it", () => {
    const facets = leaderboardFacets(coders, { country: "de", language: "lua" })
    expect(facets.countries).toContainEqual({ country: "DE", count: 0 })
    expect(facets.languages).toEqual([{ language: "Lua", count: 0 }])
  })
})
