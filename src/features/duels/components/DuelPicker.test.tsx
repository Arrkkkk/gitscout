import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider
} from "@tanstack/react-router"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { toast } from "sonner"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer, PlayerDetail, ScoredPlayer } from "@/types/player.types"

import { useViewer } from "@/hooks/use-viewer"

import { DuelPicker } from "@/features/duels/components/DuelPicker"
import { duelSearchSchema } from "@/features/duels/schemas/duel-search.schema"
import { addPlayerStream } from "@/api/add-player.functions"
import { getDuelPresets, getPlayersByLogin, searchPlayers } from "@/api/player-list.functions"
import { getPlayer } from "@/api/players.functions"
import { playersByLoginQueryOptions } from "@/api/players.queries"

vi.mock("@/lib/analytics", () => ({
  trackEvent: vi.fn(),
  trackFeatureOnce: vi.fn()
}))

vi.mock("@/hooks/use-viewer", () => ({
  useViewer: vi.fn()
}))

vi.mock("@/api/add-player.functions", () => ({
  addPlayer: vi.fn(),
  addPlayerStream: vi.fn()
}))
vi.mock("@/api/player-list.functions", () => ({
  getDuelPresets: vi.fn(),
  getPlayersByLogin: vi.fn(),
  getRandomPlayer: vi.fn(),
  searchPlayers: vi.fn()
}))
vi.mock("@/api/players.functions", () => ({
  getPlayer: vi.fn()
}))
vi.mock("@/api/home-top.functions", () => ({}))

const stat = (key: string, value: number) => ({ key, value })

function makePlayer(login: string, name: string): ListPlayer {
  return {
    login,
    name,
    avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4",
    club: null,
    position: "Backend",
    ovr: 82,
    ovrExact: 82,
    rarity: "gold",
    title: { stat: "act", rarity: "gold", variant: 0 },
    stats: {
      act: stat("act", 80),
      imp: stat("imp", 81),
      com: stat("com", 82),
      rep: stat("rep", 83),
      con: stat("con", 84),
      exp: stat("exp", 85)
    },
    year: { commits: 200, prs: 20, reviews: 10, issues: 5, activeDays: 100, longestStreak: 14 },
    career: { followers: 100, stars: 500, contributions: 1000 },
    badges: [],
    fetchedAt: "2026-11-29T00:00:00Z"
  } as unknown as ListPlayer
}

function mockMatchMedia(reduced: boolean) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: reduced && query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn()
    }))
  })
}

async function renderDuelPicker(url: string, preloadedPlayers: ListPlayer[] = []) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  })
  if (preloadedPlayers.length > 0) {
    queryClient.setQueryData(
      playersByLoginQueryOptions(preloadedPlayers.map((player) => player.login)).queryKey,
      preloadedPlayers
    )
  }

  const rootRoute = createRootRoute()
  const vsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/{-$lang}/vs/",
    validateSearch: duelSearchSchema,
    component: DuelPicker
  })
  const duelRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/{-$lang}/vs/$left/$right",
    component: () => <div>Duel opened</div>
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([vsRoute, duelRoute]),
    history: createMemoryHistory({ initialEntries: [url] })
  })
  await router.load()

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )

  return { router }
}

describe("DuelPicker", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockMatchMedia(true)
    vi.mocked(useViewer).mockReturnValue({ data: null } as unknown as ReturnType<typeof useViewer>)
    vi.mocked(getDuelPresets).mockResolvedValue({ seed: 0, tr: [], world: [] })
    vi.mocked(getPlayersByLogin).mockResolvedValue([])
    vi.mocked(searchPlayers).mockResolvedValue([])
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("suggests close rivals on a challenge link too", async () => {
    const user = userEvent.setup()
    const octocat = makePlayer("octocat", "The Octocat")
    const ada = makePlayer("ada", "Ada Lovelace")
    vi.mocked(getPlayer).mockResolvedValue({
      ...octocat,
      similar: [{ player: ada, shared: [], match: null }],
      similarTr: [],
      similarCreators: []
    } as unknown as PlayerDetail)

    const { router } = await renderDuelPicker("/vs?left=octocat&challenge=1", [octocat])

    expect(screen.getByRole("combobox", { name: "Developer 1" })).toBeInTheDocument()
    expect(screen.getByRole("combobox", { name: "Developer 2" })).toBeInTheDocument()

    await user.click(await screen.findByRole("button", { name: "Pick Ada Lovelace as the rival" }))
    await waitFor(() => expect(router.state.location.pathname).toBe("/vs/octocat/ada"), {
      timeout: 5000
    })
  })

  it("prevents picking the same player across both sides regardless of login casing", async () => {
    const user = userEvent.setup()
    const toastError = vi.spyOn(toast, "error").mockImplementation(() => "")
    const octocatLower = makePlayer("octocat", "The Octocat")
    const octocatMixed = makePlayer("Octocat", "The Octocat")

    vi.mocked(useViewer).mockReturnValue({
      data: { login: "Octocat" }
    } as unknown as ReturnType<typeof useViewer>)
    vi.mocked(getPlayersByLogin).mockResolvedValue([octocatMixed])
    vi.mocked(getPlayer).mockResolvedValue({
      ...octocatLower,
      similar: [{ player: octocatMixed, shared: [], match: null }],
      similarTr: [],
      similarCreators: []
    } as unknown as PlayerDetail)

    await renderDuelPicker("/vs?left=octocat", [octocatLower])

    // Already picked on the left (only differing by case), so "Use my card" stays hidden.
    await waitFor(() => expect(getPlayersByLogin).toHaveBeenCalled())
    expect(screen.queryByRole("button", { name: "Use my card" })).not.toBeInTheDocument()

    // Picking a rival whose login differs only by case shows an error instead of starting a duel.
    await user.click(await screen.findByRole("button", { name: "Pick The Octocat as the rival" }))
    expect(toastError).toHaveBeenCalledWith("This developer is already on the other side.")
  })

  it("navigates to the duel page once two distinct players are chosen", async () => {
    const user = userEvent.setup()
    const octocat = makePlayer("octocat", "The Octocat")
    const ada = makePlayer("ada", "Ada Lovelace")

    vi.mocked(useViewer).mockReturnValue({
      data: { login: "ada" }
    } as unknown as ReturnType<typeof useViewer>)
    vi.mocked(getPlayersByLogin).mockResolvedValue([ada])
    vi.mocked(getPlayer).mockResolvedValue({
      ...octocat,
      similar: [],
      similarTr: [],
      similarCreators: []
    } as unknown as PlayerDetail)

    const { router } = await renderDuelPicker("/vs?left=octocat", [octocat])

    const [useMyCard] = await screen.findAllByRole("button", { name: "Use my card" })
    if (!useMyCard) throw new Error("Expected 'Use my card' button")
    await user.click(useMyCard)

    await waitFor(
      () => {
        expect(router.state.location.pathname).toBe("/vs/octocat/ada")
      },
      { timeout: 5000 }
    )
  })

  it("closes the left combobox popup when creating an unlisted developer on /vs so Developer 2 stays reachable", async () => {
    const user = userEvent.setup()
    const grace = makePlayer("gracehopper", "Grace Hopper") as unknown as ScoredPlayer
    vi.mocked(addPlayerStream).mockImplementation(async function* () {
      yield { type: "done", player: grace }
    } as unknown as typeof addPlayerStream)

    await renderDuelPicker("/vs")

    const leftInput = screen.getByRole("combobox", { name: "Developer 1" })
    await user.click(leftInput)
    await user.type(leftInput, "gracehopper")

    await waitFor(() =>
      expect(searchPlayers).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ q: "gracehopper" })
        })
      )
    )

    const createButton = await screen.findByRole("button", {
      name: "Create a card for @gracehopper and duel"
    })
    await user.click(createButton)

    expect(addPlayerStream).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(leftInput).toHaveValue("Grace Hopper"))
    expect(leftInput).toHaveAttribute("aria-expanded", "false")

    // Without closing on create, the open listbox keeps the rest of the /vs picker inert/hidden.
    const rightInput = screen.getByRole("combobox", { name: "Developer 2" })
    expect(rightInput).toBeInTheDocument()
  })
})
