import type { ListPlayer } from "@/types/player.types"
import { BADGE_CARD_SIZES, BADGE_SIGNATURE } from "@/constants/badge.constants"
import { RARITY_COLORS } from "@/constants/og-rarity.constants"
import { STAT_ORDER } from "@/constants/scoring.constants"

import { drawableName, fitCardName } from "@/helpers/card/card-name"
import { creatorSpecFor } from "@/helpers/card/creator-card"
import { statShort, titleText } from "@/helpers/player-text"

import { GitscoutMark } from "@/components/shared/icons/GitscoutMark"
import { VERIFIED_ON_CARD, VerifiedMark } from "@/components/shared/icons/VerifiedMark"
import type { Locale } from "@/paraglide/runtime.js"

/** Thickness of the outer frame. */
const FRAME = 6

/** Inner padding of the card face. */
const PADDING = 12

/**
 * Width left for the name and title. Satori sizes a no-wrap line to its text rather than its parent, so
 * without a fixed width a long name pushes the rating and the right-hand stats out of the image.
 */
const TEXT_WIDTH = BADGE_CARD_SIZES.medium.width - FRAME * 2 - PADDING * 2

type OgPlayerCardMediumProps = {
  player: ListPlayer
  avatar: string | null
  /** Language of the card text; the request language if omitted. The in-browser README preview passes the badge language. */
  locale?: Locale
  /** Country flag image beside the position; omitted when the country is unknown. */
  flag?: string
}

/**
 * Satori version of the site's `PlayerCardMedium` layout: avatar and score on top, name and title in the middle,
 * six stats in a 3×2 grid. Written separately because Satori supports only flex layout and inline styles.
 */
export function OgPlayerCardMedium({ player, avatar, locale, flag }: OgPlayerCardMediumProps) {
  const creator = creatorSpecFor(player.login)
  const colors = creator ? creator.theme : RARITY_COLORS[player.rarity]
  const verifiedColor = creator ? VERIFIED_ON_CARD.icon : VERIFIED_ON_CARD[player.rarity]
  const name = fitCardName(drawableName(player.name, player.login), "medium")

  return (
    <div
      style={{
        display: "flex",
        // Satori adds padding to the size (content-box): if the frame allowance is not subtracted, the card overflows the image and
        // gets cropped on the right and bottom.
        width: BADGE_CARD_SIZES.medium.width - FRAME * 2,
        height: BADGE_CARD_SIZES.medium.height - FRAME * 2,
        padding: FRAME,
        borderRadius: 18,
        backgroundImage: `linear-gradient(145deg, ${colors.frame[0]}, ${colors.frame[1]})`
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          borderRadius: 13,
          padding: `${PADDING}px ${PADDING}px 10px`,
          color: colors.ink,
          backgroundImage: `linear-gradient(135deg, ${colors.face[0]}, ${colors.face[1]})`
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          {avatar ? (
            <img
              src={avatar}
              width={56}
              height={56}
              style={{ borderRadius: 999, border: `3px solid ${colors.frame[1]}` }}
            />
          ) : (
            <div
              style={{ width: 56, height: 56, borderRadius: 999, backgroundColor: colors.muted }}
            />
          )}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <div
              style={{
                fontSize: 38,
                fontWeight: 800,
                lineHeight: 0.9,
                letterSpacing: -1.5,
                color: colors.accent
              }}
            >
              {String(player.ovr)}
            </div>
            {/* Beside the position rather than below it: the header keeps the avatar's height. */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                marginTop: 6,
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: 1.5
              }}
            >
              {flag ? <img src={flag} width={15} height={10} style={{ borderRadius: 2 }} /> : null}
              {player.position.toUpperCase()}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 5,
            width: TEXT_WIDTH,
            marginTop: 10
          }}
        >
          <div
            style={{
              display: "block",
              maxWidth: player.verified ? TEXT_WIDTH - 19 : TEXT_WIDTH,
              fontSize: 15,
              fontWeight: 700,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis"
            }}
          >
            {name}
          </div>
          {player.verified ? <VerifiedMark size={14} color={verifiedColor} /> : null}
        </div>
        <div
          style={{
            display: "block",
            width: TEXT_WIDTH,
            marginTop: 2,
            flexShrink: 0,
            fontSize: 11,
            color: colors.muted,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis"
          }}
        >
          {titleText(player.title, locale)}
        </div>

        <div
          style={{
            display: "flex",
            height: 1,
            flexShrink: 0,
            backgroundColor: colors.muted,
            margin: "10px 0 8px",
            opacity: 0.4
          }}
        />
        <div style={{ display: "flex", flexWrap: "wrap", rowGap: 8 }}>
          {STAT_ORDER.map((key) => {
            const value = player.stats[key].value
            return (
              <div
                key={key}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  width: "33.33%"
                }}
              >
                <div style={{ fontSize: 10, fontWeight: 700, color: colors.muted }}>
                  {statShort(key, locale)}
                </div>
                <div
                  style={{
                    fontSize: 17,
                    fontWeight: 700
                  }}
                >
                  {String(value)}
                </div>
              </div>
            )
          })}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            marginTop: 6,
            fontSize: 10,
            alignItems: "center",
            gap: 4,
            fontWeight: 600,
            letterSpacing: 1,
            color: colors.muted
          }}
        >
          <GitscoutMark width={12} height={12} />
          {BADGE_SIGNATURE}
        </div>
      </div>
    </div>
  )
}
