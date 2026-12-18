import type { ReactNode } from "react"

import type { LucideIcon } from "lucide-react"
import { cn } from "cn"

// A quiet text row rather than a button, so the cards read as suggestions; its `::after` stretches over the
// card, which makes the whole card the link while the link text stays its accessible name.
export const PROMPT_ACTION_CLASS =
  "inline-flex items-center gap-1.5 text-sm font-medium text-foreground outline-none after:absolute after:inset-0 [&_svg]:size-4 [&_svg]:text-(--tone) motion-safe:[&_svg]:transition-transform motion-safe:[&_svg]:duration-300 motion-safe:[&_svg]:ease-(--ease-out) group-hover:[&_svg]:translate-x-1"

/** Each card's accent; the colours live in tailwind.css under `.prompt-card[data-tone]`. */
export type PromptTone =
  | "dream-team"
  | "league"
  | "duel"
  | "birthday"
  | "email"
  | "support"
  | "recap"
  | "leaderboard"
  | "risers"
  | "readme"

type PromptCardProps = {
  tone: PromptTone
  icon: LucideIcon
  title: string
  text: string
  className?: string
  /** For a narrow row of cards: no large corner icon, so the copy can use the card's full width. */
  compact?: boolean
  /** The call-to-action link; it stretches over the card, so it must be the card's only interactive element. */
  children: ReactNode
}

/** A small suggestion card: icon, title, a line of copy and one link that stretches over the card. */
export function PromptCard({
  tone,
  icon: Icon,
  title,
  text,
  className,
  compact = false,
  children
}: PromptCardProps) {
  return (
    <section
      data-tone={tone}
      className={cn(
        "prompt-card prompt-lift surface group relative isolate flex flex-col gap-2 overflow-hidden py-4 outline-offset-2 outline-ring has-[a:focus-visible]:outline-2",
        compact ? "px-4" : "ps-5 pe-22",
        className
      )}
    >
      {/* The card's icon again, large in the bottom-right corner. The card's wide end padding keeps every line
          of copy out of that corner, and only the icon's outer edge is clipped, so the glyph stays recognisable. */}
      {compact ? null : (
        <Icon
          aria-hidden
          strokeWidth={1.75}
          className="prompt-card-icon pointer-events-none absolute -end-2 -bottom-2 -z-10 size-20 fill-[color-mix(in_oklab,var(--tone)_8%,transparent)] text-[color-mix(in_oklab,var(--tone)_22%,transparent)]"
        />
      )}
      <div className="flex flex-col gap-2">
        <h2 className="flex items-center gap-2.5 text-sm font-semibold">
          <span className="grid size-7 shrink-0 place-items-center rounded-md bg-[color-mix(in_oklab,var(--tone)_14%,transparent)] text-(--tone) ring-1 ring-[color-mix(in_oklab,var(--tone)_22%,transparent)] ring-inset">
            <Icon aria-hidden className="size-4" />
          </span>
          {title}
        </h2>
        <p className="text-sm text-balance text-muted-foreground">{text}</p>
      </div>
      <div className="mt-auto flex">{children}</div>
    </section>
  )
}
