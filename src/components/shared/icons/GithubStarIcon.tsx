import { Star } from "lucide-react"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import * as m from "@/paraglide/messages.js"

/**
 * Filled, colored star next to the name of a developer in the GitHub Stars program.
 * Since the whole row is a link in lists, the trigger is raised with `z-10`; hovering shows the name.
 */
export function GithubStarIcon() {
  const label = m.github_star()
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span role="img" aria-label={label} className="relative z-10 inline-flex shrink-0" />
        }
      >
        <Star aria-hidden className="size-3.5 fill-github-star text-github-star" />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
