import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer } from "@/types/player.types"
import type { SeasonReport } from "@/types/season.types"

import { SeasonStory } from "@/features/recaps/components/SeasonStory"
import { SEASON_MUSIC_ENERGY } from "@/features/recaps/constants/season-music.constants"
import type { SeasonStoryScreenId } from "@/features/recaps/constants/season-story.constants"
import { repoStarsQueryOptions } from "@/api/repo-stars.queries"
import en from "@/messages/en.json"
import tr from "@/messages/tr.json"

const screenSaver = {
  capturing: null as number | null,
  failed: false,
  shareReady: false,
  save: vi.fn(),
  share: vi.fn()
}
const trackRecapEventOnce = vi.fn()
vi.mock("@/lib/analytics", () => ({
  trackEvent: vi.fn(),
  trackFeatureOnce: vi.fn(),
  trackRecapEventOnce: (...args: unknown[]) => trackRecapEventOnce(...args)
}))
vi.mock("@/features/recaps/hooks/use-story-screen", () => ({
  useStoryScreen: () => ({ ...screenSaver, stillRef: { current: null } })
}))

const stat = (key: string, value: number) => ({ key, value })

const CARD = {
  login: "octocat",
  name: "The Octocat",
  avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
  position: "Backend",
  ovr: 78,
  rarity: "gold",
  title: { stat: "act", rarity: "gold", variant: 0 },
  positionBreakdown: { languages: [] },
  stats: {
    act: stat("act", 80),
    imp: stat("imp", 60),
    com: stat("com", 55),
    rep: stat("rep", 70),
    con: stat("con", 75),
    exp: stat("exp", 70)
  }
} as unknown as ListPlayer

const REPORT = {
  player: {
    ...CARD,
    career: { stars: 120 },
    // The scout note reads the full stats: the score, the raw score and the figure behind it.
    stats: {
      act: { key: "act", value: 80, raw: 80, summary: { key: "act", contributions: 900 } },
      imp: { key: "imp", value: 60, raw: 60, summary: { key: "imp", stars: 120, forks: 4 } },
      com: { key: "com", value: 55, raw: 55, summary: { key: "com", followers: 40 } },
      rep: { key: "rep", value: 70, raw: 70, summary: { key: "rep", prs: 12, reviews: 3 } },
      con: { key: "con", value: 75, raw: 75, summary: { key: "con", days: 150, streak: 12 } },
      exp: {
        key: "exp",
        value: 70,
        raw: 70,
        summary: { key: "exp", years: 8, contributions: 4000 }
      }
    }
  },
  card: CARD,
  season: {
    year: 2026,
    through: "2026-12-02",
    contributions: 900,
    previous: 600,
    reviews: null,
    activeDays: 150,
    daysCounted: 336,
    weeks: Array.from({ length: 48 }, (_, index) => ({
      start: `2026-${String(Math.floor(index / 4) + 1).padStart(2, "0")}-0${(index % 4) + 1}`,
      count: 10
    })),
    activeWeeks: 48,
    longestStreak: 12,
    longestBreak: 4,
    weekendShare: 0.2,
    peakWeek: null,
    monthly: Array.from({ length: 12 }, () => 0),
    bestMonth: null,
    weekdays: [10, 20, 30, 40, 50, 60, 70]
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

function mockReducedMotion(reduced: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: reduced && query === "(prefers-reduced-motion: reduce)",
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    }))
  )
}

function renderStory(
  onClose = vi.fn(),
  address?: {
    initialScreen?: SeasonStoryScreenId
    onScreenChange?: (id: SeasonStoryScreenId) => void
    waitForStart?: boolean
  }
) {
  // The support screen shows the repo's star count; a set count keeps it off the network.
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  queryClient.setQueryData(repoStarsQueryOptions().queryKey, 55)
  const rendered = render(
    <QueryClientProvider client={queryClient}>
      <SeasonStory
        {...address}
        report={REPORT}
        voice="own"
        occasion={null}
        onClose={onClose}
        shareInput={{
          card: CARD,
          season: REPORT.season,
          standing: REPORT.standing,
          final: false,
          name: CARD.name,
          voice: "own"
        }}
      />
    </QueryClientProvider>
  )
  return { ...rendered, onClose }
}

describe("SeasonStory", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    FakeAudioContext.instances = []
  })

  beforeAll(() => {
    // jsdom has no ResizeObserver; the card's size isn't under test here.
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  })

  it("opens focused and steps through the screens with the arrow keys", async () => {
    const user = userEvent.setup()
    renderStory()

    expect(screen.getByRole("dialog")).toHaveFocus()
    // open, volume, weekday, rhythm, place, scout, finale: no month, career, languages or rival here.
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 1 of 8:/)

    await user.keyboard("{ArrowRight}")
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 2 of 8:/)
    expect(screen.getByText("contributions")).toBeInTheDocument()

    await user.keyboard("{ArrowLeft}{ArrowLeft}")
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 1 of 8:/)
  })

  it("waits on the first screen for the start button, then goes on to the next screen", async () => {
    const user = userEvent.setup()
    renderStory(undefined, { waitForStart: true })

    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 1 of 8:/)
    // Nothing runs while it waits: no timer and no pause button.
    expect(screen.queryByRole("button", { name: "Pause" })).toBeNull()

    await user.click(screen.getByRole("button", { name: "Start" }))
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 2 of 8:/)
    expect(screen.queryByRole("button", { name: "Start" })).toBeNull()
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument()
  })

  it("starts a waiting story from the keyboard too", async () => {
    const user = userEvent.setup()
    renderStory(undefined, { waitForStart: true })
    await user.keyboard(" ")
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 2 of 8:/)
  })

  it("doesn't wait when it opens on a later screen", () => {
    renderStory(undefined, { waitForStart: true, initialScreen: "contributions" })
    expect(screen.queryByRole("button", { name: "Start" })).toBeNull()
  })

  it("turns the page with a sideways swipe but not with a downward one", () => {
    renderStory()
    // The tap and swipe zone is the screen's body under the top bar.
    const zone = screen.getByRole("dialog").querySelector(".touch-pan-y")
    if (!zone) throw new Error("No tap zone")
    const swipe = (from: [number, number], to: [number, number]) => {
      fireEvent.pointerDown(zone, { button: 0, clientX: from[0], clientY: from[1] })
      fireEvent.pointerUp(zone, { button: 0, clientX: to[0], clientY: to[1] })
    }
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 1 of 8:/)

    swipe([300, 400], [100, 410])
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 2 of 8:/)

    swipe([100, 400], [300, 390])
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 1 of 8:/)

    swipe([200, 200], [230, 500])
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 1 of 8:/)
  })

  it("opens on the screen the address names and reports each screen it moves to", async () => {
    const user = userEvent.setup()
    const onScreenChange = vi.fn()
    renderStory(vi.fn(), { initialScreen: "streak", onScreenChange })

    // open, volume, weekday, rhythm, place, scout, finale: the streak is the fourth.
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 4 of 8:/)
    expect(onScreenChange).toHaveBeenLastCalledWith("streak")

    await user.keyboard("{ArrowRight}")
    expect(onScreenChange).toHaveBeenLastCalledWith("rank")
  })

  it("opens on the first screen when the address names one this story doesn't have", () => {
    renderStory(vi.fn(), { initialScreen: "languages" })
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 1 of 8:/)
  })

  it("keeps the side arrows in the page on phones for keyboards and screen readers", () => {
    renderStory()
    // Phones clip them in CSS instead of hiding them, so they stay reachable.
    for (const name of [en.season_story_previous, en.season_story_next]) {
      expect(screen.getByRole("button", { name })).not.toHaveClass("max-sm:hidden")
    }
  })

  it("pauses with Space and closes with Escape", async () => {
    const user = userEvent.setup()
    const { onClose } = renderStory()

    await user.keyboard(" ")
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument()

    await user.keyboard("{Escape}")
    expect(onClose).toHaveBeenCalledOnce()
  })

  it("keeps the keys working after the replay button it focused goes away", async () => {
    const user = userEvent.setup()
    renderStory()

    await user.keyboard(
      "{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}"
    )
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 8 of 8:/)

    await user.click(screen.getByRole("button", { name: "Watch again" }))
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 1 of 8:/)
    expect(screen.getByRole("dialog")).toHaveFocus()

    await user.keyboard("{ArrowRight}")
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 2 of 8:/)
  })

  it("runs each screen's timer for its own length, and not at all under reduced motion", () => {
    const { container, unmount } = renderStory()
    const bar = container.querySelector<HTMLElement>(".season-story-progress")
    expect(bar?.style.animationDuration).toBe("3500ms")
    unmount()

    mockReducedMotion(true)
    const reduced = renderStory()
    expect(reduced.container.querySelector(".season-story-progress")).toBeNull()
    expect(screen.queryByRole("button", { name: "Pause" })).toBeNull()
  })

  it("speaks to the owner and to everyone else in its own words", () => {
    expect(tr.season_story_rival_title_other).not.toBe(tr.season_story_rival_title_own)
    expect(en.season_story_rival_title_other).not.toBe(en.season_story_rival_title_own)
    expect(tr.season_story_career_record_other).not.toBe(tr.season_story_career_record_own)
  })

  it("saves the screen on show, holding the story while it does", async () => {
    const user = userEvent.setup()
    const { unmount } = renderStory()
    await user.click(screen.getByRole("button", { name: "Save this screen" }))
    expect(screenSaver.save).toHaveBeenCalledWith(0, "open")
    unmount()

    screenSaver.capturing = 0
    const saving = renderStory()
    expect(screen.getByRole("button", { name: "Saving this screen…" })).toBeDisabled()
    const bar = saving.container.querySelector<HTMLElement>(".season-story-progress")
    expect(bar?.style.animationPlayState).toBe("paused")
    screenSaver.capturing = null
  })

  it("ends on the four pictures to pick a style and colour from, with their own download", async () => {
    const user = userEvent.setup()
    // jsdom draws nothing, so the row has nothing to scroll.
    Element.prototype.scrollTo = vi.fn()
    renderStory(vi.fn(), { initialScreen: "summary" })

    expect(screen.getByRole("group", { name: "Picture styles" })).toBeInTheDocument()
    // The picture's own download replaces the top bar's on an upright finale.
    expect(screen.queryByRole("button", { name: "Save this screen" })).toBeNull()
    // The bento opens first.
    expect(screen.getByRole("button", { name: "Download: Bento" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Terminal" }))
    expect(screen.getByRole("button", { name: "Terminal" })).toHaveAttribute("aria-current", "true")
    expect(screen.getByRole("button", { name: "Download: Terminal" })).toBeInTheDocument()

    const colours = screen.getByRole("group", { name: "Colour options" })
    const green = within(colours).getByRole("button", { name: "Commit Green" })
    await user.click(green)
    expect(green).toHaveAttribute("aria-pressed", "true")
  })

  it("counts the recap as watched once the last screen is reached", async () => {
    const user = userEvent.setup()
    renderStory()
    expect(trackRecapEventOnce).not.toHaveBeenCalledWith(
      2026,
      expect.objectContaining({ name: "recap_finale_reached" })
    )
    await user.keyboard(
      "{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}"
    )
    expect(trackRecapEventOnce).toHaveBeenCalledWith(2026, {
      name: "recap_finale_reached",
      login: "octocat"
    })
  })

  describe("where people stop", () => {
    const leftCalls = () =>
      vi
        .mocked(trackRecapEventOnce)
        .mock.calls.filter(([, event]) => event.name === "recap_story_left")

    beforeEach(async () => {
      // A story unmounted by the previous test reports its close a tick later.
      await new Promise((resolve) => setTimeout(resolve, 0))
      vi.mocked(trackRecapEventOnce).mockClear()
    })

    it("records the furthest screen reached when the story closes early, even after going back", async () => {
      const user = userEvent.setup()
      const onScreenChange = vi.fn()
      const { unmount } = renderStory(undefined, { onScreenChange })
      await user.keyboard("{ArrowRight}{ArrowRight}")
      const furthest = onScreenChange.mock.lastCall?.[0]
      await user.keyboard("{ArrowLeft}")
      expect(leftCalls()).toHaveLength(0)

      unmount()

      await vi.waitFor(() => {
        expect(leftCalls()).toEqual([
          [2026, { name: "recap_story_left", login: "octocat", screen: furthest }]
        ])
      })
    })

    it("records it when the tab is hidden", async () => {
      const user = userEvent.setup()
      renderStory()
      await user.keyboard("{ArrowRight}")
      const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden")
      document.dispatchEvent(new Event("visibilitychange"))
      visibility.mockRestore()
      expect(leftCalls()).toHaveLength(1)
    })

    it("records nothing once the last screen was reached", async () => {
      const user = userEvent.setup()
      const { unmount } = renderStory()
      await user.keyboard(
        "{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}"
      )
      unmount()
      await new Promise((resolve) => setTimeout(resolve, 0))
      expect(leftCalls()).toHaveLength(0)
    })
  })

  describe("music", () => {
    afterEach(() => {
      localStorage.clear()
    })

    it("offers no music button where the browser has no Web Audio", () => {
      renderStory()
      expect(screen.queryByRole("button", { name: "Turn the music on" })).not.toBeInTheDocument()
    })

    it("plays from the first screen and remembers being turned off", async () => {
      vi.stubGlobal("AudioContext", FakeAudioContext)
      const user = userEvent.setup()
      const { unmount } = renderStory()
      expect(FakeAudioContext.instances).toHaveLength(1)
      expect(FakeAudioContext.instances[0]?.resume).toHaveBeenCalledOnce()

      await user.click(screen.getByRole("button", { name: "Turn the music off" }))
      expect(screen.getByRole("button", { name: "Turn the music on" })).toBeInTheDocument()
      expect(localStorage.getItem("gs-season-music")).toBe("off")
      unmount()

      FakeAudioContext.instances = []
      renderStory()
      expect(FakeAudioContext.instances).toHaveLength(0)
      expect(screen.getByRole("button", { name: "Turn the music on" })).toBeInTheDocument()
    })

    it("starts held-back sound on the first tap", async () => {
      vi.stubGlobal(
        "AudioContext",
        class extends FakeAudioContext {
          override state = "suspended"
        }
      )
      const user = userEvent.setup()
      renderStory()
      const context = FakeAudioContext.instances[0]
      expect(context?.resume).toHaveBeenCalledOnce()

      await user.pointer({ keys: "[MouseLeft]", target: screen.getByRole("dialog") })
      expect(context?.resume).toHaveBeenCalledTimes(2)
    })

    it("stops with the story and plays again when it resumes", async () => {
      vi.stubGlobal("AudioContext", FakeAudioContext)
      const user = userEvent.setup()
      const { unmount } = renderStory()
      const context = FakeAudioContext.instances[0]
      expect(context?.resume).toHaveBeenCalledOnce()

      await user.click(screen.getByRole("button", { name: "Pause" }))
      await user.click(screen.getByRole("button", { name: "Play" }))
      expect(context?.resume).toHaveBeenCalledTimes(2)

      vi.useFakeTimers()
      unmount()
      vi.runAllTimers()
      vi.useRealTimers()
      expect(context?.close).toHaveBeenCalledOnce()
    })
  })
})

it("lifts the music on the big numbers and peaks on the finale", () => {
  const lifted = Object.entries(SEASON_MUSIC_ENERGY).filter(([, level]) => level > 0)
  expect(Object.fromEntries(lifted)).toEqual({ volume: 1, place: 1, finale: 2 })
})

const audioParam = () => ({
  value: 0,
  setValueAtTime: vi.fn(),
  linearRampToValueAtTime: vi.fn(),
  exponentialRampToValueAtTime: vi.fn(),
  cancelScheduledValues: vi.fn()
})

function audioNode() {
  const node = {
    gain: audioParam(),
    frequency: audioParam(),
    detune: audioParam(),
    Q: audioParam(),
    threshold: audioParam(),
    ratio: audioParam(),
    buffer: null,
    type: "",
    loop: false,
    connect: vi.fn(() => node),
    start: vi.fn(),
    stop: vi.fn()
  }
  return node
}

/** Enough of Web Audio for the music hook; nothing is heard in jsdom. */
class FakeAudioContext {
  static instances: FakeAudioContext[] = []
  state = "running"
  currentTime = 0
  sampleRate = 100
  destination = audioNode()
  resume = vi.fn(() => Promise.resolve())
  close = vi.fn(() => Promise.resolve())
  createGain = audioNode
  createOscillator = audioNode
  createBiquadFilter = audioNode
  createBufferSource = audioNode
  createConvolver = audioNode
  createDynamicsCompressor = audioNode
  createBuffer = (_channels: number, length: number) => ({
    getChannelData: () => new Float32Array(length)
  })

  constructor() {
    FakeAudioContext.instances.push(this)
  }
}
