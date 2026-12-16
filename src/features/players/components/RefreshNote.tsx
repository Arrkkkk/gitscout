import { RefreshCw } from "lucide-react"
import { cn } from "cn"
import { toast } from "sonner"

import { errorText } from "@/helpers/error-text"

import { useStartGithubLogin } from "@/hooks/use-viewer"

import * as m from "@/paraglide/messages.js"

type RefreshNoteProps = {
  date: string
  verified: boolean
  /** Only for the browser that just created or looked up this unverified card: most visitors aren't its owner. */
  showVerify: boolean
  className?: string
}

/** When the card was last read and how often it is read again, with a way to daily refreshes for its owner. */
export function RefreshNote({ date, verified, showVerify, className }: RefreshNoteProps) {
  const signIn = useStartGithubLogin("updated_date")
  return (
    <span
      className={cn(
        "inline-flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground",
        className
      )}
    >
      <span>{verified ? m.last_updated_daily({ date }) : m.last_updated_monthly({ date })}</span>
      {showVerify ? (
        <button
          type="button"
          disabled={signIn.isPending || signIn.isSuccess}
          onClick={() =>
            signIn.mutate(undefined, {
              onError: (error) => toast.error(errorText(error, m.login_failed))
            })
          }
          className="inline-flex items-center gap-1 rounded-sm font-medium text-verified underline underline-offset-4 outline-none hover:no-underline focus-visible:ring-[3px] focus-visible:ring-ring disabled:opacity-60"
        >
          <RefreshCw aria-hidden className="size-3" />
          {m.refresh_verify_cta()}
        </button>
      ) : null}
    </span>
  )
}
