import { Link } from "@tanstack/react-router"
import { BadgeCheck, FileText, Flag, RefreshCw, Trophy } from "lucide-react"
import { cn } from "cn"
import { createPortal } from "react-dom"

import type { ListPlayer } from "@/types/player.types"
import type { SignInPlacement } from "@/schemas/analytics.schema"

import { errorText } from "@/helpers/error-text"
import { getLangParam } from "@/helpers/localized-url"
import { sameLogin } from "@/helpers/same-login"

import { useStartGithubLogin, useViewer } from "@/hooks/use-viewer"

import { GithubMark } from "@/components/shared/GithubMark"
import { ReadmeBadgeContent } from "@/components/shared/readme-badge/ReadmeBadgeContent"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog"
import { useBelowFold } from "@/features/players/hooks/use-below-fold"
import * as m from "@/paraglide/messages.js"

/** The sign-in button; on phones a slim copy waits at the bottom of the screen until the real one is in view. */
function VerifyButton({ signIn }: { signIn: ReturnType<typeof useStartGithubLogin> }) {
  const { ref, below } = useBelowFold<HTMLDivElement>()
  const button = (className?: string) => (
    <Button
      size="sm"
      className={className}
      disabled={signIn.isPending || signIn.isSuccess}
      onClick={() => signIn.mutate()}
    >
      <GithubMark />
      {m.owner_nudge_verify()}
    </Button>
  )

  return (
    <>
      <div ref={ref}>{button("w-full")}</div>
      {below
        ? createPortal(
            <div className="owner-nudge fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t bg-card px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] md:hidden">
              {/* The box announces the error; here it is only drawn, since the box is off screen. */}
              {signIn.isError ? (
                <p className="min-w-0 text-xs text-destructive">
                  {errorText(signIn.error, m.login_failed)}
                </p>
              ) : (
                <p className="flex min-w-0 items-center gap-1.5 text-sm font-medium">
                  {m.owner_nudge_title()}
                  <BadgeCheck aria-hidden className="size-4 shrink-0 text-verified" />
                </p>
              )}
              {button()}
            </div>,
            document.body
          )
        : null}
    </>
  )
}

/**
 * Right after a new card's reveal: an offer to verify it, and to put it in the GitHub profile README. A visitor
 * who isn't signed in is asked, since anyone can create anyone's card, and is sent to sign in first; the owner,
 * signed in, gets the README badge straight away. Someone signed in as another person sees nothing.
 */
export function OwnerNudge({
  player,
  placement = "card_reveal"
}: {
  player: ListPlayer
  /** Counted apart: after a new card's reveal, or after looking up an existing card. */
  placement?: Extract<SignInPlacement, "card_reveal" | "card_lookup">
}) {
  const { data: viewer, isPending } = useViewer()
  const signIn = useStartGithubLogin(placement)

  if (isPending) return null
  if (viewer && !sameLogin(viewer.login, player.login)) return null

  const isSignedInOwner = Boolean(viewer)
  const canVerify = !viewer && !player.verified
  // Only what signing in unlocks today; a vague "verify" alone drew 3 sign-ins from 93 reveals.
  const perks = [
    { Icon: BadgeCheck, text: m.owner_nudge_perk_check(), className: "text-verified" },
    { Icon: RefreshCw, text: m.owner_nudge_perk_daily(), className: "text-foreground" },
    { Icon: Flag, text: m.owner_nudge_perk_profile(), className: "text-foreground" },
    { Icon: Trophy, text: m.owner_nudge_perk_league(), className: "text-foreground" }
  ]

  return (
    <Dialog>
      <div className="surface owner-nudge flex w-full max-w-80 flex-col gap-3 p-4">
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-balance">
            {isSignedInOwner ? m.owner_nudge_title_owner() : m.owner_nudge_title()}
          </p>
          {canVerify ? (
            <ul className="mt-1 flex flex-col gap-1.5 text-xs text-muted-foreground">
              {perks.map(({ Icon, text, className }) => (
                <li key={text} className="flex items-center gap-2">
                  <Icon aria-hidden className={cn("size-4 shrink-0", className)} />
                  {text}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-balance text-muted-foreground">
              {isSignedInOwner ? m.readme_nudge_hint() : m.owner_nudge_sign_in_hint()}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          {canVerify ? <VerifyButton signIn={signIn} /> : null}
          {isSignedInOwner ? (
            <DialogTrigger render={<Button size="sm" variant="outline" className="w-full" />}>
              <FileText aria-hidden />
              {m.readme_nudge_action()}
            </DialogTrigger>
          ) : (
            // The badge comes after signing in, so a visitor who isn't signed in goes to the sign-in page.
            <Link
              to="/{-$lang}/login"
              params={{ lang: getLangParam() }}
              className={buttonVariants({
                size: "sm",
                variant: canVerify ? "ghost" : "outline",
                className: "w-full"
              })}
            >
              <FileText aria-hidden />
              {m.readme_nudge_action()}
            </Link>
          )}
        </div>
        {signIn.isError ? (
          <p role="alert" className="text-xs text-destructive">
            {errorText(signIn.error, m.login_failed)}
          </p>
        ) : null}
        {canVerify ? (
          <p className="text-center text-xs text-balance text-muted-foreground">
            {m.owner_nudge_privacy()}
          </p>
        ) : null}
      </div>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{m.readme_badge()}</DialogTitle>
          <DialogDescription>{m.readme_badge_hint()}</DialogDescription>
        </DialogHeader>
        <ReadmeBadgeContent player={player} />
      </DialogContent>
    </Dialog>
  )
}
