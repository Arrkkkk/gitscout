import { Link } from "@tanstack/react-router"
import { Sword, Swords } from "lucide-react"
import { cn } from "cn"

import type { SeasonReport } from "@/types/season.types"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"
import { percent } from "@/helpers/player-text"
import type { SeasonStorySlide as Slide } from "@/helpers/season/season-story"

import { RarityChip } from "@/components/shared/player/RarityChip"
import { SeasonHeadline } from "@/features/recaps/components/SeasonHeadline"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/recaps/components/SeasonStoryEyebrow"
import { SeasonStoryPart as Part } from "@/features/recaps/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/recaps/components/SeasonStoryScreen"
import { SeasonStoryTiltCard as TiltCard } from "@/features/recaps/components/SeasonStoryTiltCard"
import { step } from "@/features/recaps/helpers/season-story-step"
import * as m from "@/paraglide/messages.js"

type SeasonStoryRivalSlideProps = {
  slide: Extract<Slide, { kind: "rival" }>
  report: SeasonReport
  own: boolean
  still: boolean
  wide: boolean
}

export function SeasonStoryRivalSlide({
  slide,
  report,
  own,
  still,
  wide
}: SeasonStoryRivalSlideProps) {
  const { card } = report
  const lang = getLangParam()
  const { rival } = slide
  // The way into the duel between the two faces.
  const duel = still ? null : (
    <Link
      style={step(7)}
      to="/{-$lang}/vs/$left/$right"
      params={{ lang, left: card.login, right: rival.login }}
      className={cn(
        "season-story-action inline-flex h-12 w-fit items-center gap-2 self-center rounded-full bg-white px-6 font-bold text-black outline-none focus-visible:ring-4 focus-visible:ring-(--accent)/60",
        wide && "mt-6"
      )}
    >
      <Swords aria-hidden className="size-4" />
      {m.season_rival_duel()}
    </Link>
  )
  return (
    <Screen wide={wide}>
      <Part kind="lead">
        <Eyebrow index={0}>{m.season_story_rival_eyebrow()}</Eyebrow>
        <div style={step(1)} data-enter="reveal">
          <SeasonHeadline
            as="p"
            text={
              slide.local
                ? own
                  ? m.season_story_rival_title_local_own()
                  : m.season_story_rival_title_local_other()
                : own
                  ? m.season_story_rival_title_own()
                  : m.season_story_rival_title_other()
            }
            className="text-[clamp(2.5rem,13cqw,4.5rem)]"
          />
        </div>
      </Part>
      <Part kind="visual">
        <div
          style={step(2)}
          data-enter="none"
          className="grid grid-cols-[1fr_auto_1fr] items-start gap-3"
        >
          {/* The two sides come in from either edge and meet in the middle. */}
          <Face
            name={card.name}
            avatar={card.avatarUrl}
            ovr={card.ovr}
            rarity={card.rarity}
            side={-1}
          />
          {/* Once both faces have stopped, each side draws its sword and they clash in the middle. */}
          <span
            aria-hidden
            style={step(5)}
            data-enter="none"
            className="relative mt-[min(3.5rem,13cqw)] size-8 text-(--ink-soft)"
          >
            <Sword data-side="left" className="season-story-sword absolute inset-0 size-full" />
            <Sword data-side="right" className="season-story-sword absolute inset-0 size-full" />
            {/* After the clash the two blades give way to the crossed-swords icon, which draws them cleanly. */}
            <Swords className="season-story-swords absolute inset-0 size-full" />
          </span>
          <Face
            name={rival.name}
            avatar={rival.avatarUrl}
            ovr={rival.ovr}
            rarity={rival.rarity}
            side={1}
          />
        </div>
        {/* How alike the two write, as on the profile's similar cards; nothing about the scores, so the duel
            stays a surprise. */}
        {slide.match !== null ? (
          // Centred in the room between the faces and the duel button below.
          <div data-enter="none" className="flex min-h-0 flex-1 items-center justify-center py-1">
            <TiltCard idle="pulse" className="season-story-match self-center py-2">
              {/* One row with its caption inline, so the card stays short and clear of the duel button. */}
              <span className="flex items-center gap-3">
                <span className="season-share-headline text-[clamp(1.75rem,9cqw,2.5rem)] text-(--screen,var(--tier))">
                  {percent(Math.round(slide.match * 100))}
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="font-mono text-[11px] font-semibold tracking-widest text-white/60 uppercase">
                    {m.suggestion_match()}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-white/60">
                    {m.season_story_rival_match_text()}
                  </span>
                </span>
              </span>
            </TiltCard>
          </div>
        ) : null}
        {wide ? duel : null}
      </Part>
      {/* On a portrait screen the button takes the foot band, where every screen's last line sits. */}
      {!wide && duel ? <Part kind="tail">{duel}</Part> : null}
    </Screen>
  )
}

function Face({
  name,
  avatar,
  ovr,
  rarity,
  side
}: {
  name: string
  avatar: string
  ovr: number
  rarity: SeasonReport["card"]["rarity"]
  /** Which edge the face comes in from: -1 the left, 1 the right. */
  side: -1 | 1
}) {
  return (
    <div
      style={{ "--side": side }}
      data-enter="clash"
      className="flex min-w-0 flex-col items-center gap-1.5 text-center"
    >
      {/* The rating sits on the face's lower edge as a badge, so the pair stays short enough to leave room
          for the match card and the duel button on a short phone. */}
      <span className="relative mb-3 flex justify-center">
        {/* A border on a wrapper, not a ring: Safari's image export draws box-shadow rings shifted and clipped. */}
        <span className="-m-0.5 rounded-full border-2 border-(--tier)">
          <img
            src={avatarSrc(avatar, 288)}
            alt=""
            width={144}
            height={144}
            className="season-story-face block size-[min(8.5rem,32cqw)] rounded-full bg-white/10"
          />
        </span>
        <span className="absolute -bottom-3 left-1/2 -translate-x-1/2">
          <RarityChip ovr={ovr} rarity={rarity} />
        </span>
      </span>
      <span className="line-clamp-2 w-full text-lg leading-tight font-bold text-balance break-words">
        {name}
      </span>
    </div>
  )
}
