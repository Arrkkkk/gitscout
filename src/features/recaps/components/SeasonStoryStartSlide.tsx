import type { ReactNode } from "react"

import { ArrowUpRight } from "lucide-react"
import { cn } from "cn"

import type { OutboundTarget } from "@/schemas/analytics.schema"

import viraStackIcon from "@/assets/brand/virastack-icon.svg"
import { trackEvent } from "@/lib/analytics"
import type { SeasonStorySlide as Slide } from "@/helpers/season/season-story"

import { SeasonHeadline } from "@/features/recaps/components/SeasonHeadline"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/recaps/components/SeasonStoryEyebrow"
import { SeasonStoryPart as Part } from "@/features/recaps/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/recaps/components/SeasonStoryScreen"
import { step } from "@/features/recaps/helpers/season-story-step"
import * as m from "@/paraglide/messages.js"

type SeasonStoryStartSlideProps = {
  slide: Extract<Slide, { kind: "start" }>
  still: boolean
}

/** From this many years on GitHub, the work is likely kept in private repos rather than just begun. */
const SEASONED_FROM = 2

/** Each step comes in this many entrance steps after the one before (100ms a step). */
const ITEM_STEPS = 2

const VIRASTACK_ACADEMY = "https://virastack.com/academy"
const VIRASTACK_GITHUB = "https://github.com/virastack"

/**
 * For a card with no public repos, where the story has no code to read: says so plainly, then three first
 * steps (a newcomer's, or a seasoned developer's whose work is private), and ViraStack, the site's sister
 * project, as a place to learn.
 */
export function SeasonStoryStartSlide({ slide, still }: SeasonStoryStartSlideProps) {
  const steps =
    slide.years >= SEASONED_FROM
      ? [
          [m.season_story_start_seasoned_1_title(), m.season_story_start_seasoned_1_text()],
          [m.season_story_start_seasoned_2_title(), m.season_story_start_seasoned_2_text()],
          [m.season_story_start_seasoned_3_title(), m.season_story_start_seasoned_3_text()]
        ]
      : [
          [m.season_story_start_new_1_title(), m.season_story_start_new_1_text()],
          [m.season_story_start_new_2_title(), m.season_story_start_new_2_text()],
          [m.season_story_start_new_3_title(), m.season_story_start_new_3_text()]
        ]
  const afterSteps = 3 + steps.length * ITEM_STEPS
  return (
    <Screen wide={false}>
      <Part kind="lead" alone>
        <Eyebrow index={0}>{m.season_story_start_eyebrow()}</Eyebrow>
        <div style={step(1)} data-enter="reveal">
          <SeasonHeadline
            as="p"
            text={m.season_story_start_title()}
            className="text-[clamp(2rem,10cqw,3.25rem)]"
          />
        </div>
        <p style={step(2)} className="max-w-[34ch] text-base text-pretty text-(--ink-soft)">
          {m.season_story_start_text()}
        </p>
        <ol data-enter="none" className="flex flex-col gap-1.5">
          {steps.map(([title, text], index) => (
            <li
              key={title}
              style={step(3 + index * ITEM_STEPS)}
              data-enter="left"
              className="season-story-note flex items-start gap-3 rounded-2xl px-3.5 py-2.5"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-(--accent) font-mono text-sm font-bold text-black">
                {index + 1}
              </span>
              <span className="flex min-w-0 flex-col gap-0.5 leading-snug">
                <span className="text-sm font-bold text-pretty">{title}</span>
                <span className="text-xs text-pretty text-white/60">{text}</span>
              </span>
            </li>
          ))}
        </ol>
        <ViraStack index={afterSteps} still={still} />
      </Part>
    </Screen>
  )
}

/** ViraStack, labelled as the site's own sister project, with its Academy and its GitHub organisation. */
function ViraStack({ index, still }: { index: number; still: boolean }) {
  return (
    <div
      style={step(index)}
      data-enter="pop"
      className="season-story-note mt-1 flex flex-col gap-2.5 rounded-2xl p-3.5"
    >
      <div className="flex items-center gap-3">
        <img src={viraStackIcon} alt="" width={36} height={36} className="size-9 shrink-0" />
        <div className="flex min-w-0 flex-col">
          <span className="font-mono text-[10px] font-semibold tracking-widest text-white/50 uppercase">
            {m.season_story_start_virastack_tag()}
          </span>
          <span className="text-base font-bold">ViraStack</span>
        </div>
      </div>
      <p className="text-xs leading-snug text-pretty text-white/70">
        {m.season_story_start_virastack_text()}
      </p>
      <div className="flex flex-wrap gap-2">
        <ViraLink href={VIRASTACK_ACADEMY} target="virastack_academy" still={still} primary>
          {m.season_story_start_virastack_academy()}
        </ViraLink>
        <ViraLink href={VIRASTACK_GITHUB} target="virastack" still={still}>
          {m.season_story_start_virastack_github()}
        </ViraLink>
      </div>
    </div>
  )
}

/** A ViraStack link: a button in the live story, its address as plain text on a saved picture. */
function ViraLink({
  href,
  target,
  still,
  primary,
  children
}: {
  href: string
  target: Extract<OutboundTarget, "virastack" | "virastack_academy">
  still: boolean
  primary?: boolean
  children: ReactNode
}) {
  const look = cn(
    "inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-bold",
    primary ? "bg-[#00baa6] text-black" : "bg-white/10 text-white"
  )
  if (still) {
    return <span className={look}>{href.replace(/^https:\/\//, "")}</span>
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      onClick={() => trackEvent({ name: "outbound_clicked", target, placement: "recap" })}
      className={cn(look, "outline-none focus-visible:ring-2 focus-visible:ring-white/70")}
    >
      {children}
      <ArrowUpRight aria-hidden className="size-3.5" />
    </a>
  )
}
