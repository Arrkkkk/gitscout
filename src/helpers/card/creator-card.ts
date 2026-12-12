import type { ListPlayer } from "@/types/player.types"
import { CREATOR_CARD_BY_ID, CREATOR_CARDS, CREATOR_IDS } from "@/constants/creator-cards.constants"
import type { CreatorCardSpec, CreatorId } from "@/constants/creator-cards.constants"

import { computeRarity } from "@/helpers/scoring/score-player"

import * as m from "@/paraglide/messages.js"
import type { Locale } from "@/paraglide/runtime.js"

const CREATOR_ID_SET: ReadonlySet<string> = new Set(CREATOR_IDS)

const CREATOR_BY_LOWER_LOGIN: ReadonlyMap<string, CreatorCardSpec> = new Map(
  CREATOR_CARDS.map((card) => [card.login.toLowerCase(), card])
)

export type CreatorCssVars = {
  "--bg-1": string
  "--bg-2": string
  "--frame-1": string
  "--frame-2": string
  "--card-accent": string
  "--card-ink": string
  "--card-muted": string
  "--card-line": string
  backgroundImage: string
}

/** Narrow an arbitrary occasion string to a Hall of Fame creator card id. */
export function isCreatorId(value: string): value is CreatorId {
  return CREATOR_ID_SET.has(value)
}

/** Match a GitHub username (case-insensitively) to its Hall of Fame creator card id. */
export function creatorCardFor(login: string): CreatorId | undefined {
  return CREATOR_BY_LOWER_LOGIN.get(login.toLowerCase())?.id
}

/** Return the full Hall of Fame spec for a GitHub username when present. */
export function creatorSpecFor(login: string): CreatorCardSpec | undefined {
  return CREATOR_BY_LOWER_LOGIN.get(login.toLowerCase())
}

/** Build the localized honor wish while leaving the proper-noun project name untranslated. */
export function creatorHonorWish(id: CreatorId, locale?: Locale): string {
  const spec = CREATOR_CARD_BY_ID[id]
  const options = locale ? { locale } : undefined
  return m.hall_of_fame_creator_of({ work: spec.work }, options)
}

/** Build CSS custom property overrides for card surfaces matching the creator theme. */
export function creatorCardVars(id: CreatorId): CreatorCssVars {
  const { theme } = CREATOR_CARD_BY_ID[id]
  return {
    "--bg-1": theme.face[0],
    "--bg-2": theme.face[1],
    "--frame-1": theme.frame[0],
    "--frame-2": theme.frame[1],
    "--card-accent": theme.accent,
    "--card-ink": theme.ink,
    "--card-muted": theme.muted,
    "--card-line": theme.line,
    backgroundImage: theme.frameGradient
  }
}

/**
 * Fallback preview player used on `/hall-of-fame` when the creator has not yet been scouted
 * in the live database or when running locally with sample data.
 */
export function toFallbackCreatorPlayer(spec: CreatorCardSpec): ListPlayer {
  return {
    login: spec.login,
    name: spec.name,
    avatarUrl: `https://avatars.githubusercontent.com/u/${spec.githubId}?v=4`,
    club: null,
    position: spec.position,
    ovr: spec.ovr,
    ovrExact: spec.ovr,
    rarity: computeRarity(spec.ovr),
    title: spec.title,
    stats: {
      act: { key: "act", value: spec.stats.act },
      imp: { key: "imp", value: spec.stats.imp },
      com: { key: "com", value: spec.stats.com },
      rep: { key: "rep", value: spec.stats.rep },
      con: { key: "con", value: spec.stats.con },
      exp: { key: "exp", value: spec.stats.exp }
    },
    year: {
      commits: 0,
      prs: 0,
      reviews: 0,
      issues: 0,
      activeDays: 0,
      longestStreak: 0
    },
    career: {
      followers: 0,
      stars: 0,
      contributions: 0
    },
    badges: [],
    fetchedAt: "2026-01-01T00:00:00.000Z"
  }
}
