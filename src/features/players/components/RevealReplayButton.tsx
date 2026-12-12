import { useNavigate } from "@tanstack/react-router"
import { RefreshCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import * as m from "@/paraglide/messages.js"

/** Local-only: plays the card's reveal again, as if the card had just been created. */
export function RevealReplayButton() {
  const navigate = useNavigate()

  const replay = () =>
    void navigate({
      to: ".",
      replace: true,
      resetScroll: false,
      state: (previous) => ({ ...previous, cardReveal: true, revealReplay: Date.now() })
    })

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            onClick={replay}
            aria-label={m.reveal_replay()}
          />
        }
      >
        <RefreshCw aria-hidden />
      </TooltipTrigger>
      <TooltipContent>{m.reveal_replay()}</TooltipContent>
    </Tooltip>
  )
}
