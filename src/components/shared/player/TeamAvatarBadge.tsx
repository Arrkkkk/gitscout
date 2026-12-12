import { TEAM_NAMES } from "@/constants/team.constants"
import type { Team } from "@/constants/team.constants"

import { TeamCrest } from "@/components/shared/icons/TeamCrest"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/**
 * The crest of the team a verified owner put on their card, pinned to the avatar's bottom corner in lists. It
 * sits on a white disc so dark crests stay visible in both themes. The whole row is a link, so the trigger sits
 * above it with `z-10`; hovering names the team.
 */
export function TeamAvatarBadge({ team }: { team: Team }) {
  const name = TEAM_NAMES[team]
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            role="img"
            aria-label={name}
            className="absolute -right-1 -bottom-1 z-10 flex size-4.5 items-center justify-center rounded-full bg-white ring-2 ring-background"
          />
        }
      >
        <TeamCrest team={team} loading="lazy" className="size-3.5" />
      </TooltipTrigger>
      <TooltipContent>{name}</TooltipContent>
    </Tooltip>
  )
}
