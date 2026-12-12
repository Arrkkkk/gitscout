import { useNavigate } from "@tanstack/react-router"
import { Crown } from "lucide-react"
import { toast } from "sonner"

import type { League } from "@/types/league.types"

import { errorText } from "@/helpers/error-text"
import { getLangParam } from "@/helpers/localized-url"

import { useDeleteLeague, useLeaveLeague } from "@/hooks/use-league"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"

type LeagueExitButtonProps = { code: string; isOwner: boolean; successor: League["successor"] }

/**
 * Members leave. A founder leaves too while anyone else is in, handing the league to the oldest member;
 * only a founder on their own deletes it. Both ask first.
 */
export function LeagueExitButton({ code, isOwner, successor }: LeagueExitButtonProps) {
  const navigate = useNavigate()
  const leave = useLeaveLeague()
  const remove = useDeleteLeague()
  const deletes = isOwner && !successor
  const action = deletes ? remove : leave
  const heir = isOwner ? successor : null

  const confirm = () =>
    action.mutate(code, {
      onSuccess: () => navigate({ to: "/{-$lang}/league", params: { lang: getLangParam() } }),
      onError: (error) => toast.error(errorText(error))
    })

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={<Button variant="ghost" size="sm" className="text-muted-foreground" />}
      >
        {deletes ? m.league_delete() : m.league_leave()}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {deletes ? m.league_delete_title() : m.league_leave_title()}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {deletes ? m.league_delete_text() : m.league_leave_text()}
          </AlertDialogDescription>
          {heir ? (
            <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
              <Crown aria-hidden className="mt-px size-3.5 shrink-0 text-github-star" />
              {m.league_leave_owner_note({
                who: heir.name === heir.login ? `@${heir.login}` : `${heir.name} (@${heir.login})`
              })}
            </p>
          ) : null}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{m.league_cancel()}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={action.isPending} onClick={confirm}>
            {deletes ? m.league_delete() : m.league_leave()}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
