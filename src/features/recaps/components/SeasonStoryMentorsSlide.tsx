import { Link } from "@tanstack/react-router"
import { ArrowUpRight } from "lucide-react"
import { cn } from "cn"

import type { StatKey } from "@/types/player.types"
import { COUNTRY_FLAG_URLS } from "@/constants/country-flag.constants"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"
import { countryName, playerCountry } from "@/helpers/player-country"
import { statLabel } from "@/helpers/player-text"
import type { SeasonMentor } from "@/helpers/season/season-mentors"
import type { SeasonStorySlide as Slide } from "@/helpers/season/season-story"

import { FlagImage } from "@/components/shared/FlagImage"
import { LanguageIcon } from "@/components/shared/icons/LanguageIcon"
import { RarityChip } from "@/components/shared/player/RarityChip"
import { SeasonHeadline } from "@/features/recaps/components/SeasonHeadline"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/recaps/components/SeasonStoryEyebrow"
import { SeasonStoryPart as Part } from "@/features/recaps/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/recaps/components/SeasonStoryScreen"
import { step } from "@/features/recaps/helpers/season-story-step"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type SeasonStoryMentorsSlideProps = {
  slide: Extract<Slide, { kind: "mentors" }>
  own: boolean
  still: boolean
  wide: boolean
}

/** Each mentor comes in this many entrance steps after the one before (100ms a step). */
const ITEM_STEPS = 2

/**
 * Developers in the same field to follow, the closest match first, each with why they were picked: the
 * languages both write, and the strengths they share or, for a gold card, their scores in its gaps. In the live story each one
 * opens their card.
 */
export function SeasonStoryMentorsSlide({ slide, own, still, wide }: SeasonStoryMentorsSlideProps) {
  const list = new Intl.ListFormat(getLocale(), { type: "conjunction" })
  const gapNames = list.format(slide.gaps.map(({ stat }) => statLabel(stat)))
  // "Saygınlık (50) ve Topluluk (63)": the card's own scores, the reason for these names.
  const gapScores = list.format(
    slide.gaps.map(({ stat, value }) => `${statLabel(stat)} (${value})`)
  )
  const gapped = slide.gaps.length > 0
  return (
    <Screen wide={false} free={wide} className={wide ? "mx-auto w-[min(100%,40rem)]" : undefined}>
      <Part kind="lead" alone>
        <Eyebrow index={0}>
          {own ? m.season_story_mentors_eyebrow_own() : m.season_story_mentors_eyebrow_other()}
        </Eyebrow>
        <div style={step(1)} data-enter="reveal">
          <SeasonHeadline
            as="p"
            text={
              gapped
                ? m.season_story_mentors_gaps_title({ stats: gapNames })
                : m.season_story_mentors_title()
            }
            className="text-[clamp(2.25rem,12cqw,3.75rem)]"
          />
        </div>
        <p style={step(2)} className="max-w-[34ch] text-base text-pretty text-(--ink-soft)">
          {/* Why these names: the card is strong, these stats aren't; so people good at all of them. */}
          {gapped
            ? own
              ? m.season_story_mentors_gaps_text_own({ gaps: gapScores })
              : m.season_story_mentors_gaps_text_other({ gaps: gapScores })
            : own
              ? m.season_story_mentors_text_own()
              : m.season_story_mentors_text_other()}
        </p>
        <ul data-enter="none" className={cn("mt-1 flex flex-col gap-1.5", wide && "my-auto")}>
          {slide.mentors.map((mentor, index) => (
            <li key={mentor.player.login} style={step(3 + index * ITEM_STEPS)} data-enter="left">
              <Mentor mentor={mentor} gaps={slide.gaps} own={own} still={still} />
            </li>
          ))}
        </ul>
      </Part>
    </Screen>
  )
}

/**
 * One mentor on a solid panel: the photo with their rating, the name with their country's flag, the languages
 * both write, and a line on the strengths they share.
 */
function Mentor({
  mentor,
  gaps,
  own,
  still
}: {
  mentor: SeasonMentor
  gaps: { stat: StatKey; value: number }[]
  own: boolean
  still: boolean
}) {
  const { player } = mentor
  const country = playerCountry(player)
  const strengths = new Intl.ListFormat(getLocale(), { type: "conjunction" }).format(
    mentor.sharedStrengths.map((key) => statLabel(key))
  )
  const body = (
    <>
      <span className="relative shrink-0">
        <img
          src={avatarSrc(player.avatarUrl, 96)}
          alt=""
          width={48}
          height={48}
          crossOrigin="anonymous"
          className="size-12 rounded-xl bg-white/10 object-cover"
        />
        <span className="absolute -right-1.5 -bottom-1.5">
          <RarityChip ovr={player.ovr} rarity={player.rarity} size="sm" />
        </span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-[15px] font-bold">{player.name}</span>
          {country ? (
            <FlagImage
              src={COUNTRY_FLAG_URLS[country]}
              label={countryName(country)}
              loading="eager"
              className="h-3 w-auto shrink-0 rounded-[2px]"
            />
          ) : null}
        </span>
        {/* One line however many languages, so five rows still fit a phone's frame. */}
        <span className="flex min-w-0 gap-1 overflow-hidden">
          {mentor.shared.map((language) => (
            <span
              key={language}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap text-white/80"
            >
              <LanguageIcon name={language} loading="eager" className="size-3 text-[7px]" />
              {language}
            </span>
          ))}
        </span>
        {gaps.length > 0 ? (
          // What they were picked for: their scores in the stats the player is working on.
          <span className="truncate text-xs text-white/55">
            {gaps.map(({ stat }) => `${statLabel(stat)} ${player.stats[stat].value}`).join(" · ")}
          </span>
        ) : mentor.sharedStrengths.length > 0 ? (
          <span className="line-clamp-2 text-xs leading-snug text-white/55">
            {own
              ? m.season_story_mentors_strengths_own({ stats: strengths })
              : m.season_story_mentors_strengths_other({ stats: strengths })}
          </span>
        ) : null}
      </span>
    </>
  )
  const panel = "season-story-note flex items-center gap-3 rounded-2xl py-2 pr-3 pl-2.5"
  if (still) return <div className={panel}>{body}</div>
  return (
    <Link
      to="/{-$lang}/u/$username"
      params={{ lang: getLangParam(), username: player.login }}
      target="_blank"
      className={cn(
        panel,
        "group outline-none focus-visible:ring-2 focus-visible:ring-(--accent)/70"
      )}
    >
      {body}
      <ArrowUpRight
        aria-hidden
        className="size-4 shrink-0 text-white/40 transition-colors group-hover:text-white"
      />
    </Link>
  )
}
