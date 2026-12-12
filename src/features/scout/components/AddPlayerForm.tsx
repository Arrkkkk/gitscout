import { useRef, useState } from "react"
import type { FormEvent, ReactNode } from "react"

import { useNavigate } from "@tanstack/react-router"
import { CornerDownLeft, LoaderCircle } from "lucide-react"
import { zodResolver } from "@hookform/resolvers/zod"
import { cn } from "cn"
import { Controller, useForm } from "react-hook-form"

import { CARD_FAILURE_REASONS } from "@/schemas/analytics.schema"
import type { CardRequestSource } from "@/schemas/analytics.schema"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ScoutingProgress } from "@/features/scout/components/ScoutingProgress"
import { errorText } from "@/features/scout/helpers/error-text"
import { useAddPlayer } from "@/features/scout/hooks/use-add-player"
import { useRecapStorySource } from "@/features/scout/hooks/use-recap-story-source"
import { addPlayerSchema } from "@/features/scout/schemas/player.schema"
import type { AddPlayerInput } from "@/features/scout/schemas/player.schema"
import type { ScoutingProfile, ScoutingStage } from "@/features/scout/types/add-player.types"
import * as m from "@/paraglide/messages.js"

/** When the server's stage finishes, move on to the next step. */
const NEXT_STEP = { profile: 1, repos: 2, activity: 3 } as const satisfies Record<
  ScoutingStage["stage"],
  number
>

type Progress = { step: number; profile: ScoutingProfile | null }

type AddPlayerFormProps = {
  /** Where the form sits, sent with the card request's analytics event. */
  source: CardRequestSource
  /** On a profile page that wasn't found, the username comes prefilled. */
  defaultUsername?: string
  /** In narrow boxes: a short button, and a single line of text instead of the step list while waiting. */
  compact?: boolean
  /** `command`: the home page hero; a single bar with a `github.com/` prefix, the button inside the field. */
  variant?: "default" | "command"
  /** Where the found or new card leads: its card page, or its recap with the story already playing. */
  destination?: "card" | "recap"
  /** The button's text; the card page's wording by default. */
  submitLabel?: string
  /** A second button beside the submit one, such as leaving the search; only the default variant shows it. */
  secondaryAction?: ReactNode
  /** Focuses the field on mount, for a search the person just opened on purpose. */
  autoFocus?: boolean
}

export function AddPlayerForm({
  source,
  defaultUsername = "",
  compact = false,
  variant = "default",
  destination = "card",
  submitLabel = m.add_submit(),
  secondaryAction,
  autoFocus = false
}: AddPlayerFormProps) {
  const navigate = useNavigate()
  const storySource = useRecapStorySource()
  const [progress, setProgress] = useState<Progress>({ step: 0, profile: null })
  // Stages only arrive while a new card is being scouted; an existing card comes back without any.
  const isNewCard = useRef(false)
  const addPlayer = useAddPlayer({
    source,
    onStage: (event) => {
      isNewCard.current = true
      setProgress((current) => ({
        step: Math.max(current.step, NEXT_STEP[event.stage]),
        profile: event.stage === "profile" ? event.profile : current.profile
      }))
    }
  })
  const form = useForm<AddPlayerInput>({
    resolver: zodResolver(addPlayerSchema),
    defaultValues: { username: defaultUsername }
  })

  const submit = async (values: AddPlayerInput) => {
    setProgress({ step: 0, profile: null })
    isNewCard.current = false
    try {
      const player = await addPlayer.mutateAsync(values.username)
      form.reset()
      if (destination === "recap") {
        // A story source in the history state plays the story at once instead of showing the cover first.
        await navigate({
          to: "/{-$lang}/u/$username/recap",
          params: { lang: getLangParam(), username: player.login },
          search: {},
          state: { recapFrom: storySource }
        })
        return
      }
      await navigate({
        to: "/{-$lang}/u/$username",
        params: { lang: getLangParam(), username: player.login },
        // A brand-new card opens with its reveal; looking up an existing card doesn't, but may offer to verify it.
        state: (previous) => ({
          ...previous,
          cardReveal: isNewCard.current,
          cardLookup: !isNewCard.current
        })
      })
    } catch (error) {
      // Only the error code is sent (e.g. github:not-found); the typed text is not.
      trackEvent({ name: "card_request_failed", reason: failureReason(error) })
      form.setError("root.server", { message: errorText(error) })
    }
  }
  // Wrapped per event so the ref is only read when the form is submitted, never during render.
  const onSubmit = (event: FormEvent<HTMLFormElement>) => void form.handleSubmit(submit)(event)

  const isSubmitting = form.formState.isSubmitting
  const progressList =
    isSubmitting && !compact ? (
      <ScoutingProgress step={progress.step} profile={progress.profile} />
    ) : null

  if (variant === "command") {
    return (
      <form onSubmit={onSubmit} noValidate className="flex w-full max-w-xl flex-col gap-2">
        <Controller
          name="username"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid} className="gap-1.5">
              <FieldLabel htmlFor={field.name} className="sr-only">
                {m.add_label()}
              </FieldLabel>
              {/* The whole bar behaves like the field: focus ring and error color sit on the outer box. */}
              <div
                className={cn(
                  "flex h-14 items-center rounded-xl bg-card py-1.5 ps-4 pe-1.5 ring-1 ring-input transition-shadow md:h-12 md:py-1 md:pe-1",
                  "focus-within:ring-[3px] focus-within:ring-ring focus-within:ring-offset-0",
                  fieldState.invalid && "ring-destructive focus-within:ring-destructive/40"
                )}
              >
                {/* The prefix is hidden on narrow screens to save room; the placeholder says what to type. */}
                <span
                  aria-hidden
                  className="hidden font-mono text-base text-muted-foreground sm:inline"
                >
                  github.com/
                </span>
                <Input
                  {...field}
                  id={field.name}
                  autoFocus={autoFocus}
                  placeholder={m.add_placeholder_handle()}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="h-full rounded-none border-0 bg-transparent px-0 font-mono text-base shadow-none focus-visible:ring-0 md:text-base dark:bg-transparent"
                  aria-invalid={fieldState.invalid}
                  aria-describedby={fieldState.invalid ? `${field.name}-error` : undefined}
                />
                <Button
                  type="submit"
                  size="lg"
                  disabled={isSubmitting}
                  aria-busy={isSubmitting}
                  className="ms-2 h-11 shrink-0 rounded-lg px-4 md:h-10"
                >
                  {isSubmitting ? (
                    <>
                      <LoaderCircle
                        aria-hidden
                        className="animate-spin motion-reduce:animate-none"
                      />
                      {m.add_preparing()}
                    </>
                  ) : (
                    <>
                      {submitLabel}
                      <kbd
                        aria-hidden
                        className="hidden size-5 place-items-center rounded-sm bg-primary-foreground/10 sm:grid"
                      >
                        <CornerDownLeft className="size-3" />
                      </kbd>
                    </>
                  )}
                </Button>
              </div>
              {fieldState.invalid ? (
                <FieldError id={`${field.name}-error`} errors={[fieldState.error]} />
              ) : null}
            </Field>
          )}
        />
        {progressList}
        <p role="alert" className="text-sm text-destructive empty:hidden">
          {form.formState.errors.root?.server?.message}
        </p>
      </form>
    )
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      // Compact sits in a box that already sets the width, so it lines up by that box rather than the screen.
      className={cn("flex w-full flex-col gap-2", compact ? "@container" : "max-w-2xl")}
    >
      <div
        className={cn(
          "flex flex-col gap-2",
          compact ? "@md:flex-row @md:items-start" : "sm:flex-row sm:items-start"
        )}
      >
        <Controller
          name="username"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid} className="flex-1 gap-1.5">
              <FieldLabel htmlFor={field.name} className="sr-only">
                {m.add_label()}
              </FieldLabel>
              <Input
                {...field}
                id={field.name}
                placeholder={m.add_placeholder()}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                className="h-11"
                aria-invalid={fieldState.invalid}
                aria-describedby={fieldState.invalid ? `${field.name}-error` : undefined}
              />
              {fieldState.invalid ? (
                <FieldError id={`${field.name}-error`} errors={[fieldState.error]} />
              ) : null}
            </Field>
          )}
        />
        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          // Keep the button width from shifting when the waiting text appears.
          className={cn("h-11 px-5", compact ? "@md:w-44" : "sm:w-48")}
        >
          {isSubmitting ? (
            <>
              <LoaderCircle aria-hidden className="animate-spin motion-reduce:animate-none" />
              {m.add_preparing()}
            </>
          ) : (
            submitLabel
          )}
        </Button>
        {secondaryAction}
      </div>
      {progressList}
      <p role="alert" className="text-sm text-destructive empty:hidden">
        {form.formState.errors.root?.server?.message}
      </p>
    </form>
  )
}

/** The error's code if it's one we track, else `other`; free text never reaches analytics. */
function failureReason(error: unknown): (typeof CARD_FAILURE_REASONS)[number] {
  const code = error instanceof Error ? error.message : ""
  return CARD_FAILURE_REASONS.find((reason) => reason === code) ?? "other"
}
