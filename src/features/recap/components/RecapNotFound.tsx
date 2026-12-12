import { RECAP_YEAR } from "@/constants/recap.constants"

import { AddPlayerForm } from "@/components/shared/AddPlayerForm"
import { SectionNotFound } from "@/components/shared/SectionNotFound"
import * as m from "@/paraglide/messages.js"

/** A recap address for someone without a card: the card form, which opens the recap once the card is made. */
export function RecapNotFound({ username }: { username: string }) {
  return (
    <SectionNotFound
      cardName={`@${username}`}
      cardSubtitle={m.lost_card_player_subtitle()}
      title={m.player_not_found_title({ username })}
      description={m.recap_not_found_description({ year: String(RECAP_YEAR) })}
    >
      <div className="w-full max-w-xl">
        <AddPlayerForm
          source="recap"
          defaultUsername={username}
          variant="command"
          destination="recap"
          submitLabel={m.recap_landing_submit()}
        />
      </div>
    </SectionNotFound>
  )
}
