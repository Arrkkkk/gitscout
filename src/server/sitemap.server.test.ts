import { beforeEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer } from "@/types/player.types"

import { getCompanyLeagueSlugs } from "@/server/company-leagues.server"
import { cachedPlayers } from "@/server/list-cache.server"
import { sitemapResponse } from "@/server/sitemap.server"
import { getTopPageSlugs } from "@/server/top-pages.server"

vi.mock("@/server/list-cache.server", () => ({
  cachedPlayers: vi.fn()
}))

vi.mock("@/server/company-leagues.server", () => ({
  getCompanyLeagueSlugs: vi.fn()
}))

vi.mock("@/server/top-pages.server", () => ({
  getTopPageSlugs: vi.fn()
}))

const player = (login: string, fetchedAt: string) => ({ login, fetchedAt }) as unknown as ListPlayer

const FETCHED_AT = "2026-11-29T08:30:00Z"

describe("sitemapResponse", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getTopPageSlugs).mockResolvedValue(["turkey"])
    vi.mocked(getCompanyLeagueSlugs).mockResolvedValue(["github"])
  })

  it("lists the leagues page and every company league in both languages", async () => {
    vi.mocked(cachedPlayers).mockResolvedValue([])

    const body = await (await sitemapResponse()).text()

    expect(body).toContain("/league</loc>")
    expect(body).toContain("/tr/league</loc>")
    expect(body).toContain("/league/c/github</loc>")
    expect(body).toContain("/tr/league/c/github</loc>")
  })

  it("lists profiles under lowercase logins with the fetch date", async () => {
    vi.mocked(cachedPlayers).mockResolvedValue([player("Octocat", FETCHED_AT)])

    const response = await sitemapResponse()
    const body = await response.text()

    expect(response.status).toBe(200)
    expect(response.headers.get("Content-Type")).toBe("application/xml; charset=utf-8")
    expect(response.headers.get("Cache-Control")).toBe(
      "public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400"
    )
    expect(body).toContain("/u/octocat</loc>")
    expect(body).toContain("/tr/u/octocat</loc>")
    expect(body).not.toContain("/u/Octocat")
    expect(body).toContain(`<lastmod>${new Date(FETCHED_AT).toISOString()}</lastmod>`)
    expect(body).toContain("/top/turkey</loc>")
    expect(body).toContain("/leaderboard</loc>")
  })

  it("falls back to now when a fetch date is malformed", async () => {
    vi.mocked(cachedPlayers).mockResolvedValue([player("Ada", "not a date")])

    const response = await sitemapResponse()
    const body = await response.text()

    expect(response.status).toBe(200)
    expect(body).toContain("/u/ada</loc>")
    expect(body).not.toContain("Invalid Date")
  })
})
