import type { RecapStoryScreen } from "@/schemas/analytics.schema"

import type { SeasonStoryKind } from "@/helpers/season/season-story"

export type SeasonStoryTone =
  "top" | "bottom" | "center" | "fill" | "duel" | "flag" | "full" | "plain"

/**
 * Where the screen's colour sits on each screen, so consecutive screens don't look alike; "fill" paints the
 * whole screen in it, for the two big numbers; "duel" lights each side in its card's colour; "flag" lays a
 * blurred flag behind the screen; "plain" is the dark frame with the home hero's dots, for the opening screen.
 */
export const SEASON_STORY_TONE: Record<SeasonStoryKind, SeasonStoryTone> = {
  open: "plain",
  volume: "fill",
  month: "bottom",
  weekday: "center",
  rhythm: "top",
  career: "bottom",
  languages: "center",
  repos: "center",
  place: "fill",
  rival: "duel",
  mentors: "center",
  start: "center",
  scout: "top",
  support: "center",
  finale: "full"
}

/**
 * Each screen's name in the address (`?s=languages`), short and in English whatever the page's language, so
 * a link opens on that screen and the address says where the viewer is.
 */
export const SEASON_STORY_SCREEN_IDS = {
  open: "intro",
  volume: "contributions",
  month: "month",
  weekday: "day",
  rhythm: "streak",
  career: "career",
  languages: "languages",
  repos: "repos",
  place: "rank",
  rival: "rival",
  mentors: "mentors",
  start: "start",
  scout: "scout-note",
  support: "support",
  finale: "summary"
} as const satisfies Record<SeasonStoryKind, RecapStoryScreen>

export type SeasonStoryScreenId = (typeof SEASON_STORY_SCREEN_IDS)[SeasonStoryKind]

export const SEASON_STORY_SCREEN_ID_LIST = Object.values(SEASON_STORY_SCREEN_IDS)
