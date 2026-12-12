import { Check, LoaderCircle } from "lucide-react"
import { cn } from "cn"

import type { ScoutingProfile } from "@/types/add-player.types"

import { avatarSrc } from "@/helpers/avatar-src"

import { Skeleton } from "@/components/ui/skeleton"
import * as m from "@/paraglide/messages.js"

/** Same order as the server stages; the last step is saving the card. */
const STEPS = [
  { id: "profile", label: m.add_step_profile },
  { id: "repos", label: m.add_step_repos },
  { id: "activity", label: m.add_step_activity },
  { id: "score", label: m.add_step_score }
] as const

const SCOUTING_STEP_COUNT = STEPS.length

type ScoutingProgressProps = {
  /** Index of the step in progress (starts at 0). */
  step: number
  /** Arrives when the profile step finishes; a skeleton holds its place until then. */
  profile: ScoutingProfile | null
}

/** List under the form while the card is prepared, showing the real steps coming from the server. */
export function ScoutingProgress({ step, profile }: ScoutingProgressProps) {
  return (
    // The list height opens from zero: the hero is vertically centered, so a sudden height
    // would make the title and input jump up at once; this way they glide into place.
    // The form's gap is taken with `-mt-2` and given back as `pt-2` inside, so it takes part in the opening too.
    <div className="-mt-2 grid grid-rows-[1fr] opacity-100 transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none starting:grid-rows-[0fr] starting:opacity-0">
      <div className="min-h-0 overflow-hidden">
        <div className="pt-2">
          <ScoutingCard step={step} profile={profile} />
        </div>
      </div>
    </div>
  )
}

function ScoutingCard({ step, profile }: ScoutingProgressProps) {
  const current = STEPS[step] ?? STEPS[0]

  return (
    // The edge is a `border`, not a `ring`: the outer `overflow-hidden` would clip a ring drawn as a shadow.
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      {/* Fixed row height: the list below does not shift when the profile arrives. */}
      <div className="flex h-9 items-center gap-3">
        {profile ? (
          <>
            <img
              src={avatarSrc(profile.avatarUrl, 36)}
              alt=""
              width={36}
              height={36}
              className="size-9 shrink-0 rounded-full bg-muted outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
            />
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-medium">{profile.name ?? profile.login}</span>
              <span className="truncate font-mono text-xs text-muted-foreground">
                @{profile.login}
              </span>
            </span>
          </>
        ) : (
          <>
            <Skeleton className="size-9 shrink-0 rounded-full" />
            <span className="flex flex-col gap-1.5">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-2.5 w-20" />
            </span>
          </>
        )}
        <span aria-hidden className="ms-auto font-mono text-xs text-muted-foreground tabular-nums">
          {step + 1}/{SCOUTING_STEP_COUNT}
        </span>
      </div>

      <p aria-live="polite" className="sr-only">
        {m.add_step_count({ current: step + 1, total: SCOUTING_STEP_COUNT })}: {current.label()}
      </p>

      <ol aria-hidden className="flex flex-col gap-2">
        {STEPS.map((item, index) => {
          const state = index < step ? "done" : index === step ? "active" : "pending"
          return (
            <li
              key={item.id}
              className={cn(
                "flex items-center gap-2.5 text-sm transition-colors duration-300",
                state !== "active" && "text-muted-foreground"
              )}
            >
              <span className="grid size-4 shrink-0 place-items-center">
                {state === "done" ? (
                  <Check className="size-4 text-primary" />
                ) : state === "active" ? (
                  <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />
                ) : (
                  <span className="size-1.5 rounded-full bg-current" />
                )}
              </span>
              {item.label()}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
