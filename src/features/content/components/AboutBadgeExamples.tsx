import type { ReactNode } from "react"

import { FileText } from "lucide-react"

import type { BadgeLocale } from "@/schemas/badge.schema"

import { sampleListPlayers } from "@/helpers/sample-data"
import { playerBadgeSize, playerBadgeSvg, svgDataUri } from "@/helpers/scoring/player-badge"

import { BadgeCardPreview } from "@/components/shared/BadgeCardPreview"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/** Preview widths: smaller than the README sizes so all three fit side by side in the text column. */
const MEDIUM_WIDTH = 176
const FULL_WIDTH = 200

/** The made-up Gold player; a real person's card here would need a request and their consent. */
const EXAMPLE_LOGIN = "sample-gold"

function Example({ label, hint, children }: { label: string; hint: string; children: ReactNode }) {
  return (
    <figure className="flex flex-col items-center gap-3">
      <div className="flex min-h-5 items-end">{children}</div>
      <figcaption className="flex flex-col items-center gap-0.5 text-center">
        <span className="text-sm font-semibold">{label}</span>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </figcaption>
    </figure>
  )
}

/** The three README badge sizes, drawn in the browser from sample data like the share dialog's preview. */
export function AboutBadgeExamples() {
  const player = sampleListPlayers().find((item) => item.login === EXAMPLE_LOGIN)
  if (!player) return null
  const locale: BadgeLocale = getLocale()

  return (
    <div className="overflow-hidden rounded-lg border bg-background">
      <div className="flex items-center gap-1.5 border-b bg-muted/50 px-3 py-2 font-mono text-xs text-muted-foreground">
        <FileText aria-hidden className="size-3.5" />
        README.md
      </div>
      <div className="flex flex-wrap items-end justify-center gap-x-10 gap-y-8 bg-[radial-gradient(color-mix(in_srgb,var(--foreground)_12%,transparent)_1px,transparent_1.2px)] bg-size-[14px_14px] px-4 py-8">
        <Example label={m.readme_size_mini()} hint={m.about_badge_mini()}>
          <img
            src={svgDataUri(playerBadgeSvg({ ovr: player.ovr, rarity: player.rarity, locale }))}
            alt={m.about_badge_example({ ovr: player.ovr })}
            {...playerBadgeSize({ ovr: player.ovr, rarity: player.rarity, locale })}
            className="h-5 w-auto drop-shadow-sm"
          />
        </Example>
        <Example label={m.readme_size_medium()} hint={m.about_badge_medium()}>
          <BadgeCardPreview player={player} size="medium" locale={locale} width={MEDIUM_WIDTH} />
        </Example>
        <Example label={m.readme_size_full()} hint={m.about_badge_full()}>
          <BadgeCardPreview player={player} size="full" locale={locale} width={FULL_WIDTH} />
        </Example>
      </div>
    </div>
  )
}
