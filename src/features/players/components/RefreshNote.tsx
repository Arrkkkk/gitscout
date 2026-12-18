import { BadgeCheck, Info } from "lucide-react"
import { cn } from "cn"
import { toast } from "sonner"

import { trackFeatureOnce } from "@/lib/analytics"
import { errorText } from "@/helpers/error-text"

import { useStartGithubLogin } from "@/hooks/use-viewer"

import { GithubMark } from "@/components/shared/GithubMark"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import * as m from "@/paraglide/messages.js"

type RefreshNoteProps = {
  date: string
  verified: boolean
  /** Whoever is looking can still verify: signed out, once the browser knows it. */
  canVerify: boolean
  className?: string
}

/**
 * The card's last update as a small button: how often it refreshes and, for anyone signed out, that verifying
 * makes it daily. One line on the page, the explanation only on demand.
 */
export function RefreshNote({ date, verified, canVerify, className }: RefreshNoteProps) {
  const signIn = useStartGithubLogin("updated_date")
  return (
    <Popover onOpenChange={(open) => open && trackFeatureOnce("refresh_note_open")}>
      <PopoverTrigger
        type="button"
        className={cn(
          "inline-flex items-center gap-1 rounded-sm text-xs text-muted-foreground underline decoration-dotted underline-offset-4 transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring",
          className
        )}
      >
        {m.last_updated({ date })}
        <Info aria-hidden className="size-3.5" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 gap-3 p-3 text-xs leading-relaxed text-pretty">
        {/* The same check as on verified cards, so the line reads as the mark people see around the site. */}
        <div className="flex flex-col gap-1">
          {verified ? null : <p>{m.refresh_info_monthly()}</p>}
          <p className="flex items-start gap-1.5">
            <BadgeCheck aria-hidden className="mt-0.5 size-3.5 shrink-0 text-verified" />
            {verified ? m.refresh_info_daily() : m.refresh_info_verified_cards()}
          </p>
        </div>
        {canVerify ? (
          <Button
            size="sm"
            className="w-full"
            disabled={signIn.isPending || signIn.isSuccess}
            onClick={() =>
              signIn.mutate(undefined, {
                onError: (error) => toast.error(errorText(error, m.login_failed))
              })
            }
          >
            <GithubMark />
            {m.refresh_info_verify()}
          </Button>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}
