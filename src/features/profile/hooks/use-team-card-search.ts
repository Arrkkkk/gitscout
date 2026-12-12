import { useNavigate, useSearch } from "@tanstack/react-router"

import type { Team } from "@/constants/team.constants"

import { specialCardsSearchSchema } from "@/features/profile/schemas/special-cards-search.schema"

/** Reads and writes the selected team on the team showcase from the URL; adds no history entry and the page doesn't jump. */
export function useTeamCardSearch() {
  const { team } = specialCardsSearchSchema.parse(useSearch({ strict: false }))
  const navigate = useNavigate()

  const setTeam = (next: Team) => {
    void navigate({
      to: ".",
      search: (prev) => ({ ...prev, team: next }),
      replace: true,
      resetScroll: false
    })
  }

  return { team, setTeam }
}
