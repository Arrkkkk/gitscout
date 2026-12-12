import type { ReactNode } from "react"

import { cn } from "cn"

type PageHeaderProps = {
  title: ReactNode
  /** Small uppercase label above the title. */
  eyebrow?: ReactNode
  /** Description and extra info under the title. */
  children?: ReactNode
  /** Pages with a symmetric stage (duel) are centered; the others are left-aligned with the logo. */
  align?: "start" | "center"
  className?: string
}

/**
 * Shared header of inner pages: a single H1 size, optional top label and description. The home page's showcase
 * title is deliberately outside this and larger.
 */
export function PageHeader({
  title,
  eyebrow,
  children,
  align = "start",
  className
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        align === "center" && "items-center text-center",
        className
      )}
    >
      <div className={cn("flex flex-col gap-1.5", align === "center" && "items-center")}>
        {eyebrow ? (
          <p className="font-mono text-xs font-semibold tracking-widest text-muted-foreground uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h1>
      </div>
      {children}
    </div>
  )
}
