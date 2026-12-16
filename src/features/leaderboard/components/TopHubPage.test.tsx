import { screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer, TopHub } from "@/types/player.types"

import { TopHubPage } from "@/features/leaderboard/components/TopHubPage"
import { getTopHub } from "@/api/home-top.functions"
import { renderWithProviders } from "@/test/render"

vi.mock("@/api/home-top.functions", () => ({
  getTopHub: vi.fn()
}))

const mockGetTopHub = vi.mocked(getTopHub)

const leader = (login: string, name: string, ovr: number): ListPlayer =>
  ({
    login,
    name,
    avatarUrl: `https://avatars.githubusercontent.com/${login}`,
    ovr,
    ovrExact: ovr,
    rarity: "icon"
  }) as ListPlayer

function renderTopHub() {
  return renderWithProviders(<TopHubPage />, {
    route: { path: "/{-$lang}/top" },
    initialPath: "/top"
  })
}

describe("TopHubPage", () => {
  beforeEach(() => {
    mockGetTopHub.mockReset()
  })

  it("renders jump links, open countries and languages, and upcoming cards when present", async () => {
    const hub: TopHub = {
      countries: [
        {
          kind: "country",
          country: "TR",
          slug: "turkiye",
          total: 240,
          leader: leader("ada", "Ada Dev", 94),
          rarityCounts: { icon: 1, gold: 10, silver: 20, bronze: 30 }
        }
      ],
      languages: [
        {
          kind: "language",
          language: "TypeScript",
          slug: "typescript",
          total: 410,
          leader: leader("grace", "Grace Dev", 92),
          rarityCounts: { icon: 1, gold: 10, silver: 20, bronze: 30 }
        }
      ],
      upcomingCountries: [{ kind: "country", country: "DE", slug: "germany", total: 18, min: 25 }],
      upcomingLanguages: [{ kind: "language", language: "Rust", slug: "rust", total: 19, min: 25 }],
      countryMin: 25,
      languageMin: 25
    }
    mockGetTopHub.mockResolvedValue(hub)

    renderTopHub()

    expect(
      await screen.findByRole("heading", { name: "Countries & languages" })
    ).toBeInTheDocument()

    const nav = screen.getByRole("navigation", { name: "Page sections" })
    expect(nav).toHaveTextContent("Countries1")
    expect(nav).toHaveTextContent("Programming languages1")

    expect(screen.getByRole("link", { name: /Türkiye/ })).toHaveAttribute("href", "/top/turkiye")
    expect(screen.getByRole("link", { name: /TypeScript/ })).toHaveAttribute(
      "href",
      "/top/typescript"
    )

    expect(screen.getByRole("heading", { name: "Countries opening soon" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /Germany/ })).toHaveAttribute("href", "/top/germany")
    expect(screen.getByRole("heading", { name: "Languages opening soon" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /Rust/ })).toHaveAttribute("href", "/top/rust")
  })

  it("hides upcoming sections when no countries or languages are queued", async () => {
    const hub: TopHub = {
      countries: [
        {
          kind: "country",
          country: "TR",
          slug: "turkiye",
          total: 100,
          leader: leader("ada", "Ada Dev", 90),
          rarityCounts: { icon: 1, gold: 10, silver: 20, bronze: 30 }
        }
      ],
      languages: [
        {
          kind: "language",
          language: "Python",
          slug: "python",
          total: 150,
          leader: leader("linus", "Linus Dev", 89),
          rarityCounts: { icon: 1, gold: 10, silver: 20, bronze: 30 }
        }
      ],
      upcomingCountries: [],
      upcomingLanguages: [],
      countryMin: 25,
      languageMin: 25
    }
    mockGetTopHub.mockResolvedValue(hub)

    renderTopHub()

    await screen.findByRole("heading", { name: "Countries & languages" })
    expect(screen.queryByRole("heading", { name: "Countries opening soon" })).toBeNull()
    expect(screen.queryByRole("heading", { name: "Languages opening soon" })).toBeNull()
  })
})
