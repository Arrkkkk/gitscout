import { useNavigate } from "@tanstack/react-router"
import { TrendingUp } from "lucide-react"

import { trackFeatureOnce } from "@/lib/analytics"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import * as m from "@/paraglide/messages.js"

/** Local-only: plays the owner's level-up moment on this card, whoever is signed in. */
export function LevelUpReplayButton() {
  const navigate = useNavigate()

  const replay = () =>
    void navigate({
      to: ".",
      replace: true,
      resetScroll: false,
      // Clears a reveal left in the history entry, so only the level-up plays.
      state: (previous) => ({
        ...previous,
        levelUpPreview: true,
        cardReveal: undefined,
        revealReplay: Date.now()
      })
    })

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            onClick={() => {
              trackFeatureOnce("level_up_replay")
              replay()
            }}
            aria-label={m.level_up_replay()}
          />
        }
      >
        <TrendingUp aria-hidden />
      </TooltipTrigger>
      <TooltipContent>{m.level_up_replay()}</TooltipContent>
    </Tooltip>
  )
}
