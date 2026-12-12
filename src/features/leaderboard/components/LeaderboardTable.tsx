import { useId } from "react"

import { Link } from "@tanstack/react-router"
import {
  columnVisibilityFeature,
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_text,
  tableFeatures,
  useTable
} from "@tanstack/react-table"
import type { ColumnVisibilityState, SortingState } from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react"
import { cn } from "cn"

import type { ListPlayer, RankChange, RankedPlayer } from "@/types/player.types"
import { COUNTRY_FLAG_URLS, FLAG_CLASS } from "@/constants/country-flag.constants"
import type { Language } from "@/constants/language.constants"
import { STAT_ORDER } from "@/constants/scoring.constants"
import {
  EXTRA_COLUMNS,
  LEADERBOARD_SORT_KEYS,
  leaderboardSearchDefaults,
  MAX_EXTRA_COLUMNS,
  SORTABLE_EXTRA_COLUMNS
} from "@/schemas/leaderboard-search.schema"
import type {
  ExtraColumn,
  HideableColumn,
  LeaderboardSearch
} from "@/schemas/leaderboard-search.schema"

import { trackFeatureOnce } from "@/lib/analytics"
import { avatarSrc } from "@/helpers/avatar-src"
import { creatorCardFor } from "@/helpers/card/creator-card"
import { isGithubStar } from "@/helpers/github-star"
import { extraColumnLabel, extraColumnShort } from "@/helpers/leaderboard/extra-column-text"
import {
  extraColumnValue,
  isExtraColumn,
  serializeExtraColumns
} from "@/helpers/leaderboard/extra-columns"
import { getLangParam } from "@/helpers/localized-url"
import { countryName, playerCountry } from "@/helpers/player-country"
import { number, statLabel, statShort, titleText } from "@/helpers/player-text"
import { statTier } from "@/helpers/scoring/stat-tier"

import { useLeaderboardSearch } from "@/hooks/use-leaderboard-search"
import { useViewer } from "@/hooks/use-viewer"

import { FlagImage } from "@/components/shared/FlagImage"
import { GithubStarIcon } from "@/components/shared/icons/GithubStarIcon"
import { HallOfFameIcon } from "@/components/shared/icons/HallOfFameIcon"
import { VerifiedIcon } from "@/components/shared/icons/VerifiedIcon"
import { RarityChip } from "@/components/shared/player/RarityChip"
import { TeamAvatarBadge } from "@/components/shared/player/TeamAvatarBadge"
import { PlayerLanguages } from "@/features/leaderboard/components/PlayerLanguages"
import { RankChangeBadge } from "@/features/leaderboard/components/RankChangeBadge"
import { TrendSparkline } from "@/features/leaderboard/components/TrendSparkline"
import * as m from "@/paraglide/messages.js"

const features = tableFeatures({
  columnVisibilityFeature,
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { text: sortFn_text }
})

const helper = createColumnHelper<typeof features, RankedPlayer>()

const statColumns = STAT_ORDER.map((key) =>
  helper.accessor((player) => player.stats[key].value, {
    id: key,
    header: () => statShort(key),
    sortDescFirst: true,
    meta: { align: "center", label: () => statLabel(key) },
    cell: (info) => {
      const value = info.getValue()
      // One color like the card's stats; only an elite value stands out. A five-step scale on six columns
      // outshouted the rating chip, which stays the loudest number in the row.
      return (
        <span className={statTier(value) === "elite" ? "text-stat-elite" : "text-foreground/85"}>
          {value}
        </span>
      )
    }
  })
)

const extraColumnDefs = SORTABLE_EXTRA_COLUMNS.map((column) =>
  helper.accessor((player) => extraColumnValue(player, column), {
    id: column,
    header: () => extraColumnShort(column),
    sortDescFirst: true,
    meta: { align: "center", label: () => extraColumnLabel(column) },
    cell: (info) => number(info.getValue())
  })
)

const columns = helper.columns([
  helper.display({
    id: "rank",
    header: "#",
    enableSorting: false,
    // The body draws the rank itself: it depends on the row's place in the current sort.
    cell: () => null
  }),
  helper.accessor("name", {
    id: "name",
    header: () => m.col_player(),
    sortFn: "text",
    cell: ({ row }) => <PlayerCell player={row.original} />
  }),
  // Right next to the name: so the overall score is visible on narrow screens without scrolling the table sideways.
  // The whole-number score is shown but sorting uses the decimal score; on a tie the score decides, not the alphabet.
  helper.accessor((player) => player.ovrExact, {
    id: "ovr",
    header: () => m.col_ovr(),
    sortDescFirst: true,
    meta: { align: "center", label: () => m.col_ovr_label() },
    cell: ({ row }) => <RarityChip ovr={row.original.ovr} rarity={row.original.rarity} />
  }),
  helper.accessor("position", {
    id: "position",
    header: () => m.col_position(),
    sortFn: "text",
    cell: (info) => (
      <span
        lang="en"
        data-role={info.getValue()}
        className="role-tint inline-flex h-5 items-center rounded-full px-2 text-xs font-medium whitespace-nowrap"
      >
        {info.getValue()}
      </span>
    )
  }),
  helper.display({
    id: "language",
    header: () => <AbbreviatedHeader short={m.col_language()} label={m.filter_language_label()} />,
    enableSorting: false,
    meta: { align: "center" },
    // The body draws it: the icon depends on the language filter.
    cell: () => null
  }),
  ...statColumns,
  ...extraColumnDefs,
  helper.display({
    id: "trend",
    header: () => (
      <AbbreviatedHeader short={extraColumnShort("trend")} label={extraColumnLabel("trend")} />
    ),
    enableSorting: false,
    meta: { align: "center" },
    cell: ({ row }) => <TrendSparkline weeks={row.original.trend} />
  })
])

/** A short header that also speaks its full name; the title alone isn't read by every screen reader. */
function AbbreviatedHeader({ short, label }: { short: string; label: string }) {
  return (
    <span title={label}>
      {short}
      {/* The space sits outside: accessible-name engines trim each element's own text. */}
      {label === short ? null : (
        <>
          {" "}
          <span className="sr-only">{label}</span>
        </>
      )}
    </span>
  )
}

type ColumnMeta = { align?: "center"; label?: string }

/** Column labels are stored as functions; they're written in the current language at the moment they're read. */
function readMeta(meta: unknown): ColumnMeta {
  if (typeof meta !== "object" || meta === null) return {}
  const align = "align" in meta && meta.align === "center" ? "center" : undefined
  const read: unknown = "label" in meta ? meta.label : undefined
  const label = typeof read === "function" ? String(read()) : undefined
  return { align, label }
}

function isSortKey(id: string): id is LeaderboardSearch["sort"] {
  return LEADERBOARD_SORT_KEYS.some((key) => key === id)
}

/**
 * The top three ranks get medal metals: gold, silver, bronze. Color only on the rank badge; the card
 * type in the row (e.g. Icon) stays as is, and a silver medal doesn't turn an Icon card silver.
 */
const MEDALS = { 1: "gold", 2: "silver", 3: "bronze" } as const

type RankCellProps = {
  rank: number
  medals: boolean
  /** Shown under the rank: a column of its own pushed the names inward. */
  change?: RankChange
}

function RankCell({ rank, medals, change }: RankCellProps) {
  const medal = medals && (rank === 1 || rank === 2 || rank === 3) ? MEDALS[rank] : undefined
  // Ranks without a medal are also centered in a box of medal width; the digits line up on a single vertical axis.
  const place = medal ? (
    <RankMedal rank={rank} medal={medal} />
  ) : (
    <span className="inline-grid h-7 min-w-7 place-items-center">{rank}</span>
  )
  if (typeof change !== "number" || change === 0) return place
  return (
    // Hung below the rank so rows with and without a change keep the same height.
    <span className="relative inline-grid -translate-y-1.5">
      {place}
      <span className="absolute top-full left-1/2 -translate-x-1/2">
        <RankChangeBadge change={change} />
      </span>
    </span>
  )
}

/** A ribboned medal with the rank on it; colors come from the same rarity variables as the cards. */
function RankMedal({ rank, medal }: { rank: number; medal: (typeof MEDALS)[1 | 2 | 3] }) {
  // Each medal's gradient uses its own id; the three SVGs on one page don't override each other's gradient.
  const gradientId = useId()
  return (
    <span data-rarity={medal} className="inline-grid size-7 place-items-center">
      <span className="sr-only">{rank}</span>
      <svg aria-hidden viewBox="0 0 28 28" className="size-7 overflow-visible">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" style={{ stopColor: "var(--frame-1)" }} />
            <stop offset="55%" style={{ stopColor: "var(--bg-2)" }} />
            <stop offset="100%" style={{ stopColor: "var(--frame-2)" }} />
          </linearGradient>
        </defs>
        <path d="M6 0h5l4 10h-5z" style={{ fill: "var(--frame-2)" }} />
        <path d="M22 0h-5l-4 10h5z" style={{ fill: "var(--frame-2)" }} opacity="0.7" />
        <circle
          cx="14"
          cy="18"
          r="9.5"
          fill={`url(#${gradientId})`}
          style={{ stroke: "var(--frame-2)" }}
          strokeWidth="1"
        />
        <circle
          cx="14"
          cy="18"
          r="7.25"
          fill="none"
          style={{ stroke: "var(--frame-1)" }}
          strokeOpacity="0.7"
          strokeWidth="0.75"
        />
        <text
          x="14"
          y="18.5"
          textAnchor="middle"
          dominantBaseline="central"
          className="text-[10px] font-bold"
          style={{ fill: "var(--card-ink)" }}
        >
          {rank}
        </text>
      </svg>
    </span>
  )
}

function PlayerCell({ player }: { player: ListPlayer }) {
  const country = playerCountry(player)
  const creator = creatorCardFor(player.login)
  return (
    <Link
      to="/{-$lang}/u/$username"
      params={{ lang: getLangParam(), username: player.login }}
      onClick={() => trackFeatureOnce("leaderboard_row_open")}
      className="flex items-center gap-3 rounded-sm outline-none after:absolute after:inset-0 focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <span className="relative shrink-0">
        <img
          src={avatarSrc(player.avatarUrl, 36)}
          alt=""
          width={36}
          height={36}
          // A hundred rows; only the ones on screen should load.
          loading="lazy"
          className="size-9 rounded-full bg-muted outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
        />
        {player.cardTeam ? <TeamAvatarBadge team={player.cardTeam} /> : null}
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-1.5">
          <span className="min-w-0 truncate font-medium text-foreground">{player.name}</span>
          {player.verified && <VerifiedIcon />}
          {isGithubStar(player.login) && <GithubStarIcon />}
          {creator ? <HallOfFameIcon creator={creator} /> : null}
          {country ? (
            <FlagImage
              src={COUNTRY_FLAG_URLS[country]}
              label={countryName(country)}
              title={countryName(country)}
              className={FLAG_CLASS}
            />
          ) : null}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          @{player.login} · {titleText(player.title)}
        </span>
      </span>
    </Link>
  )
}

type LeaderboardTableProps = {
  /** Rows with their rank in the current sort; the home page's client-sorted table counts its rows instead. */
  players: RankedPlayer[]
  /** Rows arrive sorted by the server; the table only shows the sort state and writes clicks to the URL. */
  manualSorting?: boolean
  /** Columns beside the default ones: the reader's choice, or the home page's fixed trend. */
  extraColumns?: readonly ExtraColumn[]
  /** Default columns the reader turned off. */
  hiddenColumns?: readonly HideableColumn[]
  /** The language the rows are filtered by. */
  language?: Language
}

const NO_EXTRA_COLUMNS: readonly ExtraColumn[] = []
const NO_HIDDEN_COLUMNS: readonly HideableColumn[] = []

export function LeaderboardTable({
  players,
  manualSorting = false,
  extraColumns = NO_EXTRA_COLUMNS,
  hiddenColumns = NO_HIDDEN_COLUMNS,
  language
}: LeaderboardTableProps) {
  const { search, update } = useLeaderboardSearch()
  const { data: viewer } = useViewer()
  const viewerLogin = viewer?.login.toLowerCase()
  // A table without the sorted column falls back to the default instead of sorting by something hidden.
  const sortHidden = isExtraColumn(search.sort) && !extraColumns.includes(search.sort)
  const currentSort = sortHidden
    ? { id: leaderboardSearchDefaults.sort, desc: true }
    : { id: search.sort, desc: search.dir === "desc" }
  const sorting: SortingState = [currentSort]
  // The lowest values and the alphabet don't earn medals.
  const medals = currentSort.desc && currentSort.id !== "name" && currentSort.id !== "position"
  const statsShown = !hiddenColumns.includes("stats")
  const languageShown = !hiddenColumns.includes("language")
  const full = statsShown && extraColumns.length === MAX_EXTRA_COLUMNS
  // Every column at once: narrower padding too, so the names keep a readable width.
  const tight = full && languageShown
  const changeShown = !hiddenColumns.includes("change")
  const columnVisibility: ColumnVisibilityState = Object.fromEntries([
    ["position", !hiddenColumns.includes("role")],
    ["language", languageShown],
    ...STAT_ORDER.map((stat) => [stat, statsShown]),
    ...EXTRA_COLUMNS.map((column) => [column, extraColumns.includes(column)])
  ])

  const table = useTable({
    features,
    columns,
    data: players,
    state: { sorting, columnVisibility },
    manualSorting,
    // Sorting should never clear: on the third click the direction flips instead of an empty table.
    enableSortingRemoval: false,
    onSortingChange: (updater) => {
      const next = typeof updater === "function" ? updater(sorting) : updater
      const first = next[0]
      const sort = first && isSortKey(first.id) ? first.id : leaderboardSearchDefaults.sort
      update({
        sort,
        dir: first?.desc === false ? "asc" : "desc",
        // Written out so a column that was only visible through `?sort=` stays when the sort moves away.
        ...(extraColumns.length > 0 ? { cols: serializeExtraColumns(extraColumns) } : {})
      })
    }
  })

  return (
    // On narrow screens the table scrolls sideways in its own box. On wide screens it fits, so overflow is turned off;
    // with `overflow` on, the header sticks to the box rather than the page and disappears on scroll.
    // `relative`: the `sr-only` texts inside are absolutely positioned; without a container they overflow the scroll box
    // and widen the page sideways on mobile.
    <div className="surface relative overflow-x-auto max-lg:scroll-fade-x lg:overflow-visible">
      <table className={cn("w-full text-sm", statsShown && "min-w-180")}>
        <caption className="sr-only">{m.table_caption()}</caption>
        <thead className="text-xs text-muted-foreground uppercase lg:sticky lg:top-(--site-header-h) lg:z-10">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => {
                const { align, label } = readMeta(header.column.columnDef.meta)
                const sorted = header.column.getIsSorted()
                const canSort = header.column.getCanSort()
                // Sortable headers render plain strings; a full name equal to it isn't read twice.
                const headerDef = header.column.columnDef.header
                const visible =
                  canSort && typeof headerDef === "function"
                    ? headerDef(header.getContext())
                    : headerDef
                const spokenLabel = canSort && label && label !== visible ? label : undefined
                const SortIcon =
                  sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown
                return (
                  <th
                    key={header.id}
                    scope="col"
                    aria-sort={
                      sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined
                    }
                    className={cn(
                      // Rows pass under the sticky header, so the background must be opaque. Corners match the box's rounding.
                      "border-b bg-[color-mix(in_oklab,var(--muted)_40%,var(--card))] first:rounded-tl-xl last:rounded-tr-xl",
                      align === "center"
                        ? cn("py-2 text-center font-medium last:pe-3", tight ? "px-0.5" : "px-1")
                        : cn(
                            "py-2 text-left font-medium",
                            tight ? "px-2 first:ps-3 first:pe-1" : "px-3"
                          )
                    )}
                  >
                    {canSort ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        title={label ? m.sort_by({ label }) : undefined}
                        className={
                          sorted
                            ? "inline-flex min-h-6 items-center gap-1 rounded-sm text-foreground uppercase outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                            : "inline-flex min-h-6 items-center gap-1 rounded-sm uppercase outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring"
                        }
                      >
                        <table.FlexRender header={header} />
                        {spokenLabel ? (
                          <>
                            {" "}
                            <span className="sr-only">{spokenLabel}</span>
                          </>
                        ) : null}
                        <SortIcon
                          aria-hidden
                          className={sorted ? "size-3.5" : "size-3.5 opacity-40"}
                        />
                      </button>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </th>
                )
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row, rowIndex) => {
            // The signed-in developer's own row stands out, same as on the country pages.
            const mine = row.original.login.toLowerCase() === viewerLogin
            return (
              <tr
                key={row.original.login}
                aria-current={mine ? "true" : undefined}
                className={cn(
                  "border-b transition-colors last:border-0 hover:bg-muted/40",
                  mine && "bg-primary/10 hover:bg-primary/15"
                )}
              >
                {row.getVisibleCells().map((cell, index) => {
                  const { align } = readMeta(cell.column.columnDef.meta)
                  const isRank = cell.column.id === "rank"
                  return (
                    <td
                      key={cell.id}
                      className={cn(
                        isRank
                          ? cn(
                              "w-12 py-3 font-mono text-muted-foreground tabular-nums",
                              tight ? "ps-3 pe-1" : "px-3"
                            )
                          : align === "center"
                            ? cn(
                                "py-3 text-center font-mono tabular-nums last:pe-3",
                                tight ? "px-0.5" : "px-1"
                              )
                            : cn("py-3", tight ? "px-2" : "px-3"),
                        // Long names are truncated so the name column doesn't swallow all the space when the table scrolls sideways. The link's click
                        // area is tied to the cell: old WebKit ignores `relative` on `tr`, so an area tied to the row
                        // overflowed onto the page and covered the home page's input with the last row's link.
                        // `isolate` keeps the name's `z-10` icons below the sticky header, which is `z-10` too.
                        // On phones the rating must fit beside the name before the table scrolls.
                        cell.column.id === "name" && "relative isolate max-w-72 max-sm:max-w-52",
                        // With many columns on, a narrower name keeps the table inside the page.
                        cell.column.id === "name" &&
                          statsShown &&
                          languageShown &&
                          extraColumns.length === MAX_EXTRA_COLUMNS - 1 &&
                          "max-w-60",
                        cell.column.id === "name" &&
                          full &&
                          (tight || extraColumns.includes("trend") ? "max-w-56" : "max-w-60"),
                        mine && index === 0 && "shadow-[inset_3px_0_0_var(--color-primary)]"
                      )}
                    >
                      {isRank ? (
                        <RankCell
                          rank={manualSorting ? row.original.rank : rowIndex + 1}
                          medals={medals}
                          change={changeShown ? row.original.change : undefined}
                        />
                      ) : cell.column.id === "language" ? (
                        <PlayerLanguages player={row.original} filtered={language} />
                      ) : (
                        <table.FlexRender cell={cell} />
                      )}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
