import { screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { CompanyLeague } from "@/types/league.types"
import type { ListPlayer } from "@/types/player.types"

import { useStartGithubLogin, useViewer } from "@/hooks/use-viewer"

import { CompanyJoinBox } from "@/features/leagues/components/CompanyJoinBox"
import { renderWithProviders } from "@/test/render"

vi.mock("@/hooks/use-viewer", () => ({
  useViewer: vi.fn(),
  useStartGithubLogin: vi.fn()
}))

vi.mock("@/features/leagues/components/CompanyRace", () => ({
  CompanyRace: () => <p>race</p>
}))

const league: CompanyLeague = {
  slug: "trendyol",
  name: "Trendyol",
  logo: null,
  org: "Trendyol",
  month: "2026-12-01",
  verified: 2,
  listed: true,
  members: [{ login: "ada", player: {} as ListPlayer }]
}

const viewing = (login: string | undefined, eligible = false) =>
  vi.mocked(useViewer).mockReturnValue({
    data: login ? { login, eligible } : undefined,
    isPending: false
  } as unknown as ReturnType<typeof useViewer>)

describe("CompanyJoinBox", () => {
  beforeEach(() => {
    vi.mocked(useStartGithubLogin).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      isSuccess: false
    } as unknown as ReturnType<typeof useStartGithubLogin>)
  })

  it("tells someone on the list their GitHub profile put them there", () => {
    viewing("ada")
    renderWithProviders(<CompanyJoinBox league={league} />)

    expect(screen.getByText(/github profile says trendyol/i)).toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
    expect(screen.queryByText("race")).not.toBeInTheDocument()
  })

  it("shows the race only to a verified member", () => {
    viewing("ada", true)
    renderWithProviders(<CompanyJoinBox league={league} />)

    expect(screen.getByText("race")).toBeInTheDocument()
  })

  it("keeps the race from a verified person outside the company", () => {
    viewing("linus", true)
    renderWithProviders(<CompanyJoinBox league={league} />)

    expect(screen.queryByText("race")).not.toBeInTheDocument()
  })

  it("points someone outside the table to the company field", () => {
    viewing("linus")
    renderWithProviders(<CompanyJoinBox league={league} />)

    expect(screen.getByText(/put @Trendyol in the company field/i)).toBeInTheDocument()
  })

  it("asks a visitor to sign in, saying what it adds", () => {
    viewing(undefined)
    renderWithProviders(<CompanyJoinBox league={league} />)

    expect(screen.getByRole("button", { name: /github/i })).toBeInTheDocument()
    expect(screen.getByText(/monthly contribution race/i)).toBeInTheDocument()
  })

  it("invites a visitor to be the first verified member of a league without one", () => {
    viewing(undefined)
    renderWithProviders(<CompanyJoinBox league={{ ...league, verified: 0 }} />)

    expect(screen.getByText(/no verified member yet/i)).toBeInTheDocument()
  })
})
