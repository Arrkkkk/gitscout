/** The code in a league's link: random and unguessable, since it is the only way in. */
export const LEAGUE_CODE_LENGTH = 10
/** No 0/o, 1/i/l: the code stays readable when copied by hand. */
export const LEAGUE_CODE_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz"
export const LEAGUE_CODE_PATTERN = /^[2-9a-hjkmnp-z]{10}$/

export const LEAGUE_LIMITS = { members: 20, perAccount: 5 } as const

/** Members whose avatars stand next to a league in the person's own list. */
export const LEAGUE_FACES = 5

/**
 * Contributions counted per day: a burst of empty commits can't win a month. The database's
 * `gitscout.calendar_month_points` applies the same cap; change both together.
 */
export const LEAGUE_DAILY_CAP = 10

/** A company gets a league once this many people name it on GitHub. */
export const COMPANY_LEAGUE_MIN = 5

/** GitHub organizations (lowercase) listed on the league board whatever their size: the site owner's own. */
export const LISTED_COMPANY_ORGS: readonly string[] = ["virastack"]

/** A friend league joins the public ranking from this size; its name shows, its code never does. */
export const FRIEND_LEAGUE_PUBLIC_MIN = 3

/** A league's score is its best members' average, so a big company can't win on headcount. */
export const LEAGUE_SCORE_TOP = 5

/** From this many verified members a league counts as active: people chose to be in it. */
export const LEAGUE_ACTIVE_MIN = 3

/**
 * Hues a friend league's mark is tinted with, spread around the wheel so neighbouring rows stay apart. Picked by
 * the league's ranking key, so a league keeps its colour whatever its place.
 */
export const FRIEND_LEAGUE_HUES: readonly number[] = [
  25, 55, 85, 125, 155, 185, 210, 240, 270, 300, 330, 355
]
