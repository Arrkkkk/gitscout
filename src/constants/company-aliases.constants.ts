/**
 * Another name for the same company (a renamed or misspelled account) and the league it belongs to. Add one only
 * when both point to one legal company, the other GitHub account is not someone else's and the name is no
 * everyday word.
 */
export const COMPANY_ALIASES: Readonly<Record<string, string>> = {
  anthropic: "anthropics",
  meta: "facebook"
}

/** The name a league shows when the GitHub account's name is not what people call the company today. */
export const COMPANY_DISPLAY_NAMES: Readonly<Record<string, string>> = {
  anthropics: "Anthropic",
  facebook: "Meta (Facebook)",
  twitter: "X (Twitter)"
}
