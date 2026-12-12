import { STAT_ORDER } from "@/constants/scoring.constants"
import { HIDEABLE_COLUMNS } from "@/schemas/leaderboard-search.schema"
import type { HideableColumn, LeaderboardSearch } from "@/schemas/leaderboard-search.schema"

const SEPARATOR = ","

/** The column whose visibility decides whether the table can be sorted by `sort`. */
export function hideableColumnOf(sort: LeaderboardSearch["sort"]): HideableColumn | undefined {
  if (sort === "position") return "role"
  return STAT_ORDER.some((stat) => stat === sort) ? "stats" : undefined
}

/**
 * The columns the reader hid, in their fixed order; unknown parts are skipped. The sorted column always stays,
 * so a link like `?sort=act&hide=stats` never sorts by a column the reader can't see.
 */
export function parseHiddenColumns({
  hide,
  sort
}: Pick<LeaderboardSearch, "hide" | "sort">): HideableColumn[] {
  const parts = (hide ?? "").split(SEPARATOR).map((part) => part.trim())
  const sorted = hideableColumnOf(sort)
  return HIDEABLE_COLUMNS.filter((column) => parts.includes(column) && column !== sorted)
}

/** Whether the rows need their rank change; a sort never keeps it on, since nothing sorts by it. */
export const showsChange = (hide: LeaderboardSearch["hide"]) =>
  !parseHiddenColumns({ hide, sort: "ovr" }).includes("change")

/** An empty list returns undefined so the parameter leaves the URL. */
export function serializeHiddenColumns(columns: readonly HideableColumn[]): string | undefined {
  return columns.length > 0 ? columns.join(SEPARATOR) : undefined
}
