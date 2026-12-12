import { cn } from "cn"

import { growthPercent } from "@/helpers/player-text"

import * as m from "@/paraglide/messages.js"

/**
 * The weekday and weekend split as a small tilted card, arriving once the weekday bars have filled: both
 * shares in big type over one bar split between them.
 */
export function SeasonStoryWeekSplit({ weekend }: { weekend: number }) {
  const parts = [
    { label: m.season_story_volume_weekdays(), pct: 100 - weekend, main: true },
    { label: m.season_story_volume_weekend(), pct: weekend, main: false }
  ]
  return (
    <div
      data-idle="float"
      className="season-story-after-chart season-story-split flex flex-col gap-2 self-end rounded-2xl px-4 py-3"
    >
      <span className="font-mono text-[11px] font-semibold tracking-widest text-white/60 uppercase">
        {m.season_story_volume_split_label()}
      </span>
      <div className="flex items-end gap-5">
        {parts.map((part) => (
          <span key={part.label} className="flex flex-col">
            <span
              className={cn(
                "season-share-headline text-[clamp(1.5rem,8cqw,2.25rem)]",
                part.main ? "text-(--screen,var(--tier))" : "text-white"
              )}
            >
              {growthPercent(part.pct)}
            </span>
            <span className="font-mono text-[11px] font-semibold text-white/60">{part.label}</span>
          </span>
        ))}
      </div>
      <span aria-hidden className="flex h-2 w-full overflow-hidden rounded-full bg-white/40">
        <span
          style={{ width: `${100 - weekend}%` }}
          className="season-story-split-bar block h-full bg-(--screen,var(--tier))"
        />
      </span>
    </div>
  )
}
