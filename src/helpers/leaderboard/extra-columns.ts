import type { LeaderboardPlayer } from "@/types/player.types"
import {
  EXTRA_COLUMNS,
  leaderboardSearchDefaults,
  MAX_EXTRA_COLUMNS,
  SORTABLE_EXTRA_COLUMNS
} from "@/schemas/leaderboard-search.schema"
import type {
  ExtraColumn,
  LeaderboardSearch,
  SortableExtraColumn
} from "@/schemas/leaderboard-search.schema"

const SEPARATOR = ","

/** On until the reader changes the columns. */
const DEFAULT_EXTRA_COLUMNS: readonly ExtraColumn[] = ["trend"]

/** `?cols=none`: an explicit empty choice, since a missing parameter means the default. */
const NO_COLUMNS = "none"

export function isExtraColumn(id: string): id is ExtraColumn {
  return EXTRA_COLUMNS.some((column) => column === id)
}

export function isSortableExtraColumn(id: string): id is SortableExtraColumn {
  return SORTABLE_EXTRA_COLUMNS.some((column) => column === id)
}

export function extraColumnValue(player: LeaderboardPlayer, column: SortableExtraColumn): number {
  switch (column) {
    case "views":
      return player.views ?? 0
    case "stars":
    case "followers":
      return player.career[column]
    default:
      return player.year[column]
  }
}

/**
 * The extra columns in their fixed order, at most `MAX_EXTRA_COLUMNS`; unknown parts are skipped. The sorted
 * column always counts as added, so a link like `?sort=prs` never sorts by a column the reader can't see.
 */
export function parseExtraColumns({
  cols,
  sort
}: Pick<LeaderboardSearch, "cols" | "sort">): ExtraColumn[] {
  const chosen =
    cols === undefined ? DEFAULT_EXTRA_COLUMNS : cols.split(SEPARATOR).map((part) => part.trim())
  const requested = [sort, ...chosen]
  const unique = [...new Set(requested.filter(isExtraColumn))].slice(0, MAX_EXTRA_COLUMNS)
  return EXTRA_COLUMNS.filter((column) => unique.includes(column))
}

const shows = (cols: LeaderboardSearch["cols"], column: ExtraColumn): boolean =>
  parseExtraColumns({ cols, sort: leaderboardSearchDefaults.sort }).includes(column)

/** Whether the rows need their weekly contributions. */
export const showsTrend = (cols: LeaderboardSearch["cols"]) => shows(cols, "trend")

/** Whether the reader still sees the columns the table opens with. */
export function isDefaultExtraColumns(columns: readonly ExtraColumn[]): boolean {
  return (
    columns.length === DEFAULT_EXTRA_COLUMNS.length &&
    DEFAULT_EXTRA_COLUMNS.every((column) => columns.includes(column))
  )
}

/** The default returns undefined so the parameter leaves the URL. */
export function serializeExtraColumns(columns: readonly ExtraColumn[]): string | undefined {
  if (isDefaultExtraColumns(columns)) return undefined
  return columns.length > 0 ? columns.join(SEPARATOR) : NO_COLUMNS
}
