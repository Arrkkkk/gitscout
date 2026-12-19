/** The app's own session. The browser holds only a random key, in an httpOnly cookie. */
export const SESSION = {
  cookieName: "gs_session",
  maxAgeDays: 30
} as const

/**
 * The language of the page that started sign-in. GitHub returns to the language-less `/auth/callback`; to keep the person in the same
 * language, it is carried in a short-lived cookie for the duration of the sign-in flow.
 */
export const LOGIN_LOCALE_COOKIE = {
  name: "gs_login_locale",
  maxAgeSeconds: 10 * 60
} as const

/**
 * Pages a sign-in can return to, by key. Only these fixed paths are ever used, so the return address
 * can't be turned into a redirect to somewhere else. Without one, sign-in lands on the player's profile.
 */
export const LOGIN_RETURNS = {
  season: "/recap",
  league: "/league",
  settings: "/settings",
  history: "/history"
} as const

/** A fixed page, one company league, or an invite to one league, whose code is checked before a path is built from it. */
export type LoginReturn = keyof typeof LOGIN_RETURNS | `league:${string}` | `company:${string}`

/** The page to return to after sign-in, carried through the GitHub round trip like the locale. */
export const LOGIN_RETURN_COOKIE = {
  name: "gs_login_return",
  maxAgeSeconds: 10 * 60
} as const

/** The button that started the sign-in, carried through the GitHub round trip so its outcome can be counted. */
export const LOGIN_PLACEMENT_COOKIE = {
  name: "gs_login_placement",
  maxAgeSeconds: 10 * 60
} as const

/** Genders selectable in settings; leaving it empty is also possible. Never added to public player data. */
export const GENDERS = ["female", "male"] as const

export type Gender = (typeof GENDERS)[number]

/**
 * Permanent card faces a verified account can show by default on its profile; leaving it empty means the real card.
 * The team card needs a favourite team to be selected; the GitHub Star card is open only to people in the GitHub Stars program.
 * The pixel and LEGO cards are open to every verified account; they are drawn only on the profile page.
 */
export const CARD_FACES = ["team", "github-star", "pixel", "lego"] as const

export type CardFace = (typeof CARD_FACES)[number]

/**
 * Whether the last answer in this browser was "signed in", and nothing else. It only picks which account button
 * the header draws first; the HTML is the same for everyone, so the server can't. Never used for access.
 */
export const SIGNED_IN_HINT = {
  storageKey: "gs-signed-in",
  /** On `<html>`; styles read it with `in-data-signed-in:`. */
  attribute: "data-signed-in"
} as const

/**
 * Whether this browser has ever finished a sign-in. Unlike the hint above it stays after sign-out, so the header's
 * sign-in button can skip the login page and go straight to GitHub. Never used for access.
 */
export const HAS_SIGNED_IN = {
  storageKey: "gs-has-signed-in"
} as const

/** The one-time state of a direct GitHub sign-in, compared on the way back and then deleted. */
export const LOGIN_STATE_COOKIE = {
  name: "gs_login_state",
  maxAgeSeconds: 10 * 60
} as const
