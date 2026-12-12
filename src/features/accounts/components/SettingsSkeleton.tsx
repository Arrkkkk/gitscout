import { Skeleton } from "@/components/ui/skeleton"
import * as m from "@/paraglide/messages.js"

/** One collapsed step of the profile form: the status circle, the title and the summary under it. */
function StepSkeleton() {
  return (
    <div className="flex items-center gap-3 border-t px-4 py-3.5">
      <Skeleton className="size-6 shrink-0 rounded-full" />
      <div className="flex flex-1 flex-col gap-1.5">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-24" />
      </div>
    </div>
  )
}

/**
 * Shown while the settings content loads. Same layout as `SettingsContent`: card preview and
 * special card picker on the left; stepped profile form, email preferences and README promo on the right.
 */
export function SettingsSkeleton() {
  return (
    <div aria-busy="true" className="grid items-start gap-8 md:grid-cols-[20rem_1fr]">
      <p role="status" className="sr-only">
        {m.page_loading()}
      </p>
      <aside aria-hidden className="flex flex-col items-center gap-3">
        <Skeleton className="h-120 w-80 max-w-full rounded-[28px]" />
        <Skeleton className="h-10 w-64 rounded-md" />
        <Skeleton className="h-3 w-24" />
      </aside>
      <div aria-hidden className="flex min-w-0 flex-col gap-6">
        {/* The completion meter and the four steps, then the email choices and the README teaser. */}
        <div className="surface flex flex-col">
          <div className="flex flex-col gap-3 p-4">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-1.5 w-full rounded-full" />
          </div>
          <StepSkeleton />
          <StepSkeleton />
          <StepSkeleton />
          <StepSkeleton />
        </div>
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-56 w-full rounded-xl" />
      </div>
    </div>
  )
}
