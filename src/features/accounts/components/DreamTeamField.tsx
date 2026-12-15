import { useState } from "react"

import { DREAM_TEAM_SIZE } from "@/constants/profile.constants"

import { usePlayersByLogin } from "@/hooks/use-players-by-login"

import { PlayerCombobox } from "@/components/shared/PlayerCombobox"
import { DreamTeamPickList } from "@/features/accounts/components/DreamTeamPickList"
import * as m from "@/paraglide/messages.js"

type DreamTeamFieldProps = {
  /** Selected usernames, in selection order. */
  value: readonly string[]
  onChange: (logins: string[]) => void
  /** The person's own username; they can't pick themselves. */
  ownLogin: string
  disabled?: boolean
}

/** A lineup of up to five people from registered players, reordered by dragging. Selection is optional. */
export function DreamTeamField({
  value,
  onChange,
  ownLogin,
  disabled = false
}: DreamTeamFieldProps) {
  const { data: picked = [] } = usePlayersByLogin(value)
  // The search box is remounted after a selection so it clears.
  const [searchKey, setSearchKey] = useState(0)

  const own = ownLogin.toLowerCase()
  const full = value.length >= DREAM_TEAM_SIZE

  return (
    <div className="flex flex-col gap-2">
      {value.length > 0 ? (
        <DreamTeamPickList value={value} players={picked} onChange={onChange} disabled={disabled} />
      ) : null}

      {full ? (
        <p className="text-xs text-balance text-muted-foreground">{m.dream_team_full()}</p>
      ) : (
        // The search box is inside the form: Enter selects a player or does nothing, and never submits the form.
        // The box's own key handler runs first, so the selection isn't broken.
        <div
          onKeyDown={(event) => {
            if (event.key === "Enter") event.preventDefault()
          }}
        >
          <label htmlFor="dream-team-search" className="sr-only">
            {m.dream_team_add()}
          </label>
          <PlayerCombobox
            key={searchKey}
            id="dream-team-search"
            exclude={[own, ...value]}
            value={null}
            onChange={(player) => {
              if (!player) return
              onChange([...value, player.login.toLowerCase()])
              setSearchKey((key) => key + 1)
            }}
            placeholder={m.dream_team_add()}
          />
        </div>
      )}
    </div>
  )
}
