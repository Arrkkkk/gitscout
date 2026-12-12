import { describe, expect, it } from "vitest"

import type { ListPlayer } from "@/types/player.types"
import type { SeasonReport } from "@/types/season.types"

import type { Season } from "@/helpers/season/season"
import {
  calendarBands,
  dailyCell,
  dailyLevels,
  seasonRepos,
  seasonStorySlideMs,
  seasonStorySlides,
  storyFigureSize,
  storyScreenName
} from "@/helpers/season/season-story"
import type { SeasonStorySlide } from "@/helpers/season/season-story"

const stat = (key: string, value: number) => ({ key, value })

const CARD = {
  login: "octocat",
  positionBreakdown: {
    languages: [
      { name: "TypeScript", share: 0.61 },
      { name: "JavaScript", share: 0.32 },
      { name: "HTML", share: 0.03 }
    ]
  },
  name: "The Octocat",
  ovr: 78,
  rarity: "gold",
  country: "TR",
  stats: {
    act: stat("act", 80),
    imp: stat("imp", 60),
    com: stat("com", 55),
    rep: stat("rep", 88),
    con: stat("con", 88),
    exp: stat("exp", 70)
  }
} as unknown as ListPlayer

const weeks = (active: number, total = 48) =>
  Array.from({ length: total }, (_, index) => ({
    start: `2026-${String(Math.floor(index / 4) + 1).padStart(2, "0")}-0${(index % 4) + 1}`,
    count: index < active ? 20 : 0
  }))

const SEASON: Season = {
  year: 2026,
  through: "2026-12-02",
  contributions: 2051,
  previous: 851,
  reviews: null,
  activeDays: 220,
  daysCounted: 336,
  weeks: weeks(44),
  activeWeeks: 44,
  longestStreak: 25,
  streakSpan: { start: "2026-10-01", end: "2026-10-25" },
  peakDay: { date: "2026-11-12", count: 40 },
  daily: [],
  longestBreak: 6,
  weekendShare: 0.2,
  peakWeek: { start: "2026-11-01", count: 180 },
  monthly: [10, 20, 0, 40, 50, 60, 70, 80, 90, 100, 520, 30],
  bestMonth: 10,
  weekdays: [300, 280, 310, 412, 290, 250, 209]
}

const report = (overrides: Partial<SeasonReport> = {}): SeasonReport =>
  ({
    player: CARD,
    card: CARD,
    season: SEASON,
    final: false,
    generatedAt: "2026-12-02T00:00:00Z",
    career: [
      { year: 2019, total: 300 },
      { year: 2025, total: 851 },
      { year: 2026, total: 2051 }
    ],
    standing: { pool: { scope: "all" }, size: 100, aheadShare: 0.9 },
    fieldRank: { position: "Frontend", rank: 7, total: 210, country: "TR" },
    rival: { ...CARD, login: "rival", name: "Rival" },
    rivalLocal: true,
    mentors: { gaps: [], list: [] },
    languageRank: { language: "TypeScript", rank: 12, total: 480, country: null },
    repos: ["gitscout", "virastack/start"],
    languages: [
      { name: "TypeScript", share: 0.61 },
      { name: "JavaScript", share: 0.32 },
      { name: "HTML", share: 0.03 }
    ],
    ...overrides
  }) as SeasonReport

describe("seasonStorySlides", () => {
  it("tells the year, how it was worked, with what and where the player stands, then the card", () => {
    expect(seasonStorySlides(report()).map((slide) => slide.kind)).toEqual([
      "open",
      "volume",
      "career",
      "month",
      "weekday",
      "rhythm",
      "languages",
      "repos",
      "place",
      "rival",
      "scout",
      "support",
      "finale"
    ])
  })

  it("adds up the whole career and carries the rival's match", () => {
    const slides = seasonStorySlides(report({ rivalMatch: 0.83 }))
    expect(slides.find((slide) => slide.kind === "career")).toMatchObject({ total: 3202, nth: 8 })
    expect(slides.find((slide) => slide.kind === "rival")).toMatchObject({ match: 0.83 })
  })

  it("lists the repos worked on most after the languages, and leaves the screen out without any", () => {
    expect(seasonStorySlides(report()).find((slide) => slide.kind === "repos")).toEqual({
      kind: "repos",
      repos: ["gitscout", "virastack/start"]
    })
    expect(seasonStorySlides(report({ repos: [] })).some((slide) => slide.kind === "repos")).toBe(
      false
    )
  })

  it("picks the busiest month and weekday, and every language of the code", () => {
    const slides = seasonStorySlides(report())
    expect(slides.find((slide) => slide.kind === "month")).toMatchObject({ best: 10 })
    expect(slides.find((slide) => slide.kind === "weekday")).toMatchObject({ best: 3, weekend: 20 })
    expect(slides.find((slide) => slide.kind === "languages")).toEqual({
      kind: "languages",
      languages: [
        { name: "TypeScript", share: 0.61 },
        { name: "JavaScript", share: 0.32 },
        { name: "HTML", share: 0.03 }
      ]
    })
  })

  it("shows a bronze or silver card with no public repos where to start, after the scout note", () => {
    const noRepos = {
      ...CARD,
      rarity: "silver",
      positionBreakdown: { roles: [], languages: [], repoCount: 0, pythonAsData: false },
      stats: {
        ...CARD.stats,
        exp: { key: "exp", value: 40, summary: { key: "exp", years: 1, contributions: 50 } }
      }
    } as unknown as SeasonReport["player"]
    const kinds = (player: SeasonReport["player"], card: SeasonReport["card"]) =>
      seasonStorySlides(report({ player, card })).map((slide) => slide.kind)
    const silverCard = { ...CARD, rarity: "silver" } as SeasonReport["card"]
    const silver = kinds(noRepos, silverCard)
    expect(silver.indexOf("start")).toBe(silver.indexOf("scout") + 1)
    expect(
      seasonStorySlides(report({ player: noRepos, card: silverCard })).find(
        (slide) => slide.kind === "start"
      )
    ).toEqual({ kind: "start", years: 1 })
    // A gold card, or one with public repos, gets no such screen.
    expect(kinds(noRepos, CARD)).not.toContain("start")
    expect(kinds(CARD as unknown as SeasonReport["player"], silverCard)).not.toContain("start")
  })

  it("adds the language place as a second line whenever there is one", () => {
    const language = (languageRank: SeasonReport["languageRank"]) => {
      const place = seasonStorySlides(report({ languageRank })).find(
        (slide) => slide.kind === "place"
      )
      return place?.kind === "place" ? place.language : undefined
    }
    expect(language({ language: "TypeScript", rank: 9, total: 120, country: "TR" })).toEqual({
      name: "TypeScript",
      rank: 9,
      total: 120,
      country: "TR"
    })
    expect(language({ language: "TypeScript", rank: 400, total: 1000, country: null })).toEqual({
      name: "TypeScript",
      rank: 400,
      total: 1000,
      country: null
    })
    expect(language(null)).toBeNull()
  })

  it("calls a record year a record and counts the years from the first active one", () => {
    const career = seasonStorySlides(report()).find((slide) => slide.kind === "career")
    expect(career).toMatchObject({ record: true, growth: 141, nth: 8 })
  })

  it("hides a fall while the season is still running, and shows it once it closes", () => {
    const lower = report({
      season: { ...SEASON, contributions: 700 },
      career: [
        { year: 2019, total: 300 },
        { year: 2025, total: 851 },
        { year: 2026, total: 700 }
      ]
    })
    expect(seasonStorySlides(lower).find((slide) => slide.kind === "career")).toMatchObject({
      growth: null,
      record: false
    })
    const closed = { ...lower, final: true }
    expect(seasonStorySlides(closed).find((slide) => slide.kind === "career")).toMatchObject({
      growth: -18
    })
  })

  it("shows the place in the player's field, however low", () => {
    const place = seasonStorySlides(report()).find((slide) => slide.kind === "place")
    expect(place).toMatchObject({ position: "Frontend", rank: 7, total: 210, country: "TR" })
    const low = report({
      fieldRank: { position: "Frontend", rank: 800, total: 1000, country: null }
    })
    expect(seasonStorySlides(low).find((slide) => slide.kind === "place")).toMatchObject({
      rank: 800
    })
  })

  it("shows a quiet year's screens too, leaving out only what has no data", () => {
    const quiet = report({
      season: {
        ...SEASON,
        contributions: 12,
        activeDays: 6,
        longestStreak: 2,
        activeWeeks: 4,
        weeks: weeks(4),
        peakWeek: { start: "2026-01-01", count: 5 }
      },
      career: [{ year: 2026, total: 12 }],
      fieldRank: { position: "Frontend", rank: 900, total: 1000, country: null },
      rival: null,
      languageRank: null,
      repos: [],
      languages: []
    })
    expect(seasonStorySlides(quiet).map((slide) => slide.kind)).toEqual([
      "open",
      "volume",
      "month",
      "weekday",
      "rhythm",
      "place",
      "scout",
      "support",
      "finale"
    ])
  })

  it("leaves the year's screens out of a year without contributions", () => {
    const empty = report({
      season: {
        ...SEASON,
        contributions: 0,
        activeDays: 0,
        longestStreak: 0,
        bestMonth: null,
        weekdays: [0, 0, 0, 0, 0, 0, 0]
      },
      career: [{ year: 2026, total: 0 }],
      rival: null,
      languageRank: null,
      repos: [],
      languages: []
    })
    expect(seasonStorySlides(empty).map((slide) => slide.kind)).toEqual([
      "open",
      "place",
      "scout",
      "support",
      "finale"
    ])
  })
})

describe("seasonStorySlideMs", () => {
  // Only the fields the timing reads; the rest of each screen doesn't change how long it stays.
  const slide = (fields: object) => fields as SeasonStorySlide

  it("gives a single number the base time and charts a little more", () => {
    expect(seasonStorySlideMs(slide({ kind: "month" }))).toBe(3500)
    expect(seasonStorySlideMs(slide({ kind: "weekday" }))).toBe(4750)
    expect(seasonStorySlideMs(slide({ kind: "rival" }))).toBe(4250)
  })

  it("adds time for every further item and extra line to read", () => {
    expect(seasonStorySlideMs(slide({ kind: "languages", languages: [1] }))).toBe(3750)
    expect(seasonStorySlideMs(slide({ kind: "languages", languages: [1, 2, 3, 4, 5] }))).toBe(5150)
    expect(seasonStorySlideMs(slide({ kind: "volume", growth: null }))).toBe(3750)
    expect(seasonStorySlideMs(slide({ kind: "volume", growth: 12 }))).toBe(4250)
    expect(seasonStorySlideMs(slide({ kind: "place", language: null, world: null }))).toBe(4250)
    expect(seasonStorySlideMs(slide({ kind: "place", language: {}, world: {} }))).toBe(5250)
    expect(seasonStorySlideMs(slide({ kind: "scout", strengths: [1, 2], growth: [3] }))).toBe(4550)
  })

  it("never keeps a screen longer than six seconds", () => {
    const mentors = slide({ kind: "mentors", gaps: [1], mentors: Array.from({ length: 8 }) })
    expect(seasonStorySlideMs(mentors)).toBe(6000)
  })
})

describe("storyFigureSize", () => {
  // A figure fits when its characters, at most this many ems each, stay inside the frame's width.
  const fits = (text: string) => text.length * 0.68 * storyFigureSize(text) <= 100

  it("keeps short numbers large and shrinks long ones to fit", () => {
    expect(storyFigureSize("24")).toBe(48)
    expect(storyFigureSize("#111")).toBeLessThan(storyFigureSize("24"))
    for (const text of ["24", "1,855", "#1,234", "12,345,678", "#1,234,567"]) {
      expect(fits(text)).toBe(true)
    }
  })
})

describe("seasonRepos", () => {
  it("keeps the most committed repos, the player's own by short name and others with the owner", () => {
    expect(
      seasonRepos(
        [
          { repo: "virastack/start", commits: 40 },
          { repo: "OmerGulcicek/site", commits: 90 },
          { repo: "other/tool", commits: 5 },
          { repo: "omergulcicek/old", commits: 0 },
          { repo: "virastack/virastack.com", commits: 60 }
        ],
        "omergulcicek"
      )
    ).toEqual(["site", "virastack/virastack.com", "virastack/start", "other/tool"])
  })

  it("keeps five at most", () => {
    const many = Array.from({ length: 8 }, (_, index) => ({
      repo: `omergulcicek/repo${index}`,
      commits: 100 - index
    }))
    expect(seasonRepos(many, "omergulcicek")).toHaveLength(5)
  })
})

describe("summary", () => {
  it("lists what the story showed plus the repos, in pairs under the year's count", () => {
    const finale = seasonStorySlides(report()).at(-1)
    expect(finale?.kind === "finale" ? finale.facts.map((fact) => fact.kind) : []).toEqual([
      "contributions",
      "month",
      "weekday",
      "streak",
      "place",
      "languages",
      "repos"
    ])
    expect(storyScreenName("finale")).toBe("summary")
    // The report may carry five repos; the summary line holds three.
    const many = seasonStorySlides({ ...report(), repos: ["a", "b", "c", "d", "e"] }).at(-1)
    const repos =
      many?.kind === "finale" ? many.facts.find((fact) => fact.kind === "repos") : undefined
    expect(repos?.kind === "repos" ? repos.names : []).toEqual(["a", "b", "c"])
    expect(storyScreenName("place")).toBe("place")
  })
})

describe("seasonStorySlides screens", () => {
  it("names the busiest day even when the week is nearly flat", () => {
    const flat = report({ season: { ...SEASON, weekdays: [100, 100, 100, 105, 100, 100, 100] } })
    expect(seasonStorySlides(flat).find((slide) => slide.kind === "weekday")).toMatchObject({
      best: 3
    })
  })

  it("shows the five biggest languages, and the summary lists the same ones", () => {
    const languages = [
      { name: "Crystal", share: 0.41 },
      { name: "Ruby", share: 0.26 },
      { name: "HTML", share: 0.12 },
      { name: "Shell", share: 0.05 },
      { name: "JavaScript", share: 0.04 },
      { name: "Python", share: 0.01 }
    ]
    const slides = seasonStorySlides(report({ languages }))
    const screen = slides.find((slide) => slide.kind === "languages")
    const names = ["Crystal", "Ruby", "HTML", "Shell", "JavaScript"]
    expect(
      screen?.kind === "languages" ? screen.languages.map((language) => language.name) : []
    ).toEqual(names)
    const finale = slides.at(-1)
    expect(
      finale?.kind === "finale" ? finale.facts.find((fact) => fact.kind === "languages") : undefined
    ).toEqual({ kind: "languages", names })
  })

  it("folds style sheet languages into one CSS line before taking the top five", () => {
    const languages = [
      { name: "Go", share: 0.6 },
      { name: "PHP", share: 0.05 },
      { name: "CSS", share: 0.03 },
      { name: "SCSS", share: 0.03 },
      { name: "Less", share: 0.01 }
    ]
    const screen = seasonStorySlides(report({ languages })).find(
      (slide) => slide.kind === "languages"
    )
    const shown = screen?.kind === "languages" ? screen.languages : []
    expect(shown.map((language) => language.name)).toEqual(["Go", "CSS", "PHP"])
    expect(shown[1]?.share).toBeCloseTo(0.07)
  })
})

describe("dailyLevels", () => {
  it("keeps quiet days blank and shades active days by their place among the active ones", () => {
    expect(dailyLevels([0, 1, 2, 3, 4, 0, 300])).toEqual([0, 1, 1, 2, 3, 0, 4])
  })

  it("leaves a year without contributions blank", () => {
    expect(dailyLevels([0, 0, 0])).toEqual([0, 0, 0])
  })
})

describe("dailyCell", () => {
  it("puts days in Monday-first rows, one column a week", () => {
    // 1 January 2026 is a Thursday.
    expect(dailyCell(0, 2026)).toEqual({ column: 0, row: 3 })
    expect(dailyCell(4, 2026)).toEqual({ column: 1, row: 0 })
    expect(dailyCell(364, 2026)).toEqual({ column: 52, row: 3 })
  })
})

describe("calendarBands", () => {
  it("splits the year into three bands of four months that cover every day once", () => {
    const bands = calendarBands(2026)
    expect(bands.map((band) => [band.firstDay, band.endDay])).toEqual([
      [0, 120],
      [120, 243],
      [243, 365]
    ])
    // January 2026 starts on a Thursday, so May 1 (a Friday) shares its week with April's last days.
    expect(bands[0]).toMatchObject({ firstColumn: 0, columns: 18 })
    expect(bands[1]).toMatchObject({ firstColumn: 17, columns: 19 })
    expect(bands[1]?.months.map((month) => month.month)).toEqual([4, 5, 6, 7])
    expect(bands[0]?.months[0]).toEqual({ month: 0, column: 0 })
  })
})
