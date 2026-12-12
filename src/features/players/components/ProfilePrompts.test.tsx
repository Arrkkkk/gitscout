import type { ReactNode } from "react"

import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { PlayerDetail } from "@/types/player.types"

import { ProfilePrompts } from "@/features/players/components/ProfilePrompts"
import * as m from "@/paraglide/messages.js"

const state = vi.hoisted(() => ({
  viewer: null as { login: string; birthDate: string | null } | null,
  weekly: false,
  company: null as { slug: string; name: string; rank: number | null; members: number } | null
}))

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>
}))

vi.mock("@/hooks/use-viewer", () => ({
  useViewer: () => ({ data: state.viewer })
}))

vi.mock("@/hooks/use-league", () => ({
  usePlayerCompanyLeague: () => ({ data: { league: state.company, companies: [] } })
}))

vi.mock("@/hooks/use-email-prefs", () => ({
  useEmailPrefs: () => ({ prefs: { weekly: state.weekly, news: false }, loaded: true })
}))

const player = {
  login: "octocat",
  name: "Octo Cat",
  rarity: "gold",
  ranking: { total: 1000 },
  dreamTeam: []
} as unknown as Pick<PlayerDetail, "login" | "name" | "rarity" | "ranking" | "dreamTeam">

describe("ProfilePrompts", () => {
  beforeEach(() => {
    state.viewer = null
    state.weekly = false
    state.company = null
  })

  it("shows the owner their company's league and their place in it", () => {
    state.viewer = { login: "octocat", birthDate: null }
    state.company = { slug: "trendyol", name: "Trendyol", rank: 3, members: 25 }
    render(<ProfilePrompts player={player} />)

    expect(screen.getByRole("heading", { name: "Trendyol league" })).toBeInTheDocument()
    expect(screen.getByText(/You're #3 among its verified members this month/)).toBeInTheDocument()
  })

  it("leaves the place out when the race has none for the owner", () => {
    state.viewer = { login: "octocat", birthDate: null }
    state.company = { slug: "trendyol", name: "Trendyol", rank: null, members: 25 }
    render(<ProfilePrompts player={player} />)

    expect(screen.getByText("25 people are in the Trendyol league.")).toBeInTheDocument()
  })

  it("sends a signed-out visitor to the home page, a duel and the support card", () => {
    render(<ProfilePrompts player={player} />)
    expect(screen.getByText(m.cta_title())).toBeTruthy()
    expect(screen.getByText(m.prompt_your_card_cta())).toBeTruthy()
    expect(screen.getByText(m.similar_duel({ name: player.name }))).toBeTruthy()
    expect(screen.getByText(m.prompt_support_title())).toBeTruthy()
    expect(screen.queryByText(m.league_title())).toBeNull()
  })

  it("shows a signed-in visitor the leagues card, never their own league, instead of the get-your-card box", () => {
    state.viewer = { login: "someone", birthDate: null }
    // The viewer's own company league belongs on their own profile, not on someone else's.
    state.company = { slug: "virastack", name: "Virastack", rank: 1, members: 3 }
    render(<ProfilePrompts player={player} />)
    expect(screen.queryByText(m.company_prompt_title({ name: "Virastack" }))).toBeNull()
    expect(screen.getByText(m.league_title())).toBeTruthy()
    expect(screen.getByText(m.risers_title())).toBeTruthy()
    expect(screen.getByText(m.prompt_support_title())).toBeTruthy()
    expect(screen.queryByText(m.cta_title())).toBeNull()
  })

  it("asks the owner for a birth date first", () => {
    state.viewer = { login: "octocat", birthDate: null }
    render(<ProfilePrompts player={player} />)
    expect(screen.getByText(m.dream_team_title())).toBeTruthy()
    expect(screen.getByText(m.league_title())).toBeTruthy()
    expect(screen.getByText(m.home_duel_find_rival())).toBeTruthy()
    expect(screen.getByText(m.prompt_birthday_cta())).toBeTruthy()
    expect(screen.queryByText(m.cta_title())).toBeNull()
  })

  it("asks an owner with a birth date to turn on emails", () => {
    state.viewer = { login: "octocat", birthDate: "1990-01-01" }
    render(<ProfilePrompts player={player} />)
    expect(screen.getByText(m.prompt_email_cta())).toBeTruthy()
  })

  it("shows the support card once both are done, and no team prompt with a team", () => {
    state.viewer = { login: "octocat", birthDate: "1990-01-01" }
    state.weekly = true
    render(<ProfilePrompts player={{ ...player, dreamTeam: [player] as never }} />)
    expect(screen.getByText(m.prompt_support_title())).toBeTruthy()
    expect(screen.queryByText(m.dream_team_title())).toBeNull()
  })
})
