import { Link } from "@tanstack/react-router"

import { getLangParam } from "@/helpers/localized-url"

import { SectionNotFound } from "@/components/shared/SectionNotFound"
import { Button } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"

/** A company league address that matches no company on anyone's card. */
export function CompanyLeagueNotFound() {
  const lang = getLangParam()
  return (
    <SectionNotFound
      cardName={m.company_league_not_found_card()}
      cardSubtitle={m.lost_card_page_subtitle()}
      title={m.company_league_not_found_title()}
      description={m.company_league_not_found_description()}
    >
      <Button nativeButton={false} render={<Link to="/{-$lang}/league" params={{ lang }} />}>
        {m.league_not_found_back()}
      </Button>
      <Button
        variant="outline"
        nativeButton={false}
        render={<Link to="/{-$lang}" params={{ lang }} />}
      >
        {m.go_home()}
      </Button>
    </SectionNotFound>
  )
}
