import { Link } from "@tanstack/react-router"
import { CircleUserRound, LoaderCircle } from "lucide-react"
import { cn } from "cn"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { useDirectSignIn } from "@/hooks/use-direct-sign-in"
import { useSignedInHint } from "@/hooks/use-signed-in-hint"
import { useViewer } from "@/hooks/use-viewer"

import { AccountMenuItems } from "@/components/shared/AccountMenuItems"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import * as m from "@/paraglide/messages.js"

const linkClass =
  "relative after:absolute after:-inset-x-1.5 after:-inset-y-2.5 inline-flex min-h-6 items-center gap-1.5 rounded-sm font-mono text-sm whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring data-[status=active]:text-foreground"

/**
 * The sign-in button in the header. Signing in is optional: a signed-out person goes to the info page, unless
 * this browser has signed in before; then it goes straight to GitHub.
 * Until the viewer arrives it draws what this browser last saw, so the header doesn't move.
 */
export function AccountButton() {
  const lang = getLangParam()
  const { data: viewer, isPending } = useViewer()
  const directSignIn = useDirectSignIn("header")
  const SignInIcon = directSignIn.busy ? LoaderCircle : CircleUserRound

  useSignedInHint(viewer)

  if (!viewer) {
    return (
      <>
        <Link
          to="/{-$lang}/login"
          params={{ lang }}
          onClick={directSignIn.onClick}
          aria-busy={directSignIn.busy || undefined}
          className={cn(
            linkClass,
            isPending && "in-data-signed-in:hidden",
            directSignIn.busy && "cursor-progress text-foreground"
          )}
        >
          <SignInIcon
            aria-hidden
            className={cn("size-4", directSignIn.busy && "motion-safe:animate-spin")}
          />
          <span className="max-md:sr-only">
            {directSignIn.busy ? m.account_signing_in() : m.account_login()}
          </span>
        </Link>
        {isPending ? (
          <span
            aria-hidden
            className="hidden size-7 rounded-full bg-muted ring-1 ring-border in-data-signed-in:block"
          />
        ) : null}
      </>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={m.account_menu({ login: viewer.login })}
        className="relative inline-flex size-7 items-center justify-center rounded-full ring-1 ring-border outline-none after:absolute after:-inset-x-1.5 after:-inset-y-2.5 focus-visible:ring-[3px] focus-visible:ring-ring [&>img]:rounded-full"
      >
        <img
          src={avatarSrc(viewer.avatarUrl, 28)}
          alt=""
          width={28}
          height={28}
          className="size-full"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-40">
        <AccountMenuItems login={viewer.login} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
