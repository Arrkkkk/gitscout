import type { SeasonReport } from "@/types/season.types"
import { COUNTRY_FLAG_URLS } from "@/constants/country-flag.constants"

import type { SeasonStorySlide } from "@/helpers/season/season-story"

import {
  LANGUAGE_COLOR_FALLBACK,
  LANGUAGE_COLORS
} from "@/features/recaps/constants/language-colors.constants"
import { SEASON_SHARE_TIER } from "@/features/recaps/constants/season-share.constants"
import type { SeasonStoryTone } from "@/features/recaps/constants/season-story.constants"

/** GitHub's own contribution green, the colour everyone knows the calendar by. */
const CONTRIBUTION_GREEN = "#39d353"
/** The busiest month's season: winter, spring, summer, autumn. */
const SEASON_COLORS = ["#7dd3fc", "#86efac", "#fb923c", "#d9622b"] as const
const WEEKDAY_COLOR = "#818cf8"
const WEEKEND_COLOR = "#c084fc"
const STREAK_COLOR = "#f97316"
const RECORD_COLOR = "#facc15"
const CAREER_COLOR = "#60a5fa"
const REPOS_COLOR = "#2dd4bf"
/** A colour this dark (relative luminance) disappears into the black frame, so its glow is lifted. */
const DARK_LUMINANCE = 0.04
/** Over a colour this light, type reads best dark. */
const LIGHT_LUMINANCE = 0.3
/** What a too-dark colour is lifted to: a cool graphite that still reads as "dark". */
const LIFTED_DARK = "#6b7280"

/** A screen's colour and whether type set on it, when it fills the screen, reads best dark or light. */
export type StoryScreenColor = {
  color: string
  ink: "dark" | "light"
  /** A picture painted behind the screen, blurred: the flag of the country a place is counted in. */
  backdrop?: string
  /** Replaces the screen's usual tone, as when a backdrop takes the screen. */
  tone?: SeasonStoryTone
}

function luminance(hex: string): number {
  const value = Number.parseInt(hex.slice(1), 16)
  const channel = (shift: number) => {
    const c = ((value >> shift) & 0xff) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0)
}

const lifted = (hex: string) => (luminance(hex) < DARK_LUMINANCE ? LIFTED_DARK : hex)

const seasonOf = (month: number) => Math.floor(((month + 1) % 12) / 3)

/**
 * Each screen's colour, taken from what the screen is about rather than a fixed palette: the calendar's
 * green for the year's count, the busiest month's season, the main language's own colour, the flag of the
 * country the place is counted in, blurred behind it. Screens about the card itself keep the card's rarity colour.
 */
export function storyScreenColor(slide: SeasonStorySlide, report: SeasonReport): StoryScreenColor {
  const tier = SEASON_SHARE_TIER[report.card.rarity]
  const pick = (): Omit<StoryScreenColor, "ink"> => {
    switch (slide.kind) {
      case "volume":
        return { color: CONTRIBUTION_GREEN }
      case "month":
        return { color: SEASON_COLORS[seasonOf(slide.best)] ?? tier }
      case "weekday":
        // The week starts on Monday: 5 and 6 are the weekend.
        return { color: slide.best >= 5 ? WEEKEND_COLOR : WEEKDAY_COLOR }
      case "rhythm":
        return { color: STREAK_COLOR }
      case "career":
        return { color: slide.record ? RECORD_COLOR : CAREER_COLOR }
      case "languages": {
        const [top] = slide.languages
        return { color: lifted((top && LANGUAGE_COLORS[top.name]) ?? LANGUAGE_COLOR_FALLBACK) }
      }
      case "repos":
        return { color: REPOS_COLOR }
      case "place":
        // Any country's own colours, straight from its flag, so no country needs a colour of its own here.
        return slide.country
          ? { color: tier, backdrop: COUNTRY_FLAG_URLS[slide.country], tone: "flag" }
          : { color: tier }
      case "rival":
      case "mentors":
      case "start":
      case "scout":
      case "support":
      case "open":
      case "finale":
        return { color: tier }
    }
  }
  const picked = pick()
  // Over a blurred picture the type stays light, whatever its colours.
  const light = picked.backdrop !== undefined || luminance(picked.color) < LIGHT_LUMINANCE
  return { ...picked, ink: light ? "light" : "dark" }
}
