import { useState } from "react"

import { useSearch } from "@tanstack/react-router"
import { toast } from "sonner"

import { sameLogin } from "@/helpers/same-login"

import { useViewer } from "@/hooks/use-viewer"

import { useDismissProfileSetup } from "@/features/players/hooks/use-dismiss-profile-setup"
import * as m from "@/paraglide/messages.js"

/**
 * Whether the profile setup box is offered on this profile: to its signed-in owner who hasn't picked a team yet and
 * hasn't closed the box before, on any device. Once shown it stays until closed, even after the first step fills the
 * team. In development `?setup=preview` shows it on any profile without saving anything.
 */
export function useProfileSetupOffer(login: string) {
  const { data: viewer } = useViewer()
  const dismiss = useDismissProfileSetup()
  const search: Record<string, unknown> = useSearch({ strict: false })
  const preview = import.meta.env.DEV && search.setup === "preview"
  const [shown, setShown] = useState(false)
  const [closed, setClosed] = useState(false)

  const isOwner = viewer != null && sameLogin(viewer.login, login)
  const offered =
    preview || (isOwner && viewer.favoriteTeam === null && !viewer.profileSetupDismissed)
  // Latched during render so saving the team doesn't make the box vanish mid-setup.
  if (offered && !shown && !closed) setShown(true)

  const close = () => {
    setClosed(true)
    if (preview) return
    // The box is already gone; a failed save only means it may be offered once more.
    dismiss.mutate(undefined, { onError: () => toast.error(m.profile_save_failed()) })
  }

  return { open: shown && !closed, preview, viewer: viewer ?? null, close }
}
