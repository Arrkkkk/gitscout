import type { SeasonReport } from "@/types/season.types"
import { BADGE_SIGNATURE } from "@/constants/badge.constants"
import { PLAYER_CARD_SIZE } from "@/constants/card-size.constants"
import type { CountryCode } from "@/constants/player-country.constants"
import { RECAP_VOLT } from "@/constants/recap-theme.constants"

import { OG_DISPLAY_FONT_FAMILY, OG_FONT_FAMILY, OG_SIZE } from "@/lib/og-image"
import { countryName, playerCountry } from "@/helpers/player-country"
import { growthPercent, number } from "@/helpers/player-text"
import { seasonGrowth } from "@/helpers/season/season"
import { dailyCell, dailyLevels } from "@/helpers/season/season-story"
import type { SummaryFact } from "@/helpers/season/season-story"
import { capitalize, monthName } from "@/helpers/season/season-summary-text"

import { OgPlayerCard } from "@/components/shared/player/OgPlayerCard"
import { OgFlag, ogFlagSrc } from "@/features/og/components/OgFlag"
import { svgDataUri } from "@/features/og/helpers/svg-data-uri"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/**
 * The recap's link preview (1200×630), the page's wide picture drawn on the server: the card on the left, the
 * year beside it in volt, the count huge, the whole year day by day and the rest on a ruled strip. Drawn with
 * Satori: flex layout and inline styles only, so colours are mixed by hand and the calendar is laid out cell
 * by cell.
 */

// Embedded at build time: the server function has no `public/` folder to read from once deployed.
const LOGO_SVG = Object.values(
  import.meta.glob<string>("/public/logo.svg", { query: "?raw", import: "default", eager: true })
)[0]

const PADDING_X = 60
const GAP = 48
/** Width of the column beside the card. */
const COLUMN_WIDTH = OG_SIZE.width - PADDING_X * 2 - PLAYER_CARD_SIZE.width - GAP
/** The calendar's cell and the gap between cells, so its 53 weeks fill the column. */
const CELL_GAP = 2
const WEEKS = 53
const CELL = Math.floor((COLUMN_WIDTH - (WEEKS - 1) * CELL_GAP) / WEEKS)
/** How strong each calendar level is: a day without contributions faint, the busiest in full. */
const CALENDAR_ALPHAS = [0.08, 0.32, 0.55, 0.78, 1] as const

const INK_SOFT = "rgba(255,255,255,0.7)"
const RULE = "rgba(255,255,255,0.25)"

/** One of the year's numbers on the strip, with the place's flag beside its rank. */
type StripItem = { key: string; label: string; value: string; country?: CountryCode | null }

type OgRecapImageProps = {
  report: SeasonReport
  avatar: string | null
  facts: SummaryFact[]
}

export function OgRecapImage({ report, avatar, facts }: OgRecapImageProps) {
  const { card, season } = report
  const year = season.year
  const fact = <TKind extends SummaryFact["kind"]>(kind: TKind) =>
    facts.find((item): item is Extract<SummaryFact, { kind: TKind }> => item.kind === kind)
  const contributions = fact("contributions")
  const streak = fact("streak")
  const month = fact("month")
  const place = fact("place")
  const growth = season.previous ? seasonGrowth(season) : null
  // The flag under the position, as on the story's card and the README badge.
  const country = playerCountry(card)
  const flag = country ? ogFlagSrc(country) : undefined

  const strip: StripItem[] = [
    streak && {
      key: "streak",
      label: m.recap_cover_streak(),
      value: m.recap_cover_days({ days: number(streak.value) })
    },
    month && {
      key: "month",
      label: m.recap_cover_month(),
      value: capitalize(monthName(month.month, year))
    },
    place && {
      key: "place",
      label: `${place.position} · ${place.country ? countryName(place.country) : m.recap_cover_world()}`,
      value: `#${number(place.rank)}`,
      country: place.country
    },
    { key: "stars", label: m.recap_cover_stars(), value: number(report.player.career.stars) }
  ].filter((item) => item !== undefined)

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        gap: GAP,
        padding: `0 ${PADDING_X}px 40px`,
        backgroundColor: "#070707",
        backgroundImage:
          "radial-gradient(ellipse 110% 50% at 50% 0%, rgba(255,255,255,0.035), transparent 80%)",
        color: "#fff",
        fontFamily: OG_FONT_FAMILY
      }}
    >
      <div style={{ display: "flex", filter: "drop-shadow(0 24px 40px rgba(0,0,0,0.7))" }}>
        {/* The year's picture shows the card by its rarity: a Hall of Fame face could stop being true. */}
        <OgPlayerCard player={card} avatar={avatar} flag={flag} plain />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 22, width: COLUMN_WIDTH }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{ display: "flex", fontSize: 18, fontWeight: 700, color: RECAP_VOLT }}>
            @{card.login} · GitHub
          </div>
          <div
            style={{
              display: "flex",
              fontFamily: OG_DISPLAY_FONT_FAMILY,
              fontSize: 48,
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: -1.6
            }}
          >
            {m.recap_card_title({ year })}
          </div>
        </div>

        {contributions ? (
          <div style={{ display: "flex", alignItems: "flex-end", gap: 24 }}>
            <div
              style={{
                display: "flex",
                fontFamily: OG_DISPLAY_FONT_FAMILY,
                fontSize: 112,
                fontWeight: 700,
                lineHeight: 0.85,
                letterSpacing: -4,
                color: RECAP_VOLT
              }}
            >
              {number(contributions.value)}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, paddingBottom: 6 }}>
              <div
                style={{
                  display: "flex",
                  fontSize: 15,
                  fontWeight: 700,
                  letterSpacing: 3,
                  color: INK_SOFT
                }}
              >
                {m.season_summary_contributions().toLocaleUpperCase(getLocale())}
              </div>
              {growth !== null ? (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <TrendIcon up={growth >= 0} />
                  <div
                    style={{
                      display: "flex",
                      fontFamily: OG_DISPLAY_FONT_FAMILY,
                      fontSize: 22,
                      fontWeight: 700
                    }}
                  >
                    {growthPercent(Math.abs(growth))}
                  </div>
                  <div style={{ display: "flex", fontSize: 15, color: INK_SOFT }}>
                    {m.recap_cover_growth()}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        <YearCalendar daily={season.daily} year={year} />

        <div
          style={{
            display: "flex",
            borderTop: `1px solid ${RULE}`,
            borderBottom: `1px solid ${RULE}`
          }}
        >
          {strip.map((item, index) => (
            <div
              key={item.key}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 4,
                flex: 1,
                minWidth: 0,
                paddingTop: 12,
                paddingBottom: 12,
                paddingLeft: index === 0 ? 0 : 14,
                paddingRight: index === strip.length - 1 ? 0 : 14,
                borderLeft: index === 0 ? "none" : `1px solid ${RULE}`
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontFamily: OG_DISPLAY_FONT_FAMILY,
                  fontSize: 26,
                  fontWeight: 700,
                  lineHeight: 1.2,
                  whiteSpace: "nowrap"
                }}
              >
                {item.value}
                {item.country ? <OgFlag country={item.country} height={18} /> : null}
              </div>
              <div
                style={{
                  display: "block",
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: 1,
                  color: INK_SOFT,
                  overflow: "hidden",
                  whiteSpace: "nowrap",
                  textOverflow: "ellipsis"
                }}
              >
                {item.label.toLocaleUpperCase(getLocale())}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: PADDING_X,
          width: OG_SIZE.width - PADDING_X * 2,
          // Satori drops `bottom` and `right` on this row, so it is placed by its top and width: 30px above the foot.
          top: OG_SIZE.height - 30 - 22,
          height: 22,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: 15,
          fontWeight: 700
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {LOGO_SVG ? <img src={svgDataUri(LOGO_SVG)} width={20} height={20} /> : null}
          {BADGE_SIGNATURE}
        </div>
        <div style={{ display: "flex", color: INK_SOFT }}>{year}</div>
      </div>
    </div>
  )
}

/** The change against last year's arrow, lucide's trend lines drawn by hand. */
function TrendIcon({ up }: { up: boolean }) {
  const color = up ? RECAP_VOLT : INK_SOFT
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2}>
      <polyline
        points={up ? "22 7 13.5 15.5 8.5 10.5 2 17" : "22 17 13.5 8.5 8.5 13.5 2 7"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points={up ? "16 7 22 7 22 13" : "16 17 22 17 22 11"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Volt at one of the calendar's strengths, mixed by hand: Satori has no `color-mix`. */
function volt(alpha: number): string {
  const value = Number.parseInt(RECAP_VOLT.slice(1), 16)
  return `rgba(${(value >> 16) & 255},${(value >> 8) & 255},${value & 255},${alpha})`
}

/**
 * The whole year day by day, a column a week, Monday on top, as on the page: each day in volt by how busy it
 * was, the days still to come left faint and the days before 1 January left out.
 */
function YearCalendar({ daily, year }: { daily: readonly number[]; year: number }) {
  const levels = dailyLevels(daily)
  const days = new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1 ? 366 : 365
  const columns: (number | null | undefined)[][] = Array.from({ length: WEEKS }, () =>
    Array.from({ length: 7 }, () => null)
  )
  for (let day = 0; day < days; day += 1) {
    const cell = dailyCell(day, year)
    const column = columns[cell.column]
    if (column) column[cell.row] = levels[day]
  }
  return (
    <div style={{ display: "flex", gap: CELL_GAP }}>
      {columns.map((column, x) => (
        <div key={x} style={{ display: "flex", flexDirection: "column", gap: CELL_GAP }}>
          {column.map((level, y) => (
            <div
              key={y}
              style={{
                width: CELL,
                height: CELL,
                borderRadius: 2,
                backgroundColor:
                  level === null
                    ? "transparent"
                    : level === undefined
                      ? "rgba(255,255,255,0.04)"
                      : volt(CALENDAR_ALPHAS[level] ?? 1)
              }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}
