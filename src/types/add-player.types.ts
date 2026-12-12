import type { ScoredPlayer } from "@/types/player.types"

/** Summary that arrives as soon as the profile step finishes; so the person sees themselves before the card is ready. */
export type ScoutingProfile = {
  login: string
  name: string | null
  avatarUrl: string
}

/** Each stage that finishes while data is collected from GitHub; the order is fixed. */
export type ScoutingStage =
  { stage: "profile"; profile: ScoutingProfile } | { stage: "repos" } | { stage: "activity" }

/** Add-card flow: the finished stages first, the saved card last. */
export type AddPlayerEvent =
  ({ type: "stage" } & ScoutingStage) | { type: "done"; player: ScoredPlayer }
