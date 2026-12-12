import type { Team } from "@/constants/team.constants"

import { TeamCrest } from "@/components/shared/icons/TeamCrest"

/**
 * Number of rows and columns in the pattern; single rows shift by half a column, crests are laid out staggered.
 * Negative margin rather than `translate` for centering: the float animation resets `translate`.
 */
const GRID = { rows: 8, cols: 4 } as const

/**
 * Only the top rows are drawn: behind the name, the greeting line and the stats at the bottom of the card stays empty,
 * so the crests don't reduce readability. The range is computed for an eight-row grid.
 */
const VISIBLE_ROWS = 5

/** Maximum tilt angle of the crest at the edge (degrees). */
const MAX_TILT = 18

const CELLS = Array.from({ length: VISIBLE_ROWS }, (_row, row) =>
  Array.from({ length: GRID.cols + (row % 2) }, (_col, col) => {
    const left = ((col - (row % 2) * 0.5) / GRID.cols) * 100 + 12.5
    const tilt = ((left - 50) / 50) * MAX_TILT
    return {
      key: `${row}-${col}`,
      left: `${left}%`,
      top: `${(row / GRID.rows) * 100 + 6}%`,
      // The avatar is at the horizontal center of the card: the tops of the crests lean outward from it. The left half turns
      // left, the right half right; they straighten as they near the center, and the two halves mirror each other. The absolute value is rounded,
      // otherwise -13.5 and 13.5 would round in different directions and break the symmetry.
      rotate: `${Math.sign(tilt) * Math.round(Math.abs(tilt))}deg`
    }
  })
).flat()

/**
 * Small, faint crests laid out staggered over the top of the team card. They stay behind the text and the scores.
 * Opacity is on the container, because the float animation leaves the crest fully opaque at its end.
 */
export function TeamDecorations({ team }: { team: Team }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[20px] opacity-[0.24]"
    >
      {CELLS.map((cell) => (
        <TeamCrest
          key={cell.key}
          team={team}
          className="card-float-in absolute -mt-3.5 -ml-3.5 size-7"
          style={{ left: cell.left, top: cell.top, rotate: cell.rotate }}
        />
      ))}
    </div>
  )
}
