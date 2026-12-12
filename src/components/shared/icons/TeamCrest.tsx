import type { CSSProperties } from "react"

import { cn } from "cn"

import {
  MONOCHROME_CRESTS,
  TEAM_CREST_ASPECT,
  TEAM_CREST_FILES
} from "@/constants/team-theme.constants"
import type { Team } from "@/constants/team.constants"

import { crestFit } from "@/helpers/card/crest-fit"

type TeamCrestProps = {
  team: Team
  /** If empty it counts as decoration and isn't read by screen readers. */
  alt?: string
  /** Size and position of the square box; the crest sits inside it covering an equal area. */
  className?: string
  style?: CSSProperties
  /**
   * In the site UI (outside the card), shows a single-color dark crest in white on the dark theme. The card's own
   * colors are independent of the theme, so this isn't used inside the card.
   */
  adaptive?: boolean
  /** Only for long pick grids that start below the fold; card and capture crests must load eagerly. */
  loading?: "lazy" | "eager"
}

/**
 * Club crest. The SVGs live as files under `public/crests`: some are tens of KB, and embedded in the component
 * they would go into the bundle of every page that has a card. Source: football-logos.cc. Tall and wide crests cover
 * an equal area in the same box, so they look the same size to the eye.
 */
export function TeamCrest({
  team,
  alt = "",
  className,
  style,
  adaptive = false,
  loading
}: TeamCrestProps) {
  const { width, height } = crestFit(TEAM_CREST_ASPECT[team])
  return (
    <span className={cn("grid place-items-center", className)} style={style}>
      <img
        src={`/crests/${TEAM_CREST_FILES[team] ?? `${team}.svg`}`}
        alt={alt}
        loading={loading}
        decoding="async"
        draggable={false}
        className={cn(
          "object-contain",
          adaptive && MONOCHROME_CRESTS.has(team) && "dark:brightness-0 dark:invert"
        )}
        style={{ width: `${width * 100}%`, height: `${height * 100}%` }}
      />
    </span>
  )
}
