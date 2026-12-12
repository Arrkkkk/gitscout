import { CARD_FACES } from "@/constants/account.constants"
import type { CardFace } from "@/constants/account.constants"
import { TEAM_NAMES } from "@/constants/team.constants"
import type { Team } from "@/constants/team.constants"

import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import * as m from "@/paraglide/messages.js"

/** Value of the "real card" option in the radio group. */
const REAL = "real"

type CardFaceFieldProps = {
  value: CardFace | null
  onChange: (face: CardFace | null) => void
  /** The favorite team in the form; without one, the team card can't be chosen. */
  team: Team | null
  /** Whether they're in the GitHub Stars program; if not, the GitHub Star option isn't shown at all. */
  githubStar: boolean
  disabled: boolean
}

/**
 * The permanent card shown by default on the profile: the real card, the team card, (only for GitHub Stars) the
 * GitHub Star card, or the pixel or LEGO card. Rankings and duels always use the real card.
 */
export function CardFaceField({ value, onChange, team, githubStar, disabled }: CardFaceFieldProps) {
  return (
    <RadioGroup
      aria-labelledby="card-face-label"
      value={value ?? REAL}
      onValueChange={(next) => onChange(CARD_FACES.find((face) => face === next) ?? null)}
      disabled={disabled}
      className="flex w-auto flex-col gap-2"
    >
      <Label className="flex items-center gap-2 text-sm font-normal">
        <RadioGroupItem value={REAL} />
        {m.card_face_real()}
      </Label>
      <Label
        className="flex items-center gap-2 text-sm font-normal data-[disabled]:opacity-60"
        data-disabled={team ? undefined : ""}
      >
        <RadioGroupItem value="team" disabled={!team} />
        {team ? m.card_face_team({ team: TEAM_NAMES[team] }) : m.card_face_team_missing()}
      </Label>
      {githubStar ? (
        <Label className="flex items-center gap-2 text-sm font-normal">
          <RadioGroupItem value="github-star" />
          {m.card_face_star()}
        </Label>
      ) : null}
      <Label className="flex items-center gap-2 text-sm font-normal">
        <RadioGroupItem value="pixel" />
        {m.card_face_pixel()}
      </Label>
      <Label className="flex items-center gap-2 text-sm font-normal">
        <RadioGroupItem value="lego" />
        {m.card_face_lego()}
      </Label>
    </RadioGroup>
  )
}
