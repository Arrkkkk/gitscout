import type { CSSProperties } from "react"

import { Link } from "@tanstack/react-router"
import { Play, Snowflake } from "lucide-react"

import { RECAP_YEAR } from "@/constants/recap.constants"

import { getLangParam } from "@/helpers/localized-url"

import { buttonVariants } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"

/** Fixed flakes, so the server and the browser draw the same snow: left %, size px, seconds, delay, drift px. */
const FLAKES = [
  [3, 2, 9, 4.4, 6],
  [8, 3, 7, 0, 8],
  [13, 2, 9, 3.5, -6],
  [19, 2, 10, 7.1, 4],
  [24, 3, 8, 1.2, 10],
  [30, 2, 9, 5.6, -4],
  [36, 2, 10, 5, -8],
  [42, 4, 9, 2.4, 6],
  [48, 2, 8, 0.6, -6],
  [55, 2, 8, 6.2, -10],
  [61, 3, 11, 0.8, 8],
  [67, 2, 9, 3.2, 4],
  [72, 2, 9, 4.1, -4],
  [78, 3, 10, 7.6, -6],
  [83, 3, 8, 2.9, 12],
  [89, 2, 10, 6.8, -8],
  [94, 3, 9, 1.7, 4],
  [98, 2, 8, 5.2, -6]
] as const

function flakeStyle([x, size, duration, delay, drift]: (typeof FLAKES)[number]): CSSProperties {
  return {
    "--x": `${x}%`,
    "--size": `${size}px`,
    "--duration": `${duration}s`,
    "--delay": `-${delay}s`,
    "--drift": `${drift}px`,
    "--alpha": size > 2 ? 0.5 : 0.3
  }
}

/** The card page's way into the year's recap: a short banner beside the card while December runs. */
export function RecapPreviewPanel({ login }: { login: string }) {
  return (
    <Link
      to="/{-$lang}/u/$username/recap"
      params={{ lang: getLangParam(), username: login }}
      state={{ recapFrom: "profile" }}
      className="group surface relative flex items-center gap-4 overflow-hidden p-4 outline-none hover:ring-primary/40 focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <span aria-hidden className="pointer-events-none absolute inset-0 text-foreground">
        {FLAKES.map((flake) => (
          <span key={flake[0]} className="recap-snow-flake" style={flakeStyle(flake)} />
        ))}
      </span>
      {/* A faint glow behind the icon that warms up on hover, so the banner reads as news. */}
      <span
        aria-hidden
        className="pointer-events-none absolute -start-12 -top-16 size-48 rounded-full bg-primary/15 blur-3xl transition-[background-color,scale] duration-500 group-hover:scale-125 group-hover:bg-primary/30"
      />
      <span className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
        <Snowflake aria-hidden className="size-5" />
      </span>
      <span className="relative flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-semibold">{m.card_recap_title({ year: RECAP_YEAR })}</span>
        <span className="hidden text-sm text-pretty text-muted-foreground sm:block">
          {m.card_recap_lead()}
        </span>
      </span>
      <span
        className={buttonVariants({
          size: "sm",
          className:
            "relative shrink-0 transition-transform group-hover:scale-105 motion-reduce:transition-none"
        })}
      >
        <Play aria-hidden className="fill-current" />
        {m.card_recap_watch()}
      </span>
    </Link>
  )
}
