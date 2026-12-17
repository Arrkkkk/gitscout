import type { CSSProperties, ReactNode, Ref } from "react"

import { cn } from "cn"

import type { CardOccasion } from "@/types/card-preview.types"
import type { ListPlayer } from "@/types/player.types"
import { BADGE_SIGNATURE } from "@/constants/badge.constants"
import { CARD_OCCASIONS } from "@/constants/card-occasion.constants"
import { COUNTRY_FLAG_URLS, FLAG_CLASS } from "@/constants/country-flag.constants"
import { STAT_ORDER } from "@/constants/scoring.constants"
import { TEAM_THEMES } from "@/constants/team-theme.constants"
import { TEAMS } from "@/constants/team.constants"
import type { Team } from "@/constants/team.constants"

import { avatarSrc } from "@/helpers/avatar-src"
import { fitCardName } from "@/helpers/card/card-name"
import { creatorCardFor, creatorCardVars, isCreatorId } from "@/helpers/card/creator-card"
import { countryName, playerCountry } from "@/helpers/player-country"
import { rarityLabel, statShort, titleText } from "@/helpers/player-text"

import { FlagImage } from "@/components/shared/FlagImage"
import { BirthdayDecorations } from "@/components/shared/icons/BirthdayDecorations"
import { CreatorDecorations } from "@/components/shared/icons/CreatorDecorations"
import { GithubStarDecorations } from "@/components/shared/icons/GithubStarDecorations"
import { GitscoutMark } from "@/components/shared/icons/GitscoutMark"
import { HalloweenDecorations } from "@/components/shared/icons/HalloweenDecorations"
import { NewYearDecorations } from "@/components/shared/icons/NewYearDecorations"
import { ProgrammersDayDecorations } from "@/components/shared/icons/ProgrammersDayDecorations"
import { RepublicDayDecorations } from "@/components/shared/icons/RepublicDayDecorations"
import { TeamCrest } from "@/components/shared/icons/TeamCrest"
import { TeamDecorations } from "@/components/shared/icons/TeamDecorations"
import { VerifiedMark } from "@/components/shared/icons/VerifiedMark"
import { WomensDayDecorations } from "@/components/shared/icons/WomensDayDecorations"
import { LegoCard } from "@/components/shared/player/LegoCard"
import { PixelCard } from "@/components/shared/player/PixelCard"
import * as m from "@/paraglide/messages.js"

type PlayerCardProps = {
  player: ListPlayer
  ref?: Ref<HTMLElement>
  /**
   * Celebration face: the special day's label instead of the card type label, its own theme and ornaments, and
   * a celebration line instead of the title. Does not change the score; the caller supplies the birthday card's 100.
   */
  occasion?: CardOccasion
  /**
   * The card as its rarity draws it, without the Hall of Fame face a creator's card otherwise wears, for pictures
   * that should still be true if that honour changes (the year recap).
   */
  plain?: boolean
  /** Keeps the stat row's space but leaves it blank, for an old card whose stats weren't stored. */
  statsHidden?: boolean
}

/** Ornaments scattered over the empty areas of celebration cards. Team cards have a crest watermark instead. */
const DECORATIONS: Partial<Record<CardOccasion, () => ReactNode>> = {
  birthday: BirthdayDecorations,
  "womens-day": WomensDayDecorations,
  "programmers-day": ProgrammersDayDecorations,
  "republic-day": RepublicDayDecorations,
  halloween: HalloweenDecorations,
  "new-year": NewYearDecorations,
  "github-star": GithubStarDecorations
}

/** Team card colors are written to the card's CSS variables; the theme is set up with `[data-team]` in the stylesheet. */
function teamStyle(team: Team): CSSProperties {
  const theme = TEAM_THEMES[team]
  return {
    "--bg-1": theme.bg[0],
    "--bg-2": theme.bg[1],
    "--team-1": theme.stripes[0],
    "--team-2": theme.stripes[1],
    "--frame-1": theme.stripes[1],
    "--frame-2": theme.stripes[0],
    "--card-accent": theme.accent,
    "--card-line": theme.line
  }
}

/** Keep i/İ correct when uppercasing: English rules unless there are Turkish characters. */
const TURKISH_CHARS = /[çğıöşüÇĞİÖŞÜ]/

export function PlayerCard({ player, ref, occasion, plain, statsHidden }: PlayerCardProps) {
  // The style cards redraw the whole card, so they take over before any of the frame below.
  if (occasion === "pixel") return <PixelCard player={player} ref={ref} />
  if (occasion === "lego") return <LegoCard player={player} ref={ref} />
  const effectiveOccasion = occasion ?? (plain ? undefined : creatorCardFor(player.login))
  const special = effectiveOccasion ? CARD_OCCASIONS[effectiveOccasion] : undefined
  const Decorations = effectiveOccasion ? DECORATIONS[effectiveOccasion] : undefined
  const country = playerCountry(player)
  const creator =
    effectiveOccasion && isCreatorId(effectiveOccasion) ? effectiveOccasion : undefined
  const team = creator ? undefined : TEAMS.find((item) => item === effectiveOccasion)

  return (
    <figure
      ref={ref}
      data-rarity={player.rarity}
      data-occasion={effectiveOccasion}
      data-creator={creator}
      data-team={team}
      data-team-tone={team ? TEAM_THEMES[team].tone : undefined}
      style={creator ? creatorCardVars(creator) : team ? teamStyle(team) : undefined}
      className="scout-card relative flex h-120 w-80 shrink-0 flex-col overflow-hidden rounded-[28px] p-2 max-[351px]:[zoom:0.9]"
    >
      <figcaption className="sr-only">
        {m.card_caption({
          name: player.name,
          ovr: player.ovr,
          position: player.position,
          title: titleText(player.title)
        })}
      </figcaption>

      {/* Finish on the frame (the Icon card's foil); the face sits above it. */}
      <div
        aria-hidden
        className="scout-card-foil pointer-events-none absolute inset-0 rounded-[28px]"
      />

      {/* Inner frame: outer radius = inner radius (20px) + padding (8px). */}
      <div className="scout-card-inner relative flex min-h-0 flex-1 flex-col rounded-[20px] px-5 pt-5 pb-4">
        <div
          aria-hidden
          className="scout-card-texture pointer-events-none absolute inset-0 rounded-[20px]"
        />
        {/* Rarity finish on the face: brushed silver, the Icon card's foil. Under the text. */}
        <div
          aria-hidden
          className="scout-card-finish pointer-events-none absolute inset-0 rounded-[20px]"
        />
        {Decorations ? <Decorations /> : null}
        {creator ? <CreatorDecorations creator={creator} /> : null}
        {team ? <TeamDecorations team={team} /> : null}

        <div className="relative flex items-start justify-between">
          {/* The card has a fixed height: if the flag joins the flow the bottom row overflows. It sits in the gap at the avatar's curved corner. */}
          <div className="relative flex flex-col">
            <span className="scout-card-accent font-mono text-6xl leading-none font-bold tracking-tighter tabular-nums">
              {player.ovr}
            </span>
            <span lang="en" className="mt-1.5 text-xs font-semibold tracking-widest uppercase">
              {player.position}
            </span>
            {/* The Republic Day card is already in the flag's colors; no separate flag is shown. */}
            {country && effectiveOccasion !== "republic-day" ? (
              // Eager: the card is also captured off screen, where a lazy flag may never load.
              <FlagImage
                src={COUNTRY_FLAG_URLS[country]}
                label={countryName(country)}
                title={countryName(country)}
                loading="eager"
                className={cn(FLAG_CLASS, "absolute top-full left-0 mt-2 h-5")}
              />
            ) : null}
          </div>
          {/* On a team card the crest replaces the label; the club name reaches screen readers as alt text. */}
          {team && special ? (
            <TeamCrest
              team={team}
              alt={special.chip()}
              className="card-float-in size-16 shrink-0 drop-shadow-[0_2px_6px_rgb(0_0_0/0.35)]"
            />
          ) : special ? (
            // The GitHub Star and Hall of Fame labels are English/proper nouns; prevent Turkish "İ" uppercasing.
            <span
              lang={effectiveOccasion === "github-star" || creator ? "en" : undefined}
              className="scout-card-chip inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide uppercase"
            >
              <special.icon aria-hidden className="size-3.5" />
              {special.chip()}
            </span>
          ) : (
            // The frame's colour shows the rarity; a printed "Bronze" or "Silver" put people off sharing.
            <span className="sr-only">{rarityLabel(player.rarity)}</span>
          )}
        </div>

        {/* One portrait size on every card (144px photo inside its ring): names stay on one line. */}
        <div className="relative mt-3 flex h-38.5 shrink-0 justify-center">
          <img
            src={avatarSrc(player.avatarUrl, 152)}
            alt={m.avatar_alt({ name: player.name })}
            crossOrigin="anonymous"
            width={152}
            height={152}
            className="scout-card-portrait aspect-square h-full w-auto rounded-full object-cover"
          />
        </div>

        <div className="relative mt-4 flex flex-col items-center text-center">
          <div className="flex items-center justify-center gap-1.5 text-xl leading-tight">
            <p
              lang={TURKISH_CHARS.test(player.name) ? "tr" : "en"}
              className="truncate font-semibold"
            >
              {fitCardName(player.name, "full")}
            </p>
            {player.verified ? (
              <VerifiedMark size={18} color="var(--card-verified)" label={m.verified_label()} />
            ) : null}
          </div>
          {/* The username sits right under the name: it is what the verified seal vouches for. */}
          <p className="scout-card-muted mt-1 max-w-52 truncate font-mono text-xs">
            @{player.login}
          </p>
          {/* A celebration card says why it is special under the username; the title keeps its band. */}
          {special ? (
            <p className="scout-card-accent mt-1 truncate text-xs font-semibold">
              {special.wish()}
            </p>
          ) : null}
        </div>

        <div aria-hidden className="scout-card-rule relative mx-auto mt-4 w-full border-t" />

        {/* Hidden rather than removed, so a card without its stats keeps the same height as the one beside it. */}
        <dl
          aria-hidden={statsHidden || undefined}
          className={cn("relative mt-3 grid grid-cols-6 gap-1", statsHidden && "invisible")}
        >
          {STAT_ORDER.map((key) => {
            const stat = player.stats[key]
            return (
              <div key={key} className="flex flex-col items-center gap-0.5 py-1">
                <dt className="scout-card-muted text-[10px] font-semibold tracking-wider">
                  {statShort(key)}
                </dt>
                <dd className="font-mono text-xl leading-none font-bold tabular-nums">
                  {stat.value}
                </dd>
              </div>
            )
          })}
        </dl>

        {/*
         * Nameplate band, the same on the site, downloads, README and previews: the title (or the
         * celebration's wish) on the left, the site's address on the right.
         */}
        {/* At 11px the longest title (27 characters in English) still fits next to the address. */}
        <div className="relative mt-auto flex items-center justify-between gap-3 pt-3 text-[11px]">
          <span className="truncate font-medium">{titleText(player.title)}</span>
          <span className="scout-card-muted inline-flex shrink-0 items-center gap-1 font-semibold tracking-wide">
            <GitscoutMark className="size-3" />
            {BADGE_SIGNATURE}
          </span>
        </div>
        {/* Light that follows the pointer on showcase cards; hidden at rest and in downloads. */}
        <div
          aria-hidden
          className="scout-card-glare pointer-events-none absolute inset-0 rounded-[20px]"
        />
      </div>
    </figure>
  )
}
