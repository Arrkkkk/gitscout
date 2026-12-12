import type { ReactNode } from "react"

import { LostCard } from "@/components/shared/LostCard"

type SectionNotFoundProps = {
  /** The lost card's name line, e.g. "@octocat" or "Lost league". */
  cardName: string
  cardSubtitle: string
  title: string
  description: string
  /** The next steps under the text: a form or links. */
  children: ReactNode
}

/** The 404 layout shared by pages whose address names something that doesn't exist: the lost card beside the text. */
export function SectionNotFound({
  cardName,
  cardSubtitle,
  title,
  description,
  children
}: SectionNotFoundProps) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-12 px-4 py-16 outline-none sm:px-6 md:grid-cols-[auto_1fr] md:gap-16 md:py-24"
    >
      <meta name="robots" content="noindex" />
      <div className="flex justify-center">
        <LostCard name={cardName} subtitle={cardSubtitle} />
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <p className="font-mono text-xs font-semibold tracking-widest text-muted-foreground">404</p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance break-words sm:text-4xl">
          {title}
        </h1>
        <p className="max-w-lg font-mono text-balance text-muted-foreground">{description}</p>
        <div className="mt-2 flex flex-wrap gap-3">{children}</div>
      </div>
    </main>
  )
}
