import * as m from "@/paraglide/messages.js"

export type VerifiedBenefitId =
  "verified" | "daily" | "country" | "special" | "birthday" | "dream-team" | "league" | "score-tips"

/**
 * What signing in with GitHub gives, in reading order: what changes on the card, the special cards, then what is
 * done with others. Messages are read at call time so the language follows the request.
 */
export function verifiedBenefits(): { id: VerifiedBenefitId; title: string; text: string }[] {
  return [
    { id: "verified", title: m.login_benefit_verified_title(), text: m.login_benefit_verified() },
    { id: "daily", title: m.login_benefit_daily_title(), text: m.login_benefit_daily() },
    { id: "country", title: m.login_benefit_country_title(), text: m.login_benefit_country() },
    { id: "special", title: m.login_benefit_special_title(), text: m.login_benefit_special() },
    { id: "birthday", title: m.login_benefit_birthday_title(), text: m.login_benefit_birthday() },
    {
      id: "dream-team",
      title: m.login_benefit_dream_team_title(),
      text: m.login_benefit_dream_team()
    },
    { id: "league", title: m.league_title(), text: m.login_benefit_league() },
    {
      id: "score-tips",
      title: m.login_benefit_score_tips_title(),
      text: m.login_benefit_score_tips()
    }
  ]
}
