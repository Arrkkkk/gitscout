import { useQuery } from "@tanstack/react-query"
import { ArrowRight, Star } from "lucide-react"
import { cn } from "cn"

import type { SeasonReport } from "@/types/season.types"
import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"
import { avatarSrc } from "@/helpers/avatar-src"

import { Bmc } from "@/components/ui/svgs/bmc"
import { SeasonHeadline } from "@/features/recaps/components/SeasonHeadline"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/recaps/components/SeasonStoryEyebrow"
import { SeasonStoryPart as Part } from "@/features/recaps/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/recaps/components/SeasonStoryScreen"
import { SeasonStoryTiltCard as TiltCard } from "@/features/recaps/components/SeasonStoryTiltCard"
import { step } from "@/features/recaps/helpers/season-story-step"
import { repoStarsQueryOptions } from "@/api/repo-stars.queries"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/**
 * The screen before the summary: a short ask for a star on the project's GitHub, then a coffee link. A
 * small card beside the star says the summary is still to come, so the question doesn't read as
 * the story's end. The live story only; a saved copy shows the repo's address instead of buttons.
 */
export function SeasonStorySupportSlide({
  report,
  still
}: {
  report: SeasonReport
  still: boolean
}) {
  const { data: stars } = useQuery(repoStarsQueryOptions())
  const count = typeof stars === "number" ? stars.toLocaleString(getLocale()) : null

  return (
    <Screen wide={false}>
      <Part kind="lead" alone className="justify-center">
        {/* The up-next card shares the star's row, so on a short screen it can't drift over the words. */}
        <div data-enter="none" className="mb-2 flex items-center justify-between gap-3">
          <div
            style={step(0)}
            data-enter="pop"
            className="relative flex size-20 shrink-0 items-center justify-center rounded-3xl bg-white/10 ring-1 ring-white/15"
          >
            <span aria-hidden className="absolute inset-0 rounded-3xl bg-github-star/25 blur-2xl" />
            <Star aria-hidden className="relative size-10 fill-github-star text-github-star" />
          </div>
          <UpNext report={report} />
        </div>
        <Eyebrow index={1}>{m.season_story_support_eyebrow()}</Eyebrow>
        <div style={step(2)} data-enter="reveal">
          <SeasonHeadline
            as="p"
            text={m.season_story_support_title()}
            className="text-[clamp(2.25rem,12cqw,3.75rem)]"
          />
        </div>
        <p style={step(3)} className="max-w-[30ch] text-base text-pretty text-(--ink-soft)">
          {m.season_story_support_text()}
        </p>
        <div data-enter="none" className="mt-3 flex flex-col items-start gap-3">
          {still ? (
            <span style={step(4)} className="font-mono text-sm text-(--ink-soft)">
              {siteConfig.links.github.replace(/^https:\/\//, "")}
            </span>
          ) : (
            <>
              <a
                style={step(4)}
                data-enter="pop"
                href={siteConfig.links.github}
                target="_blank"
                rel="noreferrer"
                onClick={() =>
                  trackEvent({ name: "github_star_clicked", placement: "recap_story" })
                }
                className={cn(
                  "inline-flex h-12 items-center gap-2.5 rounded-full bg-white pr-2 pl-5 text-base font-bold text-black",
                  "outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                )}
              >
                <Star aria-hidden className="size-4.5 fill-github-star text-github-star" />
                {m.season_story_support_star()}
                <span
                  className={cn(
                    "min-w-[2ch] rounded-full bg-black/10 px-2.5 py-1 font-mono text-sm tabular-nums",
                    count === null && "invisible"
                  )}
                >
                  {count ?? "00"}
                </span>
                <span className="sr-only"> {m.new_tab()}</span>
              </a>
              {/* The coffee comes a beat after the star, so the two asks don't land at once. */}
              <a
                style={step(COFFEE_STEP)}
                data-enter="pop"
                href={siteConfig.links.buyMeACoffee}
                target="_blank"
                rel="noreferrer"
                onClick={() =>
                  trackEvent({
                    name: "outbound_clicked",
                    target: "sponsor",
                    placement: "recap_story"
                  })
                }
                className="inline-flex h-9 items-center gap-2 rounded-full bg-[#ffdd00] px-4 text-sm font-bold text-[#0d0c22] outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              >
                <Bmc aria-hidden className="h-3.5 w-auto" />
                {m.season_story_support_coffee()}
                <span className="sr-only"> {m.new_tab()}</span>
              </a>
            </>
          )}
        </div>
      </Part>
    </Screen>
  )
}

/** The coffee link's entrance step (100ms a step): right after the star button. */
const COFFEE_STEP = 6

/** When the up-next card rises, after the star and the coffee have both come in. */
const UP_NEXT_DELAY_MS = 2000

/** The summary still ahead: the player's face and rating on a small tilted card beside the star. */
function UpNext({ report }: { report: SeasonReport }) {
  const { card } = report
  return (
    <TiltCard
      label={m.season_story_support_next()}
      tilt="right"
      align="end"
      delay={UP_NEXT_DELAY_MS}
      idle="float"
      className="min-w-0"
    >
      <span className="flex items-center gap-2.5">
        {/* A border on a wrapper, not a ring: Safari's image export draws box-shadow rings shifted and clipped. */}
        <span className="-m-0.5 shrink-0 rounded-full border-2 border-(--tier)">
          <img
            src={avatarSrc(card.avatarUrl, 40)}
            alt=""
            width={40}
            height={40}
            className="block size-10 rounded-full bg-white/10"
          />
        </span>
        <span className="flex flex-col leading-tight">
          <span className="season-share-headline text-2xl text-(--tier)">{card.ovr}</span>
          <span className="text-xs font-semibold whitespace-nowrap text-white/70">
            {m.season_story_support_next_text()}
          </span>
        </span>
        <ArrowRight aria-hidden className="size-4 text-white/60" />
      </span>
    </TiltCard>
  )
}
