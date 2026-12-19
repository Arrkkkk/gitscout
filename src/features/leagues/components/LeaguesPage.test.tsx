import { screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { LeagueBoard, MyLeague } from "@/types/league.types"

import { useStartGithubLogin, useViewer } from "@/hooks/use-viewer"

import { LeaguesPage } from "@/features/leagues/components/LeaguesPage"
import { getLeagueBoard } from "@/api/company-league.functions"
import { createLeague, getMyLeagues } from "@/api/league.functions"
import { renderWithProviders } from "@/test/render"

vi.mock("@/hooks/use-viewer", () => ({
  useViewer: vi.fn(),
  useStartGithubLogin: vi.fn()
}))

vi.mock("@/api/league.functions", () => ({
  createLeague: vi.fn(),
  deleteLeague: vi.fn(),
  getLeague: vi.fn(),
  getMyLeagues: vi.fn(),
  joinLeague: vi.fn(),
  leaveLeague: vi.fn()
}))

vi.mock("@/api/company-league.functions", () => ({
  getLeagueBoard: vi.fn(),
  getCompanyLeague: vi.fn(),
  getPlayerCompanyLeague: vi.fn()
}))

const face = (login: string) => ({
  login,
  avatarUrl: `https://avatars.githubusercontent.com/${login}`
})

const league: MyLeague = {
  code: "a24jtpf9ua",
  boardKey: "k0d5eve11e12",
  name: "Kod Sevenler",
  members: 8,
  faces: ["ada", "linus", "grace", "ken", "dennis"].map(face),
  standing: { place: 2, points: 94 },
  daysLeft: 20
}

const board: LeagueBoard = {
  month: "2026-12-01",
  daysLeft: 24,
  entries: [
    {
      kind: "company",
      id: "trendyol",
      name: "Trendyol",
      members: 25,
      verified: 0,
      score: null,
      rank: null,
      faces: [face("ada")],
      initials: [],
      logo: "https://github.com/Trendyol.png"
    },
    {
      kind: "friend",
      id: league.boardKey,
      name: "Kod Sevenler",
      members: 8,
      verified: 8,
      score: 55,
      rank: 1,
      faces: [],
      initials: ["L", "G"],
      logo: null
    },
    {
      kind: "friend",
      id: "0therleague0",
      name: "Ekip",
      members: 4,
      verified: 4,
      score: 40,
      rank: 2,
      faces: [],
      initials: ["G"],
      logo: null
    }
  ]
}

function renderPage() {
  return renderWithProviders(<LeaguesPage />, { route: { path: "/{-$lang}/league" } })
}

const signedIn = () =>
  vi.mocked(useViewer).mockReturnValue({
    data: { login: "ada" },
    isPending: false
  } as unknown as ReturnType<typeof useViewer>)

describe("LeaguesPage", () => {
  beforeEach(() => {
    vi.mocked(getLeagueBoard).mockResolvedValue(board)
    vi.mocked(useStartGithubLogin).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      isSuccess: false
    } as unknown as ReturnType<typeof useStartGithubLogin>)
  })

  it("ranks companies and friend leagues, marking the ones people joined", async () => {
    signedIn()
    vi.mocked(getMyLeagues).mockResolvedValue([])
    renderPage()

    const company = await screen.findByRole("link", { name: /trendyol/i })
    expect(company).toHaveAttribute("href", "/league/c/trendyol")
    const waiting = screen.getByRole("region", { name: /company leagues/i })
    expect(within(waiting).getByRole("link", { name: /trendyol/i })).toBe(company)
    expect(within(waiting).getByText(/automatic/i)).toBeInTheDocument()
    const ranked = screen.getByRole("region", { name: /this month's ranking/i })
    expect(within(ranked).queryByText("Trendyol")).not.toBeInTheDocument()
    expect(within(ranked).getByText("8 verified")).toBeInTheDocument()
  })

  it("puts companies with verified people above the A–Z grid", async () => {
    signedIn()
    vi.mocked(getMyLeagues).mockResolvedValue([])
    vi.mocked(getLeagueBoard).mockResolvedValue({
      ...board,
      entries: [
        ...board.entries,
        {
          kind: "company",
          id: "getir",
          name: "Getir",
          members: 19,
          verified: 1,
          score: null,
          rank: null,
          faces: [],
          initials: ["G"],
          logo: null
        }
      ]
    })
    renderPage()

    const closest = await screen.findByRole("region", { name: /closest to the ranking/i })
    expect(within(closest).getByRole("link", { name: /getir/i })).toBeInTheDocument()
    expect(within(closest).queryByText("Trendyol")).not.toBeInTheDocument()
    const waiting = screen.getByRole("region", { name: /company leagues/i })
    expect(within(waiting).queryByText("Getir")).not.toBeInTheDocument()
  })

  it("opens the new league row from the ranking's open place", async () => {
    signedIn()
    vi.mocked(getMyLeagues).mockResolvedValue([])
    const user = userEvent.setup()
    renderPage()

    const ranked = await screen.findByRole("region", { name: /this month's ranking/i })
    await user.click(within(ranked).getByRole("button", { name: /place 3 is open/i }))
    expect(await screen.findByLabelText(/league name/i)).toHaveFocus()
  })

  it("asks a visitor to sign in from the ranking's open place", async () => {
    const mutate = vi.fn()
    vi.mocked(useStartGithubLogin).mockReturnValue({
      mutate,
      isPending: false,
      isSuccess: false
    } as unknown as ReturnType<typeof useStartGithubLogin>)
    vi.mocked(useViewer).mockReturnValue({
      data: undefined,
      isPending: false
    } as unknown as ReturnType<typeof useViewer>)
    const user = userEvent.setup()
    renderPage()

    const ranked = await screen.findByRole("region", { name: /this month's ranking/i })
    await user.click(within(ranked).getByRole("button", { name: /place 3 is open/i }))
    expect(mutate).toHaveBeenCalledOnce()
  })

  it("links a friend league only for its members; the code stays out for everyone else", async () => {
    signedIn()
    vi.mocked(getMyLeagues).mockResolvedValue([league])
    renderPage()

    const links = await screen.findAllByRole("link", { name: /kod sevenler/i })
    await vi.waitFor(() => expect(links.length).toBeGreaterThan(0))
    for (const link of screen.getAllByRole("link", { name: /kod sevenler/i })) {
      expect(link).toHaveAttribute("href", `/league/${league.code}`)
    }
    expect(screen.queryByRole("link", { name: /ekip/i })).not.toBeInTheDocument()
    expect(screen.getByText(/invite only/i)).toBeInTheDocument()
  })

  it("shows the person's place and faces in their own league's row, letters in the others", async () => {
    signedIn()
    vi.mocked(getMyLeagues).mockResolvedValue([league])
    renderPage()

    const ranked = await screen.findByRole("region", { name: /this month's ranking/i })
    const own = await within(ranked).findByRole("link", { name: /kod sevenler/i })
    expect(own).toHaveTextContent("#2/8 · 94 pts")
    expect(own.querySelectorAll("img[src*='ada']")).toHaveLength(1)
    expect(own).not.toHaveTextContent("Friend league")
    expect(screen.queryByRole("heading", { name: /your leagues/i })).not.toBeInTheDocument()
  })

  it("names a new league in a row under the person's own and closes it once created", async () => {
    signedIn()
    vi.mocked(getMyLeagues).mockResolvedValue([league])
    vi.mocked(createLeague).mockResolvedValue({ code: "c46lvhr1wc" })
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole("button", { name: /create a league/i }))
    expect(screen.getByLabelText(/league name/i)).toHaveFocus()
    await user.type(screen.getByLabelText(/league name/i), "Yeni Ekip{Enter}")

    await vi.waitFor(() => expect(screen.queryByLabelText(/league name/i)).not.toBeInTheDocument())
    expect(createLeague).toHaveBeenCalledWith({ data: { name: "Yeni Ekip" } })
  })

  it("hides the button once the person is in as many leagues as allowed", async () => {
    signedIn()
    vi.mocked(getMyLeagues).mockResolvedValue(
      ["a", "b", "c", "d", "e"].map((code) => ({
        ...league,
        code,
        boardKey: code,
        name: `Lig ${code}`
      }))
    )
    renderPage()

    expect(await screen.findAllByRole("link", { name: /lig /i })).toHaveLength(5)
    expect(screen.queryByRole("button", { name: /create a league/i })).not.toBeInTheDocument()
  })

  it("asks a visitor to sign in and never asks for their leagues", async () => {
    vi.mocked(useViewer).mockReturnValue({
      data: undefined,
      isPending: false
    } as unknown as ReturnType<typeof useViewer>)
    renderPage()

    expect(await screen.findByRole("button", { name: /github/i })).toBeInTheDocument()
    expect(getMyLeagues).not.toHaveBeenCalled()
  })
})
