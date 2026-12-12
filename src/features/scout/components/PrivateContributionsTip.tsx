import { ExternalLink, LockKeyhole } from "lucide-react"
import { cn } from "cn"

import { trackEvent } from "@/lib/analytics"

import { useViewer } from "@/hooks/use-viewer"

import { buttonVariants } from "@/components/ui/button"
import { REFRESH } from "@/features/scout/constants/scoring.constants"
import { sameLogin } from "@/features/scout/helpers/same-login"
import * as m from "@/paraglide/messages.js"

/**
 * The person's own GitHub profile: the private contributions switch sits under "Contribution settings" above
 * its contribution calendar (it moved there from the profile settings page).
 */
const githubProfileUrl = (login: string) => `https://github.com/${encodeURIComponent(login)}`

type PrivateContributionsTipProps = {
  login: string
  /** The page it sits on, for the outbound click's analytics. */
  placement: "profile" | "settings"
  className?: string
}

/**
 * Tells the card's owner, and nobody else, that their private contributions don't seem to count yet.
 * Zero can also mean they have no private work, so the text only says it "seems" so.
 */
export function PrivateContributionsTip({
  login,
  placement,
  className
}: PrivateContributionsTipProps) {
  const { data: viewer } = useViewer()

  if (!viewer || !sameLogin(viewer.login, login)) return null
  if (viewer.privateContributions !== 0) return null

  return (
    <div className={cn("surface flex w-full max-w-80 flex-col gap-3 p-4", className)}>
      <div className="flex flex-col gap-1">
        <p className="flex items-center gap-1.5 text-sm font-medium">
          <LockKeyhole aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          {m.private_tip_title()}
        </p>
        {/* Only the signed-in owner sees this, and signing in verifies, so the card follows the verified cycle. */}
        <p className="text-xs text-pretty text-muted-foreground">
          {m.private_tip_body()}{" "}
          {m.private_tip_refresh({ days: Math.ceil(REFRESH.verifiedMaxAgeHours / 24) })}
        </p>
      </div>
      <a
        href={githubProfileUrl(login)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() =>
          trackEvent({ name: "outbound_clicked", target: "github_settings", placement })
        }
        className={buttonVariants({ size: "sm", variant: "outline", className: "w-full" })}
      >
        {m.private_tip_action()}
        <ExternalLink aria-hidden />
      </a>
    </div>
  )
}
