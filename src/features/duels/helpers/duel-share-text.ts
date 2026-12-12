import type { ShareLocale, SharePlatform } from "@/schemas/share.schema"

import type { Duel } from "@/helpers/duel"
import { localizedUrl } from "@/helpers/localized-url"

import * as m from "@/paraglide/messages.js"

type DuelPlayer = { login: string; name: string }

/**
 * Ready-made text for sharing a duel. The X version tags @gitscoutio and fits in 280 characters;
 * LinkedIn's composer can't turn a prefilled @ into a page mention, so that version ends with hashtags.
 * The WhatsApp version has no emoji or account tag and bolds the score and the winner with
 * WhatsApp's *asterisks*.
 */
export function duelShareText(
  left: DuelPlayer,
  right: DuelPlayer,
  duel: Pick<Duel, "score" | "winner">,
  platform: SharePlatform | "whatsapp",
  locale: ShareLocale
) {
  const options = { locale }
  const url = localizedUrl(`/vs/${left.login}/${right.login}`, locale)
  const winner = duel.winner === "left" ? left : duel.winner === "right" ? right : null

  if (platform === "whatsapp") {
    return m.duel_share_whatsapp_text(
      {
        left: left.name,
        right: right.name,
        leftScore: duel.score.left,
        rightScore: duel.score.right,
        result: winner
          ? m.duel_share_whatsapp_winner({ winner: winner.name }, options)
          : m.duel_share_whatsapp_draw({}, options),
        url
      },
      options
    )
  }

  const score = m.duel_share_score(
    {
      left: left.name,
      right: right.name,
      leftScore: duel.score.left,
      rightScore: duel.score.right
    },
    options
  )
  const result = winner
    ? m.duel_share_winner({ winner: winner.name }, options)
    : m.duel_share_draw({}, options)

  if (platform === "x") {
    return [
      m.duel_share_intro_x({}, options),
      `${score}\n${result}`,
      `${m.duel_share_outro_x({}, options)}\n${url}`
    ].join("\n\n")
  }

  return [
    m.duel_share_intro({}, options),
    `${score}\n${result}`,
    `${m.duel_share_outro({}, options)}\n${url}`,
    m.share_tags({}, options)
  ].join("\n\n")
}
