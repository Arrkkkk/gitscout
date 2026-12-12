import { Link } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"
import { cn } from "cn"

import type { PlayerDetail } from "@/types/player.types"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"
import { number } from "@/helpers/player-text"

import { CtaCardFan } from "@/components/shared/player/CtaCardFan"
import { buttonVariants } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"

type ProfileCtaProps = {
  /** The profile being viewed: its rarity colours the count line and its ranking gives the player count. */
  player: Pick<PlayerDetail, "rarity" | "ranking">
}

// Still drawn as the box's button, but its `::after` stretches over the box so the whole box is the one link;
// the focus ring moves to the box, and the button answers the box's hover. No press scale: a transform would make
// the button the `::after`'s containing block, shrink the hit area mid-press and drop clicks outside the button.
const CTA_BUTTON_CLASS = cn(
  buttonVariants({ size: "sm" }),
  "mt-auto self-end group-hover:bg-primary/90 after:absolute after:inset-0 focus-visible:ring-0 active:scale-none motion-reduce:active:scale-none [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-(--ease-out) group-hover:[&_svg]:translate-x-0.5 motion-reduce:[&_svg]:transition-none"
)

/**
 * The "get your card" box at the foot of a profile: the home hero's dots, with a
 * small fan of unrevealed cards in every rarity. It sends the visitor to the home page's form rather than
 * holding one. Only visitors who aren't signed in see it. The duel page has a wide version holding the form, `GetYourCard`.
 */
export function ProfileCta({ player }: ProfileCtaProps) {
  const lang = getLangParam()

  return (
    <section
      aria-labelledby="get-your-card-heading"
      data-rarity={player.rarity}
      className="cta-band prompt-lift group relative isolate flex w-full flex-1 flex-col overflow-hidden rounded-xl border outline-offset-2 outline-ring has-[a:focus-visible]:outline-2"
    >
      <div className="flex flex-1 flex-col gap-4 p-5">
        {/* A small fan of unrevealed cards in the corner; the copy keeps clear of it. */}
        <CtaCardFan className="absolute top-5 right-9" />
        <div className="flex flex-col gap-1.5 pe-24">
          <p className="font-mono text-xs font-medium text-(--tier)">
            {m.cta_band_count({ total: number(player.ranking.total) })}
          </p>
          <h2
            id="get-your-card-heading"
            className="font-display text-2xl font-semibold tracking-tight"
          >
            {m.cta_title()}
          </h2>
        </div>
        <p className="-mt-1 text-sm text-balance text-muted-foreground">
          {m.prompt_your_card_lead()}
        </p>
        <Link
          to="/{-$lang}"
          params={{ lang }}
          // The home page's form reads this, so the card it makes counts as this box's.
          state={{ cardFrom: "profile" }}
          onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_get_card" })}
          className={CTA_BUTTON_CLASS}
        >
          {m.prompt_your_card_cta()}
          <ArrowRight aria-hidden />
        </Link>
      </div>
    </section>
  )
}
