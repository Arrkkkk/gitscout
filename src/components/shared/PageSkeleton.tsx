import type { ReactNode } from "react"

import * as m from "@/paraglide/messages.js"

type PageSkeletonProps = {
  className: string
  /** Read out while the page loads. */
  label?: string
  children: ReactNode
}

/** The main landmark of a route's loading state, announcing `label` to screen readers. */
export function PageSkeleton({ className, label = m.page_loading(), children }: PageSkeletonProps) {
  return (
    <main id="main-content" tabIndex={-1} aria-busy="true" className={className}>
      <p role="status" className="sr-only">
        {label}
      </p>
      {children}
    </main>
  )
}
