import type { ReactNode } from "react"

import { Link } from "@tanstack/react-router"
import { Check, ChevronRight, X } from "lucide-react"

import type { PlayerDetail } from "@/types/player.types"

import { trackFeatureOnce } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import * as m from "@/paraglide/messages.js"

type ScoreIncludesProps = {
  player: Pick<PlayerDetail, "scoreSources">
}

function Item({ counted, children }: { counted: boolean; children: ReactNode }) {
  return (
    <li className="flex items-start gap-1.5">
      {counted ? (
        <Check aria-hidden className="mt-0.5 size-3.5 shrink-0 text-success" />
      ) : (
        <X aria-hidden className="mt-0.5 size-3.5 shrink-0 text-destructive" />
      )}
      <span>{children}</span>
    </li>
  )
}

/**
 * Answers the question people ask on seeing their rating: did my private and organization work count? One line
 * each, ticked or crossed and stacked so more can follow; the popover says what it meant for the rating. The
 * private count is never shown. Without the profile's numbers (sample data) nothing shows.
 */
export function ScoreIncludes({ player }: ScoreIncludesProps) {
  const sources = player.scoreSources
  if (!sources) return null
  const privateCounted = sources.private
  const orgCounted = sources.orgRepos > 0

  return (
    <Popover onOpenChange={(open) => (open ? trackFeatureOnce("score_includes_open") : undefined)}>
      <PopoverTrigger
        type="button"
        aria-label={m.score_includes_label()}
        className="flex items-start rounded-sm text-xs text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        {/* A dotted underline, the usual sign of a term with an explanation, replaces a separate info icon. */}
        <ul className="grid gap-1 text-start [&_span]:underline [&_span]:decoration-muted-foreground/40 [&_span]:decoration-dotted [&_span]:underline-offset-4">
          <Item counted={privateCounted}>
            {privateCounted ? m.score_includes_private() : m.score_includes_private_off()}
          </Item>
          <Item counted={orgCounted}>
            {orgCounted ? m.score_includes_org() : m.score_includes_org_off()}
          </Item>
        </ul>
      </PopoverTrigger>
      <PopoverContent align="center" className="w-72 p-3 text-xs leading-relaxed">
        <ul className="grid gap-2.5 text-pretty">
          <Item counted={privateCounted}>
            {privateCounted ? m.score_private_on() : m.score_private_off()}
            {privateCounted ? null : (
              <>
                <br />
                <Link
                  to="/{-$lang}/about"
                  params={{ lang: getLangParam() }}
                  hash="faq-low"
                  className="group/how mt-1 inline-flex items-center gap-0.5 font-medium text-foreground underline underline-offset-4"
                >
                  {m.score_private_how()}
                  <ChevronRight
                    aria-hidden
                    className="size-3.5 transition-transform group-hover/how:translate-x-0.5 motion-reduce:transition-none"
                  />
                </Link>
              </>
            )}
          </Item>
          <Item counted={orgCounted}>
            {orgCounted ? m.score_org_on({ count: sources.orgRepos }) : m.score_org_off()}
          </Item>
        </ul>
      </PopoverContent>
    </Popover>
  )
}
