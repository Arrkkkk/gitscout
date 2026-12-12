import type { ReactNode } from "react"

import { toast } from "sonner"

import type { CompanyLeague } from "@/types/league.types"

import { errorText } from "@/helpers/error-text"
import { sameLogin } from "@/helpers/same-login"

import { useStartGithubLogin, useViewer } from "@/hooks/use-viewer"

import { GithubMark } from "@/components/shared/GithubMark"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { CompanyRace } from "@/features/leagues/components/CompanyRace"
import * as m from "@/paraglide/messages.js"

/**
 * Where the viewer stands in a company's league, worked out from the public list: the GitHub company field is
 * the only way in. A verified member gets the monthly race; a visitor gets what signing in adds.
 */
export function CompanyJoinBox({ league }: { league: CompanyLeague }) {
  const { data: viewer, isPending } = useViewer()

  if (isPending) return <Skeleton className="h-20 w-full max-w-2xl rounded-xl" />
  if (!viewer) return <SignIn league={league} />
  if (league.members.some((member) => sameLogin(member.login, viewer.login))) {
    if (viewer.eligible) return <CompanyRace slug={league.slug} />
    return <Note text={m.company_join_github({ name: league.name })} />
  }
  return <Note text={m.company_join_outside({ org: league.org ?? league.name })} />
}

/** A plain paragraph with its one action under it; a card here would compete with the table. */
function Note({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="max-w-2xl text-sm text-balance text-muted-foreground">{text}</p>
      {children}
    </div>
  )
}

function SignIn({ league }: { league: CompanyLeague }) {
  const signIn = useStartGithubLogin("company_league", `company:${league.slug}`)
  // Most people here are in the table already; signing in is worth it for what it adds, said plainly.
  return (
    <Note
      text={league.verified === 0 ? m.company_join_signed_out_first() : m.company_join_signed_out()}
    >
      <Button
        size="sm"
        disabled={signIn.isPending || signIn.isSuccess}
        onClick={() =>
          signIn.mutate(undefined, {
            onError: (error) => toast.error(errorText(error, m.login_failed))
          })
        }
      >
        <GithubMark />
        {m.login_continue_github()}
      </Button>
    </Note>
  )
}
