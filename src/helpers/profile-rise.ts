type Rise = { before: number; after: number }

type RisePlayer = { login: string; ovr: number; verified?: boolean }

/**
 * The gain under a profile's rank. A verified owner's card refreshes daily, so theirs is the gain since the
 * newest snapshot, growing with each refresh and gone once the next snapshot catches up; anyone else's is the
 * gain between the last two snapshots, as on the weekly list. Null unless it rose.
 */
export function profileRise(
  player: RisePlayer,
  weeklyRises: readonly (Rise & { login: string })[],
  snapshotRatings: Readonly<Record<string, number>>
): Rise | null {
  const key = player.login.toLowerCase()
  if (player.verified) {
    const before = snapshotRatings[key]
    return before !== undefined && player.ovr > before ? { before, after: player.ovr } : null
  }
  const rise = weeklyRises.find((entry) => entry.login.toLowerCase() === key)
  return rise ? { before: rise.before, after: rise.after } : null
}
