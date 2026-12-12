import type { BadgeCardSize, BadgeSize, BadgeStyle, CodeBadgeSize } from "@/schemas/badge.schema"

/** Order of the options in settings: smallest to largest. */
export const BADGE_SIZES = ["mini", "medium", "full"] as const satisfies readonly BadgeSize[]

/** The README picker's options: the card sizes, then the code badge and the pixel art and LEGO cards. */
export const BADGE_STYLES = [
  ...BADGE_SIZES,
  "code",
  "pixel",
  "lego"
] as const satisfies readonly BadgeStyle[]

/**
 * Drawing sizes of the card badges (CSS px). The PNG is rendered at double resolution and the README HTML
 * `width` scales it down to this width. The full card matches the player card in link previews and on the
 * site: 320×480.
 */
export const BADGE_CARD_SIZES = {
  medium: { width: 220, height: 262 },
  full: { width: 320, height: 480 }
} as const satisfies Record<BadgeCardSize, { width: number; height: number }>

/**
 * Signature in the corner of README cards. GitHub serves images through its own proxy, so the address
 * doesn't point to Gitscout; this is the only hint a viewer has to find the site. A downloaded card carries it too.
 */
export const BADGE_SIGNATURE = "gitscout.io"

/**
 * On-screen widths of the code badge. It is one SVG drawing; the size only scales it, so the text stays sharp
 * and the height follows the drawing's own ratio.
 */
export const CODE_BADGE_WIDTHS = {
  medium: 360,
  full: 480
} as const satisfies Record<CodeBadgeSize, number>

/** Size of the pixel art and LEGO card badges in the README: drawn at the page's 320×480, shown smaller. */
export const STYLE_BADGE_SIZE = { width: 240, height: 360 } as const
