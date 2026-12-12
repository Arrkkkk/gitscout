import type { MaskSpec } from "@virastack/mask"

/** Maximum number of developers that can be picked for the dream team. Picking is optional. */
export const DREAM_TEAM_SIZE = 5

/** City name length; the limit matches the database constraint. */
export const CITY_LENGTH = { min: 2, max: 60 } as const

/**
 * Mask of the city field: starts with a letter, then letters, spaces, hyphens and apostrophes ("Saint-Étienne", "Xi'an").
 * Digits and other characters can't be typed. The same rule is re-checked on the server with Zod before saving.
 */
export const CITY_MASK = {
  mask: `a[${"n".repeat(CITY_LENGTH.max - 1)}]`,
  tokens: { n: /[\p{L}\p{M} '’-]/u },
  normalize: (value: string) => value.normalize("NFC").replace(/\s+/g, " ").trimStart(),
  inputMode: "text",
  autoComplete: "address-level2"
} as const satisfies MaskSpec

/** Owner of the sample card shown to visitors who are signed out (or have no card) on the special cards page. */
export const SPECIAL_CARDS_SAMPLE_LOGIN = "omergulcicek"
