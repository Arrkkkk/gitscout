import type { LucideIcon } from "lucide-react"
import { CircleUserRound, Shield, Snowflake, Swords } from "lucide-react"

import { RECAP_NAV_UNTIL } from "@/constants/recap.constants"
import type { CtaPlacement } from "@/schemas/analytics.schema"

import * as m from "@/paraglide/messages.js"

export type Announcement = {
  /** Stable id: read state is stored per id, so never reuse or rename one. */
  id: string
  /** Who sees it: `guest` only while signed out, `member` only while signed in. */
  audience: "all" | "guest" | "member"
  /** Last ISO day it is shown, for seasonal items; left out, it stays. */
  until?: string
  to: "/{-$lang}/login" | "/{-$lang}/league" | "/{-$lang}/recap" | "/{-$lang}/vs"
  placement: CtaPlacement
  /** The same icon the menus use for that page. */
  icon: LucideIcon
  title: () => string
  body: () => string
}

/** The bell's short list, in display order. Read state lives only in the browser's storage. */
export const ANNOUNCEMENTS: readonly Announcement[] = [
  {
    id: "recap-2026",
    audience: "all",
    until: RECAP_NAV_UNTIL,
    to: "/{-$lang}/recap",
    placement: "bell_recap",
    icon: Snowflake,
    title: m.announcement_recap_title,
    body: m.announcement_recap_body
  },
  {
    id: "sign-in",
    audience: "guest",
    to: "/{-$lang}/login",
    placement: "bell_sign_in",
    icon: CircleUserRound,
    title: m.announcement_sign_in_title,
    body: m.announcement_sign_in_body
  },
  {
    id: "friend-league",
    audience: "member",
    to: "/{-$lang}/league",
    placement: "bell_league",
    icon: Shield,
    title: m.announcement_friend_league_title,
    body: m.announcement_friend_league_body
  },
  {
    id: "duel",
    audience: "all",
    to: "/{-$lang}/vs",
    placement: "bell_duel",
    icon: Swords,
    title: m.announcement_duel_title,
    body: m.announcement_duel_body
  }
]
