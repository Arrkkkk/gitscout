import { Link } from "@tanstack/react-router"
import { Star } from "lucide-react"
import { cn } from "cn"

import type { ListPlayer } from "@/types/player.types"
import { COUNTRY_FLAG_URLS, FLAG_CLASS } from "@/constants/country-flag.constants"

import { avatarSrc } from "@/helpers/avatar-src"
import { fitCardName } from "@/helpers/card/card-name"
import { creatorCardFor, creatorCardVars, creatorHonorWish } from "@/helpers/card/creator-card"
import { isGithubStar } from "@/helpers/github-star"
import { getLangParam } from "@/helpers/localized-url"
import { countryName, playerCountry } from "@/helpers/player-country"

import { FlagImage } from "@/components/shared/FlagImage"
import { CreatorIcon } from "@/components/shared/icons/CreatorIcon"
import { VerifiedMark } from "@/components/shared/icons/VerifiedMark"
import * as m from "@/paraglide/messages.js"

const CORNER_BADGE_CLASS =
  "flex size-4 items-center justify-center rounded-full bg-black/75 ring-1 ring-white/30"

type MiniPlayerCardProps = {
  player: ListPlayer
  /** Off where every card shares a country, such as a country page: the same flag on each adds nothing. */
  showFlag?: boolean
}

/** A small card linking to a profile, used by the card strips. */
export function MiniPlayerCard({ player, showFlag = true }: MiniPlayerCardProps) {
  const country = showFlag ? playerCountry(player) : undefined
  const creator = creatorCardFor(player.login)
  return (
    <Link
      to="/{-$lang}/u/$username"
      params={{ lang: getLangParam(), username: player.login }}
      aria-label={m.duel_open_card({ name: player.name })}
      data-rarity={player.rarity}
      data-creator={creator}
      style={creator ? creatorCardVars(creator) : undefined}
      className="scout-card card-lift flex rounded-xl p-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <span className="scout-card-inner relative flex w-full flex-col items-center gap-1 rounded-lg px-2 pt-4 pb-2">
        {/* Avatar stays centered; the flag sits top left, the verified mark and GitHub Star badge top right, in the corner gaps so they do not push the flow. */}
        {country ? (
          <FlagImage
            src={COUNTRY_FLAG_URLS[country]}
            label={countryName(country)}
            title={countryName(country)}
            className={cn(FLAG_CLASS, "absolute top-2 left-2 h-3")}
          />
        ) : null}
        {/* Verified sits left of the creator or GitHub Star badge, so neither hides the other. */}
        {player.verified || creator || isGithubStar(player.login) ? (
          <span className="absolute top-1.5 right-1.5 flex gap-0.5">
            {player.verified ? (
              // The same filled seal as on the big card, in the card's own verified tone.
              <span className="flex size-4 items-center justify-center">
                <VerifiedMark size={16} color="var(--card-verified)" label={m.verified_label()} />
              </span>
            ) : null}
            {creator ? (
              <span
                role="img"
                aria-label={creatorHonorWish(creator)}
                title={creatorHonorWish(creator)}
                className={CORNER_BADGE_CLASS}
              >
                <CreatorIcon creator={creator} size={10} />
              </span>
            ) : isGithubStar(player.login) ? (
              <span
                role="img"
                aria-label={m.github_star()}
                title={m.github_star()}
                className={CORNER_BADGE_CLASS}
              >
                <Star aria-hidden className="size-2.5 fill-github-star text-github-star" />
              </span>
            ) : null}
          </span>
        ) : null}
        <img
          src={avatarSrc(player.avatarUrl, 48)}
          alt=""
          width={48}
          height={48}
          loading="lazy"
          className="size-12 rounded-full bg-muted"
        />
        {/* Name and score read as one block under the avatar; 11px fits most names whole on one line. */}
        <span className="flex w-full min-w-0 flex-col items-center">
          <span className="w-full truncate text-center text-[11px] leading-tight font-semibold">
            {fitCardName(player.name, "mini")}
          </span>
          {/* The rarity's own colour, as the score on the big card. */}
          <span className="scout-card-accent font-mono text-lg leading-tight font-bold tabular-nums">
            {player.ovr}
          </span>
        </span>
      </span>
    </Link>
  )
}
