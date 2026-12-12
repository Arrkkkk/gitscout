import { BadgeCheck, Cake, Flag, Lightbulb, RefreshCw, Sparkles, Trophy, Users } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { cn } from "cn"

import { verifiedBenefits } from "@/helpers/verified-benefits"
import type { VerifiedBenefitId } from "@/helpers/verified-benefits"

const LOOKS: Record<VerifiedBenefitId, { icon: LucideIcon; tint: string }> = {
  verified: { icon: BadgeCheck, tint: "bg-verified/12 text-verified" },
  daily: { icon: RefreshCw, tint: "bg-primary/12 text-primary" },
  country: { icon: Flag, tint: "bg-destructive/12 text-destructive" },
  special: { icon: Sparkles, tint: "bg-github-star/15 text-github-star" },
  birthday: { icon: Cake, tint: "bg-chart-away/15 text-chart-away" },
  "dream-team": { icon: Users, tint: "bg-success/12 text-success" },
  league: { icon: Trophy, tint: "bg-chart-home/15 text-chart-home" },
  "score-tips": { icon: Lightbulb, tint: "bg-muted text-foreground" }
}

/** What signing in with GitHub gives, each with its own tinted icon; the sign-in panel and the FAQ share it. */
type VerifiedBenefitListProps = {
  /** `stacked`: one column on phones, for narrow spots such as an FAQ answer. */
  layout?: "grid" | "stacked"
  className?: string
}

export function VerifiedBenefitList({ layout = "grid", className }: VerifiedBenefitListProps) {
  return (
    <ul
      className={cn(
        "grid gap-x-6 gap-y-4",
        layout === "grid" ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-2",
        className
      )}
    >
      {verifiedBenefits().map(({ id, title, text }) => {
        const { icon: Icon, tint } = LOOKS[id]
        return (
          <li key={id} className="flex items-center gap-3 text-sm">
            <span
              className={cn("flex size-8 shrink-0 items-center justify-center rounded-md", tint)}
            >
              <Icon aria-hidden className="size-4" />
            </span>
            <span className="flex flex-col">
              <span className="font-medium">{title}</span>
              <span className="text-xs text-pretty text-muted-foreground">{text}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
