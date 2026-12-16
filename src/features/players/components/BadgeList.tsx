import { useState } from "react"

import type { ScoredPlayer } from "@/types/player.types"

import { trackFeatureOnce } from "@/lib/analytics"
import { badgeDetail, badgeName } from "@/helpers/player-text"

import { Button } from "@/components/ui/button"
import { BadgeIcon } from "@/features/players/components/BadgeIcon"
import * as m from "@/paraglide/messages.js"

/** Number of badges visible at first glance; the rest open with one click. */
const VISIBLE_COUNT = 6

type BadgeListProps = {
  badges: ScoredPlayer["badges"]
}

export function BadgeList({ badges }: BadgeListProps) {
  const [expanded, setExpanded] = useState(false)
  const visible = expanded ? badges : badges.slice(0, VISIBLE_COUNT)
  const hiddenCount = badges.length - VISIBLE_COUNT

  return (
    <section className="flex flex-col gap-4" aria-labelledby="badges-heading">
      <h2 id="badges-heading" className="text-xl font-semibold">
        {m.badges_heading()}
      </h2>
      {badges.length === 0 ? (
        <p className="surface px-4 py-6 text-center text-sm text-balance text-muted-foreground">
          {m.badges_empty()}
        </p>
      ) : (
        // Two columns on phones too; the icon drops there so the name and its detail keep the room.
        <ul className="grid grid-cols-2 gap-3">
          {visible.map((badge) => (
            <li key={badge.id} className="surface flex min-w-0 items-start gap-3 p-3">
              <span
                data-badge={badge.id}
                className="badge-tint grid size-9 shrink-0 place-items-center rounded-md max-sm:hidden"
              >
                <BadgeIcon id={badge.id} className="size-4.5" />
              </span>
              <div className="min-w-0 text-sm">
                <p className="font-medium">{badgeName(badge.id)}</p>
                <p className="mt-0.5 text-xs text-pretty text-muted-foreground">
                  {badgeDetail(badge)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {hiddenCount > 0 ? (
        <Button
          variant="outline"
          size="sm"
          className="self-center"
          aria-expanded={expanded}
          onClick={() => {
            trackFeatureOnce("badges_expand")
            setExpanded((value) => !value)
          }}
        >
          {expanded ? m.badges_show_less() : m.badges_show_all({ count: hiddenCount })}
        </Button>
      ) : null}
    </section>
  )
}
