import type { ListPlayer } from "@/types/player.types"
import type { ShareLocale, SharePlatform, ShareVoice } from "@/schemas/share.schema"
import { siteConfig } from "@/config/site.config"

import { localizedUrl } from "@/helpers/localized-url"
import { countryName } from "@/helpers/player-country"
import { rarityLabel } from "@/helpers/player-text"
import { SEASON_YEAR, seasonGrowth, standingTop } from "@/helpers/season/season"
import type { Season, SeasonStanding } from "@/helpers/season/season"

import * as m from "@/paraglide/messages.js"

export type SeasonShareInput = {
  /** The season card: its rating, tier and field. */
  card: Pick<ListPlayer, "login" | "ovr" | "rarity" | "position">
  season: Season
  standing: SeasonStanding
  /** The season is over and frozen; otherwise it is still being counted. */
  final: boolean
  /** The person's display name, for the text that anyone other than the known owner shares. */
  name: string
  /** "own" only when the sharer is known to be the owner; see `ShareVoice`. */
  voice: ShareVoice
}

/** The pool the standing is measured in, in the text's language. */
export function poolLabel(standing: SeasonStanding, locale: ShareLocale): string {
  const { pool } = standing
  switch (pool.scope) {
    case "country-position":
      return `${countryName(pool.country, locale)} · ${pool.position}`
    case "country":
      return countryName(pool.country, locale)
    case "position":
      return pool.position
    case "all":
      return m.season_pool_all({}, { locale })
  }
}

/** The recap's full address in this language; a past year carries its year in the query. */
export function seasonRecapUrl(login: string, year: number, locale: ShareLocale): string {
  const query = year === SEASON_YEAR ? "" : `?year=${year}`
  return `${localizedUrl(`/u/${login}/recap`, locale)}${query}`
}

/**
 * A ready-made post about the season card. It opens for the year's end while the season runs ("closing the
 * year") and as a look back once it is over; the LinkedIn version lists the season's numbers, the X version
 * fits in 280 characters (a link counts as 23). The WhatsApp version is the X one without emoji, which some
 * WhatsApp clients don't show, using its *bold* instead and tagging no account. Lines with nothing to say
 * (no growth, no standing) are left out.
 */
export function seasonShareText(
  input: SeasonShareInput,
  platform: SharePlatform | "whatsapp",
  locale: ShareLocale
): string {
  const { card, season, standing, final, name, voice } = input
  const own = voice === "own"
  const options = { locale }
  const format = new Intl.NumberFormat(locale)
  const year = season.year
  const url = seasonRecapUrl(card.login, year, locale)
  const rarity = rarityLabel(card.rarity, locale)
  const intro = own
    ? final
      ? m.season_share_intro_final({ year }, options)
      : m.season_share_intro_live({ year }, options)
    : final
      ? m.season_share_intro_final_neutral({ year, name }, options)
      : m.season_share_intro_live_neutral({ year, name }, options)
  const weeks = { active: season.activeWeeks, weeks: season.weeks.length }
  const contributions = format.format(season.contributions)

  if (platform === "whatsapp") {
    const plainIntro = own
      ? final
        ? m.season_share_whatsapp_intro_final({ year }, options)
        : m.season_share_whatsapp_intro_live({ year }, options)
      : final
        ? m.season_share_whatsapp_intro_final_neutral({ year, name }, options)
        : m.season_share_whatsapp_intro_live_neutral({ year, name }, options)
    return m.season_share_whatsapp_text(
      {
        intro: plainIntro,
        ovr: card.ovr,
        rarity,
        role: card.position,
        ...weeks,
        contributions,
        year,
        url
      },
      options
    )
  }

  if (platform === "x") {
    return m.season_share_x_text(
      { intro, ovr: card.ovr, rarity, role: card.position, ...weeks, contributions, year, url },
      options
    )
  }

  const growth = seasonGrowth(season)
  const top = standingTop(standing)
  const lines = [
    m.season_share_line_card({ ovr: card.ovr, rarity, role: card.position }, options),
    m.season_share_line_weeks(weeks, options),
    m.season_share_line_contributions({ contributions }, options),
    growth !== null && growth > 0 ? m.season_share_line_growth({ pct: growth }, options) : null,
    season.longestStreak > 0
      ? m.season_share_line_streak({ days: season.longestStreak }, options)
      : null,
    top === null
      ? null
      : m.season_share_line_standing({ pct: top, pool: poolLabel(standing, locale) }, options)
  ].filter((line) => line !== null)

  return [
    intro,
    lines.join("\n"),
    `${m.season_share_outro({ year }, options)}\n${url}`,
    m.season_share_tags({}, options)
  ].join("\n\n")
}

/** The season page's address as printed on the images: the site's host and path, without the scheme. */
export function seasonAddress(login: string): string {
  return `${new URL(siteConfig.url).host}/u/${login.toLowerCase()}/recap`
}
