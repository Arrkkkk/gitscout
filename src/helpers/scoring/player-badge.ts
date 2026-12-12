import type { Rarity } from "@/types/player.types"
import type { BadgeLocale } from "@/schemas/badge.schema"

import { badgeSvgSize, renderBadgeSvg } from "@/helpers/card/badge-svg"

import * as m from "@/paraglide/messages.js"

/**
 * The README badge address carries no language prefix; the language is chosen with `?lang=`, English if not given. The
 * preview on the page always gets the language explicitly, so it stays identical to the chosen language
 * whatever the page language is.
 */

/** The rarity name on the badge is lowercase; these are separate messages from the headings on the page. */
const TIER_NAMES = {
  icon: m.badge_tier_icon,
  gold: m.badge_tier_gold,
  silver: m.badge_tier_silver,
  bronze: m.badge_tier_bronze
} as const

type PlayerBadgeInput = {
  ovr: number
  rarity: Rarity
  locale?: BadgeLocale
}

function playerBadgeText({ ovr, rarity, locale = "en" }: PlayerBadgeInput) {
  const options = { locale }
  return {
    label: m.badge_label({}, options),
    value: m.badge_value({ ovr, tier: TIER_NAMES[rarity]({}, options) }, options)
  }
}

/** Badge of a player who has a card; the server response and the preview on the profile page use the same output. */
export function playerBadgeSvg(input: PlayerBadgeInput): string {
  return renderBadgeSvg({ ...playerBadgeText(input), tone: input.rarity })
}

/** Pixel size of `playerBadgeSvg` for the same input, for the `<img>` width and height. */
export function playerBadgeSize(input: PlayerBadgeInput) {
  return badgeSvgSize(playerBadgeText(input))
}

/** Gray badge for a user with no card or an invalid username. */
export function unrankedBadgeSvg(locale: BadgeLocale = "en"): string {
  const options = { locale }
  return renderBadgeSvg({
    label: m.badge_label({}, options),
    value: m.badge_not_ranked({}, options),
    tone: "none"
  })
}

/** SVG address that can be shown as `<img src>` without a network request. */
export function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
