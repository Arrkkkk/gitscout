import { Link } from "@tanstack/react-router"

import { getLangParam } from "@/helpers/localized-url"

import { SectionNotFound } from "@/components/shared/SectionNotFound"
import { Button } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"

/** A country or language address with no page: unknown, or not enough developers there yet. */
export function TopNotFound() {
  const lang = getLangParam()
  return (
    <SectionNotFound
      cardName={m.top_not_found_card()}
      cardSubtitle={m.lost_card_page_subtitle()}
      title={m.top_not_found_title()}
      description={m.top_not_found_description()}
    >
      <Button nativeButton={false} render={<Link to="/{-$lang}/top" params={{ lang }} />}>
        {m.top_not_found_back()}
      </Button>
      <Button
        variant="outline"
        nativeButton={false}
        render={<Link to="/{-$lang}/leaderboard" params={{ lang }} />}
      >
        {m.leaderboard_title()}
      </Button>
    </SectionNotFound>
  )
}
