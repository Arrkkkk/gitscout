/**
 * Bump whenever the cards, README badges or link previews are redrawn: layout, colors, fonts or the texts on
 * them. Drawn images are kept for a week, also across deployments, so without a bump the old design stays.
 * Preview images are also cached by their address (on the CDN and by X, LinkedIn and others).
 */
export const OG_DESIGN_VERSION = 6

/**
 * The `v` value of a preview image's address: the design version, then what changes the picture
 * (a card's refresh time, or the week for a top page). Pages and image routes build it the same way.
 */
export function ogVersion(...stamps: number[]): string {
  return `${OG_DESIGN_VERSION}.${Math.max(...stamps)}`
}

/**
 * Whether a requested `v` names a card newer than the one refreshed at `known`. A page can build its address
 * from a fresher read than this server's copy; other design versions, malformed and future values never count.
 */
export function isNewerOgVersion(
  requested: string | null,
  known: number,
  now = Date.now()
): boolean {
  const [design, stamp, ...rest] = (requested ?? "").split(".")
  if (rest.length > 0 || design !== String(OG_DESIGN_VERSION) || !/^\d+$/.test(stamp ?? "")) {
    return false
  }
  const at = Number(stamp)
  return at > known && at <= now
}

const WEEK_MS = 7 * 24 * 60 * 60_000

/** Top pages' previews change once a week, however often their ranking does. */
export function weekStamp(now = Date.now()): number {
  return Math.floor(now / WEEK_MS)
}

/** The `v` of a recap's preview: like the profile's, it changes when the card is refreshed. */
export function recapOgVersion(fetchedAt: string): string {
  return ogVersion(Date.parse(fetchedAt))
}

/** Where a player's recap preview is drawn, below the page's language prefix. */
export function recapOgPath(login: string): string {
  return `/og/recap/${login}`
}

const DAY_MS = 24 * 60 * 60_000

/** League previews change once a day (UTC), however often their points do. */
export function dayStamp(now = Date.now()): number {
  return Math.floor(now / DAY_MS)
}
