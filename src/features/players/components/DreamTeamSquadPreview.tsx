import { cn } from "cn"

import type { PlayerDetail } from "@/types/player.types"
import { DREAM_TEAM_SIZE } from "@/constants/profile.constants"

import { avatarSrc } from "@/helpers/avatar-src"
import { sameLogin } from "@/helpers/same-login"

import { usePlayersByLogin } from "@/hooks/use-players-by-login"

import * as m from "@/paraglide/messages.js"

type DreamTeamSquadPreviewProps = {
  /** The squad after the change, in slot order. */
  logins: readonly string[]
  /** The player just added: their face is on the page already, so it shows before the others load. */
  added: Pick<PlayerDetail, "login" | "name" | "avatarUrl">
}

/**
 * The five slots of the squad as small faces, in the toast that confirms an add; open slots stay as rings. The
 * toast shows at the tap, so the other faces fill in as they arrive and the new one pops into its slot.
 */
export function DreamTeamSquadPreview({ logins, added }: DreamTeamSquadPreviewProps) {
  const { data: players = [] } = usePlayersByLogin(logins)
  const faces = new Map<string, { name: string; avatarUrl: string }>(
    players.map((player) => [player.login.toLowerCase(), player])
  )
  faces.set(added.login.toLowerCase(), added)
  const slots = Array.from({ length: DREAM_TEAM_SIZE }, (_, index) => logins[index] ?? null)

  return (
    <div className="mt-1.5 flex items-center gap-1.5">
      <ol className="flex items-center gap-1.5">
        {slots.map((login, index) => {
          const face = login ? faces.get(login.toLowerCase()) : undefined
          const isNew = login !== null && sameLogin(login, added.login)
          return (
            // An open slot has no login; its position is its identity, and the five never reorder.
            <li key={login ?? `open-${index}`} className="size-7">
              {login === null ? (
                <span
                  aria-hidden
                  className="block size-7 rounded-full border border-dashed border-current opacity-40"
                />
              ) : face ? (
                <img
                  src={avatarSrc(face.avatarUrl, 28)}
                  alt={face.name}
                  width={28}
                  height={28}
                  className={cn(
                    "size-7 rounded-full",
                    isNew &&
                      "ring-2 ring-heart motion-safe:animate-in motion-safe:duration-500 motion-safe:zoom-in-50 motion-safe:fade-in"
                  )}
                />
              ) : (
                <span
                  role="img"
                  aria-label={login}
                  className="block size-7 animate-pulse rounded-full bg-current/20 motion-reduce:animate-none"
                />
              )}
            </li>
          )
        })}
      </ol>
      <span className="ms-1 text-xs tabular-nums">
        {m.dream_team_count({ count: logins.length, size: DREAM_TEAM_SIZE })}
      </span>
    </div>
  )
}
