import { cn } from "cn"

import type { Rarity } from "@/types/player.types"
import type { CardRequestSource } from "@/schemas/analytics.schema"

import { number } from "@/helpers/player-text"

import { AddPlayerForm } from "@/components/shared/AddPlayerForm"
import { CtaCardFan } from "@/components/shared/player/CtaCardFan"
import * as m from "@/paraglide/messages.js"

type GetYourCardProps = {
  /** The page it sits at the foot of, for the card request's analytics. */
  source: Extract<CardRequestSource, "duel">
  /** How many developers have a card, for the count line. */
  total: number
  /** Colours the count line, like the profile's box does with the viewed card. */
  rarity: Rarity
  /** Sizes the box to the sections around it. */
  className?: string
}

/**
 * The wide twin of the profile's get-your-card box (`ProfileCta`): the same dots, count line and card fan, laid
 * out side by side, and holding the form itself so a duel visitor makes their card without leaving the page.
 */
export function GetYourCard({ source, total, rarity, className }: GetYourCardProps) {
  return (
    <section
      aria-labelledby="get-your-card-heading"
      data-rarity={rarity}
      className={cn(
        "cta-band group relative isolate flex w-full items-center gap-8 overflow-hidden rounded-xl border p-5 sm:p-7",
        className
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex flex-col gap-1.5 max-sm:pe-20">
          <p className="font-mono text-xs font-medium text-(--tier)">
            {m.cta_band_count({ total: number(total) })}
          </p>
          <h2
            id="get-your-card-heading"
            className="font-display text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
          >
            {m.cta_title()}
          </h2>
        </div>
        <p className="-mt-1 text-sm text-balance text-muted-foreground">{m.cta_lead()}</p>
        <AddPlayerForm source={source} compact />
      </div>
      {/* On a phone the fan sits small in the corner, as on the profile; wider, it gets its own column. */}
      <CtaCardFan className="absolute top-5 right-9 sm:hidden" />
      <div className="relative hidden h-36 w-40 shrink-0 sm:block">
        <CtaCardFan className="absolute top-6 left-1/2 -translate-x-1/2 scale-[1.6]" />
      </div>
    </section>
  )
}
