import { POSITIONS } from "@/schemas/leaderboard-search.schema"

import * as m from "@/paraglide/messages.js"

/** Every role a card can get, drawn with the same tinted tag as the leaderboard's role column. */
export function AboutRoleBadges() {
  return (
    <ul aria-label={m.about_roles_label()} className="flex flex-wrap gap-1.5 select-none">
      {POSITIONS.map((position) => (
        <li key={position}>
          <span
            lang="en"
            data-role={position}
            className="role-tint inline-flex h-5 items-center rounded-full px-2 text-xs font-medium whitespace-nowrap"
          >
            {position}
          </span>
        </li>
      ))}
    </ul>
  )
}
