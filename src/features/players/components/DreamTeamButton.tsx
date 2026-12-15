import { useState } from "react"

import { useNavigate } from "@tanstack/react-router"
import { Heart } from "lucide-react"
import { cn } from "cn"
import { toast } from "sonner"

import type { PlayerDetail } from "@/types/player.types"

import { reportError } from "@/lib/report-error"
import { avatarSrc } from "@/helpers/avatar-src"
import { errorText } from "@/helpers/error-text"
import { getLangParam } from "@/helpers/localized-url"

import { usePlayersByLogin } from "@/hooks/use-players-by-login"
import { useStartGithubLogin } from "@/hooks/use-viewer"

import { GithubMark } from "@/components/shared/GithubMark"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { DreamTeamSquadPreview } from "@/features/players/components/DreamTeamSquadPreview"
import { useDreamTeamPick } from "@/features/players/hooks/use-dream-team-pick"
import type { DreamTeamChange } from "@/features/players/hooks/use-dream-team-pick"
import * as m from "@/paraglide/messages.js"

type DreamTeamButtonProps = {
  player: Pick<PlayerDetail, "login" | "name" | "avatarUrl">
  className?: string
}

/**
 * Puts the profile's player in the viewer's dream team in one tap, or takes them out. The heart and the toast
 * change at the tap and the save follows; a failed save turns the toast into the error and the heart goes back.
 * A full squad asks who makes room; anyone who can't pick yet is told what a dream team is and how to get one.
 */
export function DreamTeamButton({ player, className }: DreamTeamButtonProps) {
  const pick = useDreamTeamPick(player.login)
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<"intro" | "full" | null>(null)
  const label = pick.inTeam ? m.dream_team_remove_action() : m.dream_team_add_action()

  // The toast that confirmed a change becomes its error, so a failure never reads as a success left on screen.
  const watch = (change: DreamTeamChange, toastId: string | number) => {
    change.saved.catch((error: unknown) => {
      reportError(error, "Could not save the dream team")
      toast.error(m.dream_team_save_failed(), {
        id: toastId,
        // The success toast hid its tick; the error keeps its warning sign.
        icon: undefined,
        description: undefined,
        action: undefined
      })
    })
  }

  // A removal can be taken back from its toast, so a tap needs no confirmation first.
  const undo = (change: DreamTeamChange, toastId: string | number) => ({
    label: m.dream_team_undo(),
    onClick: () => {
      toast.dismiss(toastId)
      // The heart is back at once; only a failed undo needs a toast of its own.
      watch(pick.restore(change.before), crypto.randomUUID())
    }
  })

  // A removal can be taken back from its toast; an add leads to the squad in settings, where it can be reordered.
  const viewTeam = {
    label: m.dream_team_view(),
    onClick: () =>
      void navigate({
        to: "/{-$lang}/settings",
        params: { lang: getLangParam() },
        hash: "dream"
      })
  }

  const confirmAdd = (change: DreamTeamChange) => {
    const id = crypto.randomUUID()
    toast.success(m.dream_team_added({ name: player.name }), {
      id,
      // The toast's own colour already says it worked; a tick would only push the squad off centre.
      icon: null,
      description: <DreamTeamSquadPreview logins={change.after} added={player} />,
      action: viewTeam
    })
    watch(change, id)
  }

  const confirmRemove = (change: DreamTeamChange) => {
    const id = crypto.randomUUID()
    toast.success(m.dream_team_removed({ name: player.name }), {
      id,
      icon: null,
      action: undo(change, id)
    })
    watch(change, id)
  }

  const handleClick = () => {
    if (pick.access === "pending") return
    if (pick.access !== "verified") return setDialog("intro")
    if (pick.inTeam) return confirmRemove(pick.remove())
    if (pick.full) return setDialog("full")
    confirmAdd(pick.add())
  }

  const handleSwap = (out: string) => {
    setDialog(null)
    confirmAdd(pick.swap(out))
  }

  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="outline"
              size="icon"
              className={cn("size-8", className)}
              aria-label={label}
              aria-pressed={pick.access === "verified" ? pick.inTeam : undefined}
              onClick={handleClick}
            />
          }
        >
          <Heart aria-hidden className={cn(pick.inTeam && "fill-heart text-heart")} />
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      <Dialog open={dialog !== null} onOpenChange={(open) => (open ? null : setDialog(null))}>
        <DialogContent className="max-w-sm">
          {dialog === "full" ? (
            <SwapList name={player.name} team={pick.team} onSwap={handleSwap} />
          ) : (
            <Intro signedIn={pick.access === "not-eligible"} />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

/** What a dream team is, and the one step that unlocks it. */
function Intro({ signedIn }: { signedIn: boolean }) {
  const signIn = useStartGithubLogin("dream_team")

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-balance">{m.dream_team_title()}</DialogTitle>
        <DialogDescription className="text-balance">
          {signedIn ? m.dream_team_relogin() : m.dream_team_intro()}
        </DialogDescription>
      </DialogHeader>
      {signedIn ? null : (
        <div className="flex flex-col gap-2">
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
            {m.owner_nudge_verify()}
          </Button>
          <p className="text-center text-xs text-balance text-muted-foreground">
            {m.owner_nudge_privacy()}
          </p>
        </div>
      )}
    </>
  )
}

type SwapListProps = {
  name: string
  team: readonly string[]
  onSwap: (out: string) => void
}

/** A full squad: each pick is a button that gives its slot to the new player. */
function SwapList({ name, team, onSwap }: SwapListProps) {
  const { data: picked = [] } = usePlayersByLogin(team)
  const byLogin = new Map(picked.map((player) => [player.login.toLowerCase(), player]))

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-balance">{m.dream_team_full_title()}</DialogTitle>
        <DialogDescription className="text-balance">
          {m.dream_team_full_lead({ name })}
        </DialogDescription>
      </DialogHeader>
      <ol className="flex flex-col gap-1.5">
        {team.map((login) => {
          const player = byLogin.get(login.toLowerCase())
          const shown = player?.name ?? login
          return (
            <li key={login}>
              <Button
                variant="outline"
                className="h-auto w-full justify-start gap-3 py-1.5 ps-2 pe-3"
                aria-label={m.dream_team_swap({ out: shown, in: name })}
                onClick={() => onSwap(login)}
              >
                {player ? (
                  <img
                    src={avatarSrc(player.avatarUrl, 28)}
                    alt=""
                    width={28}
                    height={28}
                    className="size-7 shrink-0 rounded-full"
                  />
                ) : (
                  <span aria-hidden className="size-7 shrink-0 rounded-full bg-muted" />
                )}
                <span className="min-w-0 flex-1 truncate text-start">{shown}</span>
                <span className="text-xs text-muted-foreground">{m.dream_team_swap_out()}</span>
              </Button>
            </li>
          )
        })}
      </ol>
    </>
  )
}
