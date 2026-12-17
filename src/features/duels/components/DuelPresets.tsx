import { useState } from "react"
import type { ReactNode } from "react"

import { Link } from "@tanstack/react-router"
import { Shuffle } from "lucide-react"
import { cn } from "cn"

import type { ListPlayer } from "@/types/player.types"

import { trackEvent, trackFeatureOnce } from "@/lib/analytics"
import { avatarSrc } from "@/helpers/avatar-src"
import { fitCardName } from "@/helpers/card/card-name"
import type { DuelPreset } from "@/helpers/duel-presets"
import { getLangParam } from "@/helpers/localized-url"

import { useDuelPresets } from "@/features/duels/hooks/use-duel-presets"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type PresetView = "tr" | "world"

/**
 * Popular duels: of the matches with the same role and card type, the six whose two sides' profiles are
 * viewed most. One click opens the duel.
 */
export function DuelPresets() {
  // Undefined is this hour's set, prefetched by the route; "shuffle" asks the server for a new random one.
  const [seed, setSeed] = useState<number | undefined>(undefined)
  const [selectedView, setSelectedView] = useState<PresetView>("tr")
  const { data } = useDuelPresets(seed)
  if (!data) return null

  // Like the home page's top 10: Türkiye by default in Turkish, the mixed list in English.
  const canSwitch = getLocale() === "tr" && data.tr.length > 0
  const view: PresetView = canSwitch ? selectedView : "world"
  const presets = data[view]
  if (presets.length === 0) return null

  const reshuffle = () => {
    trackFeatureOnce("duel_presets_shuffle")
    setSeed(Math.floor(Math.random() * 2 ** 31))
  }
  const pickView = (next: PresetView) => {
    trackFeatureOnce("duel_presets_view")
    setSelectedView(next)
  }

  return (
    <section
      className="mx-auto flex w-full max-w-240 flex-col gap-3"
      aria-labelledby="duel-presets-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="duel-presets-heading" className="text-base font-semibold">
          {m.duel_presets_title()}
        </h2>
        <div className="flex items-center gap-1">
          {canSwitch ? (
            <div
              role="group"
              aria-label={m.duel_presets_switch_label()}
              className="flex items-center"
            >
              <TextButton pressed={view === "tr"} onClick={() => pickView("tr")}>
                {m.home_top_tr()}
              </TextButton>
              <span aria-hidden className="text-muted-foreground">
                ·
              </span>
              <TextButton pressed={view === "world"} onClick={() => pickView("world")}>
                {m.home_top_world()}
              </TextButton>
              <span aria-hidden className="ps-1 text-muted-foreground">
                ·
              </span>
            </div>
          ) : null}
          <TextButton onClick={reshuffle}>
            <Shuffle aria-hidden className="size-3.5" />
            {m.duel_presets_shuffle()}
          </TextButton>
        </div>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        {presets.map((preset) => (
          <li key={`${preset.left.login}-${preset.right.login}`} className="flex">
            <PresetRow preset={preset} />
          </li>
        ))}
      </ul>
    </section>
  )
}

type TextButtonProps = {
  /** If given, it's a toggle button (`aria-pressed`). */
  pressed?: boolean
  onClick: () => void
  children: ReactNode
}

function TextButton({ pressed, onClick, children }: TextButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-6 items-center gap-1 rounded-sm px-1 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
        pressed ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground"
      )}
    >
      {children}
    </button>
  )
}

/** A match: two small cards in their rarity colors, face to face. On hover they step toward each other. */
function PresetRow({ preset: { left, right } }: { preset: DuelPreset }) {
  return (
    <Link
      to="/{-$lang}/vs/$left/$right"
      params={{ lang: getLangParam(), left: left.login, right: right.login }}
      aria-label={m.duel_presets_open({ left: left.name, right: right.name })}
      onClick={() =>
        trackEvent({ name: "duel_started", left: left.login, right: right.login, via: "preset" })
      }
      className="surface group grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 p-3.5 transition-colors outline-none hover:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <PresetCard player={left} className="group-hover:translate-x-1" />
      <span aria-hidden className="font-mono text-xs font-bold text-muted-foreground">
        VS
      </span>
      <PresetCard player={right} className="group-hover:-translate-x-1" />
    </Link>
  )
}

function PresetCard({ player, className }: { player: ListPlayer; className: string }) {
  return (
    <span
      aria-hidden
      data-rarity={player.rarity}
      className={cn(
        "scout-card flex min-w-0 rounded-xl p-1 transition-transform duration-300 ease-(--ease-out)",
        className
      )}
    >
      <span className="scout-card-inner flex w-full min-w-0 flex-col items-center gap-1 rounded-lg px-2 pt-4 pb-2">
        <img
          src={avatarSrc(player.avatarUrl, 48)}
          alt=""
          width={48}
          height={48}
          loading="lazy"
          className="size-12 rounded-full bg-muted"
        />
        {/* Name and score read as one block under the avatar; 11px fits most names whole on one line. */}
        <span className="flex w-full min-w-0 flex-col items-center">
          <span className="w-full truncate text-center text-[11px] leading-tight font-semibold">
            {fitCardName(player.name, "mini")}
          </span>
          {/* The rarity's own colour, as the score on the big card. */}
          <span className="scout-card-accent font-mono text-lg leading-tight font-bold tabular-nums">
            {player.ovr}
          </span>
        </span>
      </span>
    </span>
  )
}
