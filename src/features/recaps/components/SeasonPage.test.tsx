import type * as TanStackRouter from "@tanstack/react-router"
import { act, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer } from "@/types/player.types"
import type { SeasonReport } from "@/types/season.types"

import { hasWatchedRecap } from "@/helpers/recap-watched"

import { SeasonPage } from "@/features/recaps/components/SeasonPage"
import { renderWithProviders } from "@/test/render"

const CARD = {
  login: "octocat",
  name: "The Octocat",
  avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
  position: "Backend",
  ovr: 78,
  rarity: "gold",
  title: { stat: "act", rarity: "gold", variant: 0 },
  positionBreakdown: { languages: [] },
  career: { followers: 10, stars: 1200, contributions: 900 },
  // The story's scout note reads the full stats.
  stats: {
    act: { key: "act", value: 80, raw: 80, summary: { key: "act", contributions: 900 } },
    imp: { key: "imp", value: 60, raw: 60, summary: { key: "imp", stars: 1200, forks: 4 } },
    com: { key: "com", value: 55, raw: 55, summary: { key: "com", followers: 10 } },
    rep: { key: "rep", value: 70, raw: 70, summary: { key: "rep", prs: 12, reviews: 3 } },
    con: { key: "con", value: 75, raw: 75, summary: { key: "con", days: 150, streak: 12 } },
    exp: { key: "exp", value: 70, raw: 70, summary: { key: "exp", years: 8, contributions: 4000 } }
  }
} as unknown as ListPlayer

const REPORT = {
  player: CARD,
  card: CARD,
  season: {
    year: 2026,
    through: "2026-12-02",
    contributions: 900,
    previous: 600,
    reviews: null,
    activeDays: 150,
    daysCounted: 336,
    weeks: [{ start: "2026-01-01", count: 10 }],
    activeWeeks: 1,
    longestStreak: 12,
    longestBreak: 0,
    weekendShare: null,
    peakWeek: null,
    monthly: Array.from({ length: 12 }, () => 0),
    bestMonth: null,
    weekdays: [10, 20, 30, 40, 50, 60, 70],
    daily: Array.from({ length: 336 }, (_, day) => (day % 9 === 0 ? 0 : 3))
  },
  final: false,
  generatedAt: "2026-12-02T00:00:00Z",
  career: [{ year: 2026, total: 900 }],
  standing: { pool: { scope: "all" }, size: 0, aheadShare: 0 },
  fieldRank: { position: "Backend", rank: 900, total: 1000, country: null },
  rival: null,
  rivalLocal: false,
  mentors: { gaps: [], list: [] },
  languageRank: null,
  repos: [],
  languages: []
} as unknown as SeasonReport

vi.mock("@/features/recaps/hooks/use-season", () => ({
  // A past season keeps the report but carries its own year.
  useSeason: (_username: string, year?: number) => ({
    data: year ? { ...REPORT, season: { ...REPORT.season, year } } : REPORT
  })
}))
const trackRecapEventOnce = vi.fn()
vi.mock("@/lib/analytics", () => ({
  trackFeatureOnce: vi.fn(),
  trackRecapEventOnce: (...args: unknown[]) => trackRecapEventOnce(...args)
}))
vi.mock("@/hooks/use-viewer", () => ({ useViewer: () => ({ data: undefined }) }))
vi.mock("@/features/recaps/components/SeasonSnow", () => ({ SeasonSnow: () => null }))
vi.mock("@/components/shared/HeroDotField", () => ({ HeroDotField: () => null }))
// The recap pictures draw the whole player card; the cover only needs their frames here.
vi.mock("@/features/recaps/components/RecapCoverStill", () => ({
  RecapCoverStill: ({ label }: { label: string }) => <div role="img" aria-label={label} />
}))
// Records what the page hands the story, so a test can check how it starts.
const storyProps = vi.fn()
vi.mock("@/features/recaps/components/SeasonStory", () => ({
  SeasonStory: (props: {
    onClose: () => void
    onScreenChange?: (screen: "month") => void
    startMuted?: boolean
  }) => {
    storyProps(props)
    return (
      <div role="dialog" aria-label="story">
        <button type="button" onClick={props.onClose}>
          close story
        </button>
        <button type="button" onClick={() => props.onScreenChange?.("month")}>
          next screen
        </button>
      </div>
    )
  }
}))
// Whether the person moved around the site before landing here, rather than opening a shared link.
let canGoBack = false
vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof TanStackRouter>()),
  useCanGoBack: () => canGoBack
}))

function renderPage(year?: number, screenId?: "languages") {
  return renderWithProviders(<SeasonPage username="octocat" year={year} screen={screenId} />, {
    route: { path: "/{-$lang}/u/$username_/recap" },
    initialPath: "/u/octocat/recap"
  })
}

/** Renders the page as a link on the site opens it: the link leaves its name in the history state. */
async function renderFromSite(state: TanStackRouter.HistoryState = { recapFrom: "profile" }) {
  const rendered = renderPage()
  await screen.findByRole("heading", { level: 1 })
  act(() => rendered.history.replace("/u/octocat/recap", state))
  await screen.findByRole("dialog", { name: "story" })
  return rendered
}

describe("SeasonPage", () => {
  beforeAll(() => {
    // jsdom has no ResizeObserver; the upright summary's scale isn't under test here.
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  })

  beforeEach(() => {
    window.scrollTo = () => {}
    localStorage.clear()
    vi.restoreAllMocks()
    trackRecapEventOnce.mockClear()
    storyProps.mockClear()
    canGoBack = false
  })

  it("opens a bare address on the cover, with its numbers and no story", async () => {
    renderPage()
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent(
      "The Octocat · 2026 recap"
    )
    // The stat cards; the pictures further down repeat the same numbers.
    const stats = within(screen.getByRole("list", { name: "The year in short" }))
    expect(stats.getByText("Contributions")).toBeInTheDocument()
    expect(stats.getByText("900")).toBeInTheDocument()
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(trackRecapEventOnce).not.toHaveBeenCalled()
  })

  it("offers the formats as tabs, with the link preview's picture under them", async () => {
    const user = userEvent.setup()
    renderPage()
    // Four pictures, each with its own download and colour choices.
    expect(await screen.findAllByRole("button", { name: /^Download: / })).toHaveLength(4)
    expect(screen.getAllByRole("group", { name: "Colour options" })).toHaveLength(4)
    expect(screen.getByText("TikTok")).toBeInTheDocument()
    // The landscape summary is drawn on the page; only its download asks the server for the PNG.
    expect(screen.getByRole("img", { name: "The Octocat's 2026 recap image" })).not.toHaveAttribute(
      "src"
    )
    // A button, so phones can hand the server's PNG to the share sheet and save it to Photos.
    expect(screen.getByRole("button", { name: "Download" })).toBeInTheDocument()

    // Every place to share the picture is its own button beside it, not a menu.
    for (const name of ["Share on X", "Share on LinkedIn", "Share on WhatsApp", "Copy link"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument()
    }

    await user.click(screen.getByRole("tab", { name: /Portrait/ }))
    // The portrait format names LinkedIn among its places, beside the share button's own label.
    expect(await screen.findAllByText("LinkedIn")).toHaveLength(2)
    expect(screen.getAllByRole("button", { name: /^Download: / })).toHaveLength(4)
    // The link preview's picture stays whatever format is open.
    expect(screen.getByRole("button", { name: "Download" })).toBeInTheDocument()
    // Under the share buttons, a button opens the profile card's README badge dialog.
    expect(screen.getByRole("heading", { name: "Add it to your README" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Add it to your README" }))
    expect(await screen.findByRole("dialog", { name: "README badge" })).toBeInTheDocument()
  })

  it("plays the story with sound from the cover's button and records where it came from", async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole("button", { name: "Watch the recap" }))
    expect(await screen.findByRole("dialog", { name: "story" })).toBeInTheDocument()
    expect(storyProps).toHaveBeenLastCalledWith(expect.objectContaining({ startMuted: false }))
    expect(trackRecapEventOnce).toHaveBeenCalledWith(2026, {
      name: "recap_story_opened",
      login: "octocat",
      from: "cover"
    })
  })

  it("keeps playing as the story moves on and writes the screen into the address", async () => {
    const user = userEvent.setup()
    const { history } = renderPage()
    await user.click(await screen.findByRole("button", { name: "Watch the recap" }))
    await user.click(await screen.findByRole("button", { name: "next screen" }))
    await waitFor(() => expect(history.location.search).toContain("s=month"))
    expect(screen.getByRole("dialog", { name: "story" })).toBeInTheDocument()
  })

  it("plays the story at once when a link on the site opened it", async () => {
    canGoBack = true
    await renderFromSite()
    expect(storyProps).toHaveBeenLastCalledWith(expect.objectContaining({ startMuted: false }))
    expect(trackRecapEventOnce).toHaveBeenCalledWith(2026, {
      name: "recap_story_opened",
      login: "octocat",
      from: "profile"
    })
  })

  it("holds the story opened from the menu on its first screen", async () => {
    canGoBack = true
    await renderFromSite({ recapFrom: "header" })
    expect(storyProps).toHaveBeenLastCalledWith(expect.objectContaining({ waitForStart: true }))
  })

  it("doesn't hold a story opened from anywhere but the menu", async () => {
    canGoBack = true
    await renderFromSite()
    expect(storyProps).toHaveBeenLastCalledWith(expect.objectContaining({ waitForStart: false }))
  })

  it("remembers the story as watched once it opens, for the menu to open this page next time", async () => {
    renderPage()
    await screen.findByRole("heading", { level: 1 })
    // The cover alone doesn't count.
    expect(hasWatchedRecap("octocat", 2026)).toBe(false)
    canGoBack = true
    await renderFromSite({ recapFrom: "header" })
    expect(hasWatchedRecap("octocat", 2026)).toBe(true)
  })

  it("opens an address at a screen on the cover too, and watching starts at that screen", async () => {
    const user = userEvent.setup()
    renderPage(undefined, "languages")
    await user.click(await screen.findByRole("button", { name: "Watch the recap" }))
    await screen.findByRole("dialog", { name: "story" })
    expect(storyProps).toHaveBeenLastCalledWith(
      expect.objectContaining({ initialScreen: "languages", startMuted: false })
    )
  })

  it("closes the current season's story onto its cover, in place", async () => {
    canGoBack = true
    const user = userEvent.setup()
    const { history } = await renderFromSite()
    const back = vi.spyOn(history, "back")
    await user.click(screen.getByRole("button", { name: "close story" }))
    expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument()
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(history.location.pathname).toBe("/u/octocat/recap")
    expect(back).not.toHaveBeenCalled()
  })

  it("opens a past season straight into its story", async () => {
    renderPage(2025)
    expect(await screen.findByRole("dialog", { name: "story" })).toBeInTheDocument()
  })

  it("goes back where the person came from when a past season's story closes", async () => {
    canGoBack = true
    const user = userEvent.setup()
    const { history } = renderPage(2025)
    const back = vi.spyOn(history, "back").mockImplementation(() => {})
    await user.click(await screen.findByRole("button", { name: "close story" }))
    expect(back).toHaveBeenCalledOnce()
  })

  it("goes on to the person's profile when a past season's shared story closes", async () => {
    const user = userEvent.setup()
    const { history } = renderPage(2025)
    await user.click(await screen.findByRole("button", { name: "close story" }))
    await waitFor(() => expect(history.location.pathname).toBe("/u/octocat"))
  })
})
