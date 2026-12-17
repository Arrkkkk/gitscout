import type { ListPlayer } from "@/types/player.types"
import { BADGE_CARD_SIZES, BADGE_SIGNATURE } from "@/constants/badge.constants"
import { RARITY_COLORS } from "@/constants/og-rarity.constants"
import { STAT_ORDER } from "@/constants/scoring.constants"

import { drawableName, fitCardName } from "@/helpers/card/card-name"
import { creatorHonorWish, creatorSpecFor } from "@/helpers/card/creator-card"
import { statShort, titleText } from "@/helpers/player-text"

import { CreatorIcon } from "@/components/shared/icons/CreatorIcon"
import { GitscoutMark } from "@/components/shared/icons/GitscoutMark"
import { VERIFIED_ON_CARD, VerifiedMark } from "@/components/shared/icons/VerifiedMark"
import type { Locale } from "@/paraglide/runtime.js"

/**
 * Player card in link previews, same size as the card on the site (320×480). Shared by the player and duel images and the
 * README full-card badge. Avatar and spacing keep the site card's proportions: the bottom row is pushed down with `marginTop: auto`,
 * so if the content is small the extra space collects below the stats.
 * Rendered with Satori: only flex layout and inline styles are supported.
 */

type OgPlayerCardProps = {
  player: ListPlayer
  avatar: string | null
  /** Written in the bottom-right corner; defaults to the site's address, as on every card. */
  signature?: string
  /** Language of the card text; the request language if omitted. The in-browser README preview passes the badge language. */
  locale?: Locale
  /** Country flag image under the position, as on the site card; omitted when the country is unknown. */
  flag?: string
  /**
   * The card as its rarity draws it, without the Hall of Fame face, for pictures that should stay true if
   * that honour changes (the year recap).
   */
  plain?: boolean
}

/** Satori adds padding to the size (content-box), so the frame is taken off to land on the site's 320×480. */
const FRAME = 8

export function OgPlayerCard({
  player,
  avatar,
  signature,
  locale,
  flag,
  plain
}: OgPlayerCardProps) {
  const creator = plain ? undefined : creatorSpecFor(player.login)
  const colors = creator ? creator.theme : RARITY_COLORS[player.rarity]
  const verifiedColor = creator ? VERIFIED_ON_CARD.icon : VERIFIED_ON_CARD[player.rarity]
  const name = fitCardName(drawableName(player.name, player.login), "full")

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: BADGE_CARD_SIZES.full.width - FRAME * 2,
        height: BADGE_CARD_SIZES.full.height - FRAME * 2,
        flexShrink: 0,
        padding: FRAME,
        borderRadius: 26,
        backgroundImage: `linear-gradient(145deg, ${colors.frame[0]}, ${colors.frame[1]})`
      }}
    >
      <div
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          flex: 1,
          overflow: "hidden",
          borderRadius: 19,
          padding: "20px 20px 16px",
          color: colors.ink,
          backgroundImage: `linear-gradient(135deg, ${colors.face[0]}, ${colors.face[1]})`
        }}
      >
        {creator ? (
          <div
            style={{
              position: "absolute",
              top: 52,
              right: -8,
              display: "flex",
              opacity: 0.24
            }}
          >
            <CreatorIcon creator={creator.id} variant="watermark" size={112} />
          </div>
        ) : null}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          {/* The flag is taken out of the flow, like on the site card, so it never pushes the portrait down. */}
          <div style={{ display: "flex", flexDirection: "column", position: "relative" }}>
            <div
              style={{
                fontSize: 60,
                fontWeight: 800,
                lineHeight: 0.9,
                letterSpacing: -2,
                color: colors.accent
              }}
            >
              {String(player.ovr)}
            </div>
            <div style={{ marginTop: 8, fontSize: 12, fontWeight: 700, letterSpacing: 2 }}>
              {player.position.toUpperCase()}
            </div>
            {flag ? (
              <img
                src={flag}
                width={30}
                height={20}
                style={{
                  position: "absolute",
                  top: "100%",
                  left: 0,
                  marginTop: 8,
                  borderRadius: 3
                }}
              />
            ) : null}
          </div>
          {/* Only the Hall of Fame label: the frame's colour shows the rarity, as on the site card. */}
          {creator ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: 1,
                padding: "4px 10px",
                borderRadius: 99,
                // Same tinted pill as the site's chip: a light wash of the line colour with a thin ring.
                backgroundColor: `${creator.theme.line}2e`,
                border: `1px solid ${creator.theme.line}66`
              }}
            >
              <CreatorIcon creator={creator.id} size={11} />
              {creator.chip.toUpperCase()}
            </div>
          ) : null}
        </div>

        {/* Same portrait as the site card: a 144px photo inside a 154px ring. */}
        <div style={{ display: "flex", justifyContent: "center", marginTop: 20 }}>
          {avatar ? (
            // A gap in the face colour, then a ring in the frame's metal, like the site's portrait.
            <div
              style={{
                display: "flex",
                padding: 2,
                borderRadius: 999,
                backgroundImage: `linear-gradient(145deg, ${colors.frame[0]}, ${colors.frame[1]})`
              }}
            >
              <div
                style={{
                  display: "flex",
                  padding: 3,
                  borderRadius: 999,
                  backgroundColor: colors.face[0]
                }}
              >
                <img src={avatar} width={144} height={144} style={{ borderRadius: 999 }} />
              </div>
            </div>
          ) : (
            <div
              style={{
                width: 154,
                height: 154,
                borderRadius: 999,
                backgroundColor: colors.muted
              }}
            />
          )}
        </div>

        {/* Names are fitted to two lines up front: Satori cannot clamp lines like the site does. */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: 6,
            marginTop: 20,
            fontSize: 20,
            fontWeight: 700,
            lineHeight: 1.25,
            textAlign: "center"
          }}
        >
          <div style={{ display: "flex", maxWidth: 240 }}>{name}</div>
          {player.verified ? <VerifiedMark size={18} color={verifiedColor} /> : null}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            marginTop: 4,
            fontSize: 12,
            color: colors.muted
          }}
        >
          @{player.login}
        </div>
        {creator ? (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginTop: 3,
              fontSize: 11,
              fontWeight: 700,
              color: colors.accent
            }}
          >
            {creatorHonorWish(creator.id, locale)}
          </div>
        ) : null}

        <div
          style={{
            display: "flex",
            height: 1,
            backgroundColor: colors.muted,
            margin: "16px 0 12px",
            opacity: 0.4
          }}
        />

        <div style={{ display: "flex", justifyContent: "space-between" }}>
          {STAT_ORDER.map((key) => (
            <div
              key={key}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                padding: "4px 0"
              }}
            >
              <div style={{ fontSize: 10, fontWeight: 700, color: colors.muted }}>
                {statShort(key, locale)}
              </div>
              <div
                style={{
                  fontSize: 19,
                  fontWeight: 700
                }}
              >
                {String(player.stats[key].value)}
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            marginTop: "auto",
            justifyContent: "space-between",
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: 1
          }}
        >
          <div
            style={{
              display: "block",
              maxWidth: 200,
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
              alignItems: "center",
              gap: 4,
              fontWeight: 600,
              color: colors.muted
            }}
          >
            <GitscoutMark width={12} height={12} />
            {signature ?? BADGE_SIGNATURE}
          </div>
        </div>
      </div>
    </div>
  )
}
