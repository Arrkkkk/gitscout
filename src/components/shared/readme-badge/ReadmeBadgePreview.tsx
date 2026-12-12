import type { ListPlayer } from "@/types/player.types"
import { BADGE_CARD_SIZES, STYLE_BADGE_SIZE } from "@/constants/badge.constants"
import type { BadgeLocale, BadgeStyle } from "@/schemas/badge.schema"

import { codeBadgeSvg } from "@/helpers/card/code-badge-svg"
import { playerBadgeSize, playerBadgeSvg, svgDataUri } from "@/helpers/scoring/player-badge"

import { BadgeCardPreview } from "@/components/shared/BadgeCardPreview"
import { GithubProfileMock } from "@/components/shared/readme-badge/GithubProfileMock"
import * as m from "@/paraglide/messages.js"

/** The cards' widths in the mock, scaled down from the README's 220 and 320 px to sit beside its text. */
const CARD_WIDTH = { medium: 150, full: 200 } as const

/** Room for the tallest badge, the full card, so switching sizes doesn't move the page. */
const BADGE_HEIGHT = Math.round(
  (BADGE_CARD_SIZES.full.height * CARD_WIDTH.full) / BADGE_CARD_SIZES.full.width
)

type ReadmeBadgePreviewProps = {
  player: ListPlayer
  style: BadgeStyle
  locale?: BadgeLocale
}

/**
 * The README badge as it will sit on the person's GitHub profile: a drawn profile page with the badge at the
 * top of the README, drawn from the data at hand without waiting for the server's image.
 */
export function ReadmeBadgePreview({ player, style, locale = "en" }: ReadmeBadgePreviewProps) {
  const { login, ovr, rarity } = player

  return (
    <figure>
      <figcaption className="sr-only">{m.readme_teaser_mock()}</figcaption>
      <GithubProfileMock player={player}>
        <div className="flex max-w-full items-start" style={{ height: BADGE_HEIGHT }}>
          {style === "mini" ? (
            <img
              src={svgDataUri(playerBadgeSvg({ ovr, rarity, locale }))}
              alt={m.readme_badge_preview({ username: login })}
              {...playerBadgeSize({ ovr, rarity, locale })}
              className="h-5 w-fit max-w-full"
            />
          ) : style === "pixel" || style === "lego" ? (
            // Drawn by the server from the photo, as the README will show it; same-origin, so it works locally too.
            <img
              src={`/badge/${login}.svg?type=${style}${locale === "en" ? "" : `&lang=${locale}`}`}
              alt={m.readme_badge_preview({ username: login })}
              width={STYLE_BADGE_SIZE.width}
              height={STYLE_BADGE_SIZE.height}
              className="h-auto"
              style={{ width: CARD_WIDTH.full }}
            />
          ) : style === "code" ? (
            // The same SVG the server sends, so the preview can't drift from the README.
            <img
              src={svgDataUri(codeBadgeSvg(player, { locale }))}
              alt={m.readme_badge_preview({ username: login })}
              className="h-auto w-full max-w-90"
            />
          ) : (
            <BadgeCardPreview
              player={player}
              size={style}
              locale={locale}
              width={CARD_WIDTH[style]}
            />
          )}
        </div>
        <div aria-hidden className="flex flex-col gap-1.5">
          <span className="h-2 w-11/12 rounded-full bg-muted" />
          <span className="h-2 w-3/4 rounded-full bg-muted" />
          <span className="h-2 w-1/2 rounded-full bg-muted" />
        </div>
      </GithubProfileMock>
    </figure>
  )
}
