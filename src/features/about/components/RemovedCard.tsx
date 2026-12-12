import { UserX } from "lucide-react"

import * as m from "@/paraglide/messages.js"

const STAT_LABELS = [
  m.stat_short_act,
  m.stat_short_imp,
  m.stat_short_com,
  m.stat_short_rep,
  m.stat_short_con,
  m.stat_short_exp
] as const

/** Fragments falling off the card's crumbling bottom edge: position, size, drift and delay. */
const BITS = [
  { left: "14%", size: 8, dx: "-18px", dy: "70px", delay: "0s" },
  { left: "26%", size: 5, dx: "6px", dy: "90px", delay: "0.6s" },
  { left: "38%", size: 10, dx: "-8px", dy: "60px", delay: "1.4s" },
  { left: "50%", size: 6, dx: "14px", dy: "100px", delay: "0.3s" },
  { left: "61%", size: 9, dx: "22px", dy: "75px", delay: "2s" },
  { left: "72%", size: 5, dx: "-4px", dy: "95px", delay: "1.1s" },
  { left: "83%", size: 7, dx: "26px", dy: "65px", delay: "2.5s" },
  { left: "44%", size: 4, dx: "30px", dy: "110px", delay: "1.8s" }
] as const

/**
 * A silver card leaving its empty slot and crumbling away, shown next to the card removal note. It
 * mirrors the player card's look with the shared `scout-card` styles but stays decorative.
 */
export function RemovedCard() {
  return (
    <div
      aria-hidden
      data-rarity="silver"
      className="relative flex justify-center max-md:[zoom:0.8]"
    >
      {/* The card's old place on the leaderboard, left behind as a dashed outline. */}
      <div className="absolute top-0 left-1/2 h-120 w-80 -translate-x-1/2 rounded-[28px] border-2 border-dashed border-muted-foreground/30" />

      <div className="relative">
        <figure
          data-rarity="silver"
          className="removed-card scout-card relative flex h-120 w-80 shrink-0 flex-col overflow-hidden rounded-[28px] p-2"
        >
          <div className="scout-card-inner relative flex min-h-0 flex-1 flex-col rounded-[20px] px-5 pt-5 pb-4">
            <div className="scout-card-texture pointer-events-none absolute inset-0 rounded-[20px]" />

            <div className="relative flex items-start justify-between">
              <div className="flex flex-col">
                <span className="scout-card-accent font-mono text-6xl leading-none font-bold tracking-tighter tabular-nums">
                  0
                </span>
                <span className="mt-1.5 text-xs font-semibold tracking-widest uppercase">OFF</span>
              </div>
              <span className="scout-card-chip rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide uppercase">
                {m.removed_card_chip()}
              </span>
            </div>

            <div className="relative mt-3 flex h-38 justify-center">
              <div className="scout-card-avatar grid aspect-square h-full place-items-center rounded-full">
                <UserX className="scout-card-accent size-16" strokeWidth={1.5} />
              </div>
            </div>

            <div className="relative mt-4 flex flex-col items-center text-center">
              <p className="text-xl leading-tight font-semibold">{m.removed_card_name()}</p>
              <p className="scout-card-muted mt-1 text-xs">{m.removed_card_subtitle()}</p>
            </div>

            <div className="scout-card-rule relative mx-auto mt-4 w-full border-t" />

            <div className="relative mt-3 grid grid-cols-6 gap-x-1 gap-y-0.5 py-1">
              {STAT_LABELS.map((label, index) => (
                <span
                  key={index}
                  className="scout-card-muted text-center text-[10px] font-semibold tracking-wider line-through"
                >
                  {label()}
                </span>
              ))}
              {STAT_LABELS.map((_, index) => (
                <span
                  key={index}
                  className="scout-card-accent flex h-6 items-center justify-center font-mono text-xl leading-none font-bold"
                >
                  —
                </span>
              ))}
            </div>

            <div className="relative mt-auto flex items-center pt-3 text-[11px]">
              <span lang="en" className="scout-card-muted font-semibold tracking-wide uppercase">
                Gitscout
              </span>
            </div>
          </div>
        </figure>

        {/* Fragments start where the mask fades the card out. */}
        <div className="pointer-events-none absolute inset-x-0 top-[88%] translate-x-[18px]">
          {BITS.map((bit, index) => (
            <span
              key={index}
              className="removed-card-bit"
              style={{
                left: bit.left,
                width: bit.size,
                height: bit.size,
                "--dx": bit.dx,
                "--dy": bit.dy,
                "--delay": bit.delay
              }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
