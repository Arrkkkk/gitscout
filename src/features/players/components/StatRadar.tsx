import type { ScoredPlayer, Stat } from "@/types/player.types"
import { RADAR_ORDER } from "@/constants/scoring.constants"

import { partLabel, statLabel, statSummary } from "@/helpers/player-text"

import { RadarSvg } from "@/components/shared/player/RadarSvg"
import type { RadarGeometry } from "@/components/shared/player/RadarSvg"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/** Same layout the Recharts version had: 220px tall, radius 70% inside 36/8px margins. */
const GEOMETRY: RadarGeometry = {
  height: 220,
  outerRatio: 0.7,
  margin: { x: 36, y: 8 },
  fallbackWidth: 297
}

type StatRadarProps = {
  stats: ScoredPlayer["stats"]
}

/** Shape of the six stats: shows at a glance which way the player is strong. */
export function StatRadar({ stats }: StatRadarProps) {
  // Labels are read during render so they follow the current language.
  const labels = RADAR_ORDER.map((key) => statLabel(key))
  // The same numbers the tooltip shows, as text for keyboard and screen-reader users.
  const axes = RADAR_ORDER.map((key) => {
    const stat = stats[key]
    return {
      name: m.radar_axis_name({ label: statLabel(key), value: stat.value }),
      description: [
        statSummary(stat.summary),
        m.radar_raw_to_card({ raw: oneDecimal(stat.raw), value: stat.value }),
        ...stat.parts.map((part) =>
          m.radar_axis_part({
            label: partLabel(part.id),
            points: Math.round(part.points),
            max: part.max
          })
        )
      ].join(", ")
    }
  })

  return (
    <div className="surface flex h-full flex-col justify-center py-4">
      <div aria-label={m.radar_label()} role="group">
        <RadarSvg
          labels={labels}
          series={[
            {
              values: RADAR_ORDER.map((key) => stats[key].value),
              color: "var(--chart-home)",
              fillOpacity: 0.35,
              dotRadius: 4
            }
          ]}
          geometry={GEOMETRY}
          axes={axes}
          tooltipPlacement="outside"
          className="mx-auto w-full"
          tooltip={(index) => {
            const key = RADAR_ORDER[index]
            return key ? <StatTooltip stat={stats[key]} /> : null
          }}
        />
      </div>
    </div>
  )
}

/** One decimal in the reader's locale, for the raw score. */
const oneDecimal = (value: number) =>
  new Intl.NumberFormat(getLocale(), { maximumFractionDigits: 1 }).format(value)

/** Where the score comes from: a one-sentence summary and each part's contribution. */
function StatTooltip({ stat }: { stat: Stat }) {
  return (
    <div className="flex w-64 flex-col gap-2 rounded-lg border bg-popover px-3 py-2.5 text-xs text-popover-foreground shadow-md">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-medium">{statLabel(stat.key)}</span>
        <span className="font-mono text-base font-semibold">{stat.value}</span>
      </div>
      <p className="text-pretty text-muted-foreground">{statSummary(stat.summary)}</p>
      <ul className="flex flex-col gap-1.5">
        {stat.parts.map((part) => (
          <li key={part.id} className="flex flex-col gap-1">
            <span className="flex justify-between gap-2">
              <span>{partLabel(part.id)}</span>
              <span className="font-mono text-muted-foreground">
                {Math.round(part.points)}/{part.max}
              </span>
            </span>
            <span aria-hidden className="h-1 overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full rounded-full bg-chart-home"
                style={{ width: `${part.max === 0 ? 0 : (part.points / part.max) * 100}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
      {/* The parts add up to the raw score; the card shows it after the curve, which is why the two differ. */}
      <p className="flex items-baseline justify-between gap-2 border-t pt-2 text-muted-foreground">
        <span>{m.radar_raw_label()}</span>
        <span className="font-mono">
          {m.radar_raw_to_card({ raw: oneDecimal(stat.raw), value: stat.value })}
        </span>
      </p>
    </div>
  )
}
