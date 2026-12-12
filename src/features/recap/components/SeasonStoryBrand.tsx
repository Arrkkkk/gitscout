import { BADGE_SIGNATURE } from "@/constants/badge.constants"

/**
 * The story's top line, the same on every screen and every saved picture: the logo and the brand, then the
 * player and the season.
 */
export function SeasonStoryBrand({ login, year }: { login: string; year: number }) {
  return (
    <p className="flex min-w-0 items-center gap-2 font-mono text-sm tracking-[0.06em] text-(--ink-soft)">
      <img src="/logo.svg" alt="" width={20} height={20} className="size-5 shrink-0" />
      {/* The brand uppercases as English: in Turkish its "i" would turn into "İ". */}
      <b lang="en" className="shrink-0 font-bold tracking-[0.08em] text-(--ink)">
        GITSCOUT
      </b>
      <span className="truncate">
        · @{login} · {year}
      </span>
    </p>
  )
}

/**
 * The brand at the foot of a saved picture: the logo and the site's address, so whoever sees the picture can
 * find the site. The player's name already shows in the picture itself.
 */
export function SeasonStoryMark() {
  return (
    <p className="flex items-center gap-2 font-mono text-sm font-bold text-(--ink)">
      <img src="/logo.svg" alt="" width={20} height={20} className="size-5 shrink-0" />
      {BADGE_SIGNATURE}
    </p>
  )
}

/** The season at the foot of a saved picture, across from the brand. */
export function SeasonStoryYear({ year }: { year: number }) {
  return <p className="font-mono text-sm font-semibold text-(--ink-soft) tabular-nums">{year}</p>
}
