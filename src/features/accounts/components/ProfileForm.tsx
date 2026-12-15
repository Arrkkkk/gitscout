import { useEffect, useEffectEvent } from "react"
import type { ReactNode } from "react"

import { useLocation, useNavigate } from "@tanstack/react-router"
import { ArrowRight, Check, ChevronDown, Globe } from "lucide-react"
import { useViraMask } from "@virastack/mask"
import { cn } from "cn"
import { Controller, useFormState, useWatch } from "react-hook-form"
import type { UseFormReturn } from "react-hook-form"
import { toast } from "sonner"

import type { CardOccasion } from "@/types/card-preview.types"
import { GENDERS } from "@/constants/account.constants"
import { COUNTRY_FLAG_URLS, FLAG_CLASS } from "@/constants/country-flag.constants"
import { FIELD_TRIGGER_CLASS } from "@/constants/form.constants"
import { COUNTRIES } from "@/constants/player-country.constants"
import type { CountryCode } from "@/constants/player-country.constants"
import { DREAM_TEAM_SIZE } from "@/constants/profile.constants"
import { TEAM_NAMES, TEAMS } from "@/constants/team.constants"
import type { ProfileField } from "@/schemas/analytics.schema"
import type {
  ProfileDetailsInput,
  ProfileFormInput,
  ProfileFormValues
} from "@/schemas/profile.schema"

import { trackEvent } from "@/lib/analytics"
import { reportError } from "@/lib/report-error"
import { isGithubStar } from "@/helpers/github-star"
import { countryName } from "@/helpers/player-country"
import { profileCompletion } from "@/helpers/profile-completion"
import { withRateLimitRetry } from "@/helpers/rate-limit-retry"

import { PROFILE_MASKS } from "@/hooks/use-profile-form"
import { useSerialQueue } from "@/hooks/use-serial-queue"
import { useUpdateBirthDate } from "@/hooks/use-update-birth-date"
import { useUpdateProfileCountry } from "@/hooks/use-update-profile-country"
import { useUpdateProfileDetails } from "@/hooks/use-update-profile-details"

import { FlagImage } from "@/components/shared/FlagImage"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { Field, FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { BirthDateField } from "@/features/accounts/components/BirthDateField"
import { CardFaceField } from "@/features/accounts/components/CardFaceField"
import { DreamTeamField } from "@/features/accounts/components/DreamTeamField"
import { FavoriteTeamField } from "@/features/accounts/components/FavoriteTeamField"
import { FieldHeading } from "@/features/accounts/components/FieldHeading"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/** The "no choice" value in radio groups: automatic for country, unspecified for gender. */
const NONE = "none"

const GENDER_LABELS = {
  female: m.gender_female,
  male: m.gender_male
} as const satisfies Record<(typeof GENDERS)[number], () => string>

const formatDate = (value: string) =>
  new Intl.DateTimeFormat(getLocale(), { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${value}T00:00:00Z`)
  )

/** Optional fields saved in a single request. */
const DETAIL_FIELDS = ["city", "gender", "dreamTeam", "favoriteTeam", "cardFace"] as const

/** Each form field's name in the profile analytics. */
const FIELD_EVENTS = {
  country: "country",
  birthDate: "birth_date",
  city: "city",
  gender: "gender",
  dreamTeam: "dream_team",
  favoriteTeam: "favorite_team",
  cardFace: "card_face"
} as const satisfies Record<keyof ProfileFormValues, ProfileField>

const sameValue = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** The country listed first, above the alphabetical list. */
const PINNED_COUNTRY: CountryCode = "TR"

/** Two fields side by side: stacked on narrow screens, two equal columns on wide ones. */
const PAIR_CLASS = "grid items-start gap-x-6 gap-y-5 sm:grid-cols-2"

/** The steps, in the order the profile setup asks too: the team first, as it changes the card at once. */
const STEPS = ["team", "place", "about", "dream"] as const

type Step = (typeof STEPS)[number]

/** Which step holds each field, to open the step of a field that failed validation. */
const FIELD_STEPS = {
  favoriteTeam: "team",
  cardFace: "team",
  country: "place",
  city: "place",
  gender: "about",
  birthDate: "about",
  dreamTeam: "dream"
} as const satisfies Record<keyof ProfileFormValues, Step>

const STEP_TITLES = {
  team: m.setup_team_title,
  place: m.setup_place_title,
  about: m.setup_personal_title,
  dream: m.dream_team_label
} as const satisfies Record<Step, () => string>

const stepId = (step: Step) => `profile-step-${step}`

type ProfileFormProps = {
  form: UseFormReturn<ProfileFormInput, unknown, ProfileFormValues>
  /** The person's own username; they cannot add themselves to their dream team. */
  login: string
  /** The country the saved card shows, read from the GitHub location when none was chosen. */
  cardCountry?: CountryCode
  /** The special card the card preview shows; `null` is the real card. */
  cardPreview?: CardOccasion | null
  /** To switch from the Women's Day preview back to the real card when the female selection is cleared. */
  onCardPreviewChange?: (occasion: CardOccasion | null) => void
  /** Content placed left of the button bar; on narrow screens the button that opens the card preview. */
  footerStart?: ReactNode
}

/**
 * The profile as four short steps, each with what's filled shown on its row; the first unfilled one opens.
 * Every field still saves through one `persist`, sending only what changed, from a step's button or the
 * Save bar. Each rule is checked again on the server; `min`, `max` and the mask only stop wrong input early.
 */
export function ProfileForm({
  form,
  login,
  cardCountry,
  cardPreview = null,
  onCardPreviewChange,
  footerStart
}: ProfileFormProps) {
  const updateCountry = useUpdateProfileCountry()
  const updateBirthDate = useUpdateBirthDate()
  const updateDetails = useUpdateProfileDetails()
  const masks = useViraMask(form, PROFILE_MASKS)
  const { isDirty, isSubmitting, errors, defaultValues } = useFormState({ control: form.control })
  // The permanent card choice knows the form's (not yet saved) favorite team.
  const draft = useWatch({ control: form.control })

  // The meter and the ticks follow what is saved, so an unsaved pick never reads as done.
  const saved = {
    favoriteTeam: defaultValues?.favoriteTeam ?? null,
    country: defaultValues?.country ?? cardCountry ?? null,
    city: defaultValues?.city ?? "",
    birthDate: defaultValues?.birthDate ?? "",
    dreamTeam: (defaultValues?.dreamTeam ?? []).filter((entry) => entry !== undefined)
  }
  const completion = profileCompletion(saved)
  const stepDone: Record<Step, boolean> = {
    team: saved.favoriteTeam !== null,
    place: !completion.missing.includes("country") && !completion.missing.includes("city"),
    about: saved.birthDate !== "",
    dream: saved.dreamTeam.length > 0
  }
  // The open step lives in the address as its hash (`/settings#dream`), so a link can open one and the address
  // always says which is open; with every step closed the hash goes away.
  const navigate = useNavigate()
  const hash = useLocation({ select: (location) => location.hash })
  const hashStep = STEPS.find((step) => step === hash)
  const openSteps: Step[] = hashStep ? [hashStep] : []
  const setOpenSteps = (steps: Step[]) =>
    void navigate({
      to: ".",
      hash: steps[0] ?? "",
      replace: true,
      resetScroll: false,
      hashScrollIntoView: false
    })
  // Once, on arrival: a step asked for by a link scrolls into view, as it may sit below the fold; with none asked
  // for, the first unfilled step opens. Later changes come from clicks.
  const arrive = useEffectEvent(() => {
    if (hashStep) {
      document.getElementById(stepId(hashStep))?.scrollIntoView({ block: "start" })
      return
    }
    const first = STEPS.find((step) => !stepDone[step])
    if (first) setOpenSteps([first])
  })
  useEffect(() => arrive(), [])

  // A dirty form with every step closed still needs a way to save: the bar.
  const barSaves = isDirty && openSteps.length === 0

  // Squad saves shown as done before they land leave one at a time, in the order they were made.
  const enqueueDreamTeam = useSerialQueue()

  /**
   * A change to the squad alone counts as saved at once, and is sent behind it: dragging picks into order should
   * not wait on the server. If the save fails the squad stays as arranged, counts as unsaved again and the error
   * shows under the form, with its step open.
   */
  const persistDreamTeam = (before: string[], after: string[]) => {
    form.resetField("dreamTeam", { defaultValue: after })
    toast.success(m.owner_saved())
    enqueueDreamTeam(() =>
      withRateLimitRetry(() => updateDetails.mutateAsync({ dreamTeam: after }))
    )
      .then(() => trackEvent({ name: "profile_updated", field: "dream_team", from: "settings" }))
      .catch((error: unknown) => {
        reportError(error, "Could not save the dream team")
        const current = form.getValues("dreamTeam")
        form.resetField("dreamTeam", { defaultValue: before })
        form.setValue("dreamTeam", current, { shouldDirty: true })
        form.setError("root.server", { message: m.profile_save_failed() })
        setOpenSteps(["dream"])
      })
  }

  /** Saves the changed fields in order and stops at a failed step. `true` if all were saved. */
  const persist = async (values: ProfileFormValues): Promise<boolean> => {
    const defaults = form.formState.defaultValues ?? {}
    const changed = <TKey extends keyof ProfileFormValues>(key: TKey) =>
      !sameValue(values[key], defaults[key])

    const changedKeys = (Object.keys(values) as (keyof ProfileFormValues)[]).filter(changed)
    if (changedKeys.length === 1 && changedKeys[0] === "dreamTeam") {
      persistDreamTeam(
        (defaults.dreamTeam ?? []).filter((entry) => entry !== undefined),
        values.dreamTeam
      )
      return true
    }

    const steps: {
      run: () => Promise<void>
      fields: (keyof ProfileFormValues)[]
      error: string
    }[] = []
    if (changed("country")) {
      steps.push({
        run: () => updateCountry.mutateAsync(values.country),
        fields: ["country"],
        error: m.owner_save_failed()
      })
    }
    const detailFields = DETAIL_FIELDS.filter((key) => changed(key))
    const details: ProfileDetailsInput = {
      ...(changed("city") ? { city: values.city } : {}),
      ...(changed("gender") ? { gender: values.gender } : {}),
      ...(changed("dreamTeam") ? { dreamTeam: values.dreamTeam } : {}),
      ...(changed("favoriteTeam") ? { favoriteTeam: values.favoriteTeam } : {}),
      ...(changed("cardFace") ? { cardFace: values.cardFace } : {})
    }
    if (detailFields.length > 0) {
      steps.push({
        run: () => updateDetails.mutateAsync(details),
        fields: detailFields,
        error: m.profile_save_failed()
      })
    }
    if (values.birthDate !== "" && changed("birthDate")) {
      steps.push({
        run: () => updateBirthDate.mutateAsync(values.birthDate),
        fields: ["birthDate"],
        error: m.birth_date_save_failed()
      })
    }

    for (const step of steps) {
      try {
        // Steps save one after another, so a quick second save can meet the server's three-second limit.
        await withRateLimitRetry(step.run)
      } catch (error) {
        reportError(error, "Could not save the profile")
        // The error is shown in the form. Steps saved before it now count as "unchanged".
        form.setError("root.server", { message: step.error })
        return false
      }
      for (const field of step.fields) {
        form.resetField(field, { defaultValue: values[field] })
        trackEvent({ name: "profile_updated", field: FIELD_EVENTS[field], from: "settings" })
      }
    }
    toast.success(m.owner_saved())
    return true
  }

  // A field that fails validation may sit in a closed step; its step opens so the error is seen.
  const openInvalid = (invalid: Partial<Record<keyof ProfileFormValues, unknown>>) => {
    const field = (Object.keys(invalid) as (keyof ProfileFormValues)[]).find(
      (key) => key in FIELD_STEPS
    )
    if (field) setOpenSteps([FIELD_STEPS[field]])
  }

  const onSubmit = form.handleSubmit(async (values) => {
    await persist(values)
  }, openInvalid)

  /** Saves what changed, if anything, then opens the next step; the last one closes. */
  const continueFrom = (step: Step) =>
    form.handleSubmit(async (values) => {
      if (form.formState.isDirty && !(await persist(values))) return
      const next = STEPS[STEPS.indexOf(step) + 1]
      setOpenSteps(next ? [next] : [])
    }, openInvalid)()

  const summaries: Record<Step, string | null> = {
    team: draft.favoriteTeam
      ? draft.cardFace === "team"
        ? m.card_face_team({ team: TEAM_NAMES[draft.favoriteTeam] })
        : TEAM_NAMES[draft.favoriteTeam]
      : null,
    place:
      [
        // "From GitHub" still shows the country the card reads from the GitHub location.
        draft.country ? countryName(draft.country) : cardCountry ? countryName(cardCountry) : null,
        draft.city?.trim() || null
      ]
        .filter(Boolean)
        .join(" · ") || null,
    about:
      [
        draft.gender ? GENDER_LABELS[draft.gender]() : null,
        draft.birthDate ? formatDate(draft.birthDate) : null
      ]
        .filter(Boolean)
        .join(" · ") || null,
    dream:
      draft.dreamTeam && draft.dreamTeam.length > 0
        ? m.settings_dream_team_summary({ count: draft.dreamTeam.length, size: DREAM_TEAM_SIZE })
        : null
  }

  const stepFields: Record<Step, ReactNode> = {
    team: (
      <div className={PAIR_CLASS}>
        <div className="flex flex-col gap-2">
          <FieldHeading id="team-label" label={m.team_label()} info={m.team_hint()} />
          <Controller
            name="favoriteTeam"
            control={form.control}
            render={({ field }) => (
              <FavoriteTeamField
                value={field.value}
                onChange={(next) => {
                  field.onChange(next)
                  // If a team card is being previewed, it switches to the new team's card; when the team is cleared it returns to the real card.
                  if (cardPreview && TEAMS.some((team) => team === cardPreview)) {
                    onCardPreviewChange?.(next)
                  }
                  // When the team is removed, the permanent team card choice also reverts to the real card.
                  if (!next && form.getValues("cardFace") === "team") {
                    form.setValue("cardFace", null, { shouldDirty: true })
                  }
                }}
                disabled={isSubmitting}
              />
            )}
          />
        </div>

        <div className="flex flex-col gap-2">
          <FieldHeading
            id="card-face-label"
            label={m.card_face_label()}
            info={m.card_face_hint()}
          />
          <Controller
            name="cardFace"
            control={form.control}
            render={({ field }) => (
              <CardFaceField
                value={field.value}
                team={draft.favoriteTeam ?? null}
                githubStar={isGithubStar(login)}
                onChange={(next) => {
                  field.onChange(next)
                  // The chosen permanent face shows right away in the preview on the left.
                  const preview = next === "team" ? (draft.favoriteTeam ?? null) : next
                  onCardPreviewChange?.(preview)
                }}
                disabled={isSubmitting}
              />
            )}
          />
        </div>
      </div>
    ),
    place: (
      <div className={PAIR_CLASS}>
        <div className="flex flex-col gap-2">
          <FieldHeading
            id="country-label"
            label={m.owner_country_label()}
            info={m.owner_country_hint()}
          />
          <Controller
            name="country"
            control={form.control}
            render={({ field }) => (
              <CountryField value={field.value} onChange={field.onChange} disabled={isSubmitting} />
            )}
          />
        </div>

        <Field data-invalid={errors.city ? true : undefined} className="gap-2">
          <FieldHeading
            id="city-label"
            htmlFor="profile-city"
            label={m.city_label()}
            info={m.city_hint()}
            isPrivate
          />
          <Input
            {...masks.city}
            id="profile-city"
            placeholder={m.city_placeholder()}
            disabled={isSubmitting}
            aria-invalid={errors.city ? true : undefined}
            aria-describedby={errors.city ? "profile-city-error" : undefined}
          />
          {errors.city ? <FieldError id="profile-city-error" errors={[errors.city]} /> : null}
        </Field>
      </div>
    ),
    about: (
      <div className={PAIR_CLASS}>
        <Controller
          name="gender"
          control={form.control}
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <FieldHeading
                id="gender-label"
                label={m.gender_label()}
                info={m.gender_hint()}
                isPrivate
              />
              <RadioGroup
                aria-labelledby="gender-label"
                value={field.value ?? NONE}
                onValueChange={(value) => {
                  const next = GENDERS.find((gender) => gender === value) ?? null
                  field.onChange(next)
                  // The Women's Day card is previewed only while female is selected; it returns to the real card when the selection changes.
                  if (next !== "female" && cardPreview === "womens-day") {
                    onCardPreviewChange?.(null)
                  }
                }}
                disabled={isSubmitting}
                className="flex min-h-9 w-auto flex-wrap items-center gap-x-5 gap-y-2"
              >
                {GENDERS.map((gender) => (
                  <Label key={gender} className="flex items-center gap-2 text-sm font-normal">
                    <RadioGroupItem value={gender} />
                    {GENDER_LABELS[gender]()}
                  </Label>
                ))}
                <Label className="flex items-center gap-2 text-sm font-normal">
                  <RadioGroupItem value={NONE} />
                  {m.gender_unset()}
                </Label>
              </RadioGroup>
            </div>
          )}
        />

        <div className="flex flex-col gap-2">
          <FieldHeading
            id="birth-label"
            label={m.birth_date_label()}
            info={m.birth_date_hint()}
            isPrivate
          />
          <Controller
            name="birthDate"
            control={form.control}
            render={({ field }) => (
              <BirthDateField
                value={field.value}
                onChange={field.onChange}
                disabled={isSubmitting}
              />
            )}
          />
        </div>
      </div>
    ),
    dream: (
      <Controller
        name="dreamTeam"
        control={form.control}
        render={({ field }) => (
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-4">
              <p className="text-xs text-balance text-muted-foreground">
                {m.dream_team_hint({ size: DREAM_TEAM_SIZE })}
              </p>
              <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                {m.dream_team_count({ count: field.value.length, size: DREAM_TEAM_SIZE })}
              </span>
            </div>
            <DreamTeamField
              value={field.value}
              onChange={field.onChange}
              ownLogin={login}
              disabled={isSubmitting}
            />
          </div>
        )}
      />
    )
  }

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-labelledby="profile-heading"
      // On narrow screens the sticky bar supplies the bottom spacing; if the form adds it too, the space below the buttons ends up larger than above.
      className="surface flex flex-col"
    >
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="profile-heading" className="text-base font-semibold">
            {completion.percent === 100
              ? m.settings_completion_done()
              : m.settings_completion({ percent: completion.percent })}
          </h2>
          <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
            {m.settings_completion_count({ done: completion.done, total: completion.total })}
          </span>
        </div>
        <div
          role="progressbar"
          aria-labelledby="profile-heading"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={completion.percent}
          className="h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none",
              completion.percent === 100 ? "bg-success" : "bg-primary"
            )}
            style={{ width: `${completion.percent}%` }}
          />
        </div>
      </div>

      <Accordion
        value={openSteps}
        onValueChange={(value) =>
          setOpenSteps(value.filter((step): step is Step => STEPS.includes(step)))
        }
        className="border-t"
      >
        {STEPS.map((step, index) => {
          const done = stepDone[step]
          const last = index === STEPS.length - 1
          return (
            <AccordionItem
              key={step}
              id={stepId(step)}
              value={step}
              className="scroll-mt-20 border-b last:border-b-0"
            >
              <AccordionTrigger className="items-center gap-3 rounded-none px-4 py-3.5 hover:bg-muted/40 hover:no-underline focus-visible:ring-inset">
                <span
                  aria-hidden
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs",
                    done ? "border-success/40 bg-success/15 text-success" : "text-muted-foreground"
                  )}
                >
                  {done ? <Check className="size-3.5" /> : index + 1}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm font-medium">{STEP_TITLES[step]()}</span>
                  <span className="truncate text-xs font-normal text-muted-foreground">
                    {summaries[step] ?? m.settings_step_empty()}
                  </span>
                </span>
              </AccordionTrigger>
              <AccordionContent className="flex flex-col gap-5 px-4 pt-4 pb-5">
                {stepFields[step]}
                <div className="flex justify-end gap-2">
                  {isDirty && !isSubmitting ? (
                    <Button type="button" size="sm" variant="ghost" onClick={() => form.reset()}>
                      {m.settings_cancel()}
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant={isDirty ? "default" : "outline"}
                    disabled={isSubmitting}
                    onClick={() => void continueFrom(step)}
                  >
                    {isDirty
                      ? last
                        ? m.settings_step_save_finish()
                        : m.settings_step_save_next()
                      : last
                        ? m.settings_step_close()
                        : m.settings_step_next()}
                    {!last ? <ArrowRight aria-hidden /> : null}
                  </Button>
                </div>
              </AccordionContent>
            </AccordionItem>
          )
        })}
      </Accordion>

      {errors.root?.server ? (
        <p role="alert" className="px-4 pt-4 text-sm text-destructive">
          {errors.root.server.message}
        </p>
      ) : null}

      {/* While a step is open its own button saves, so the bar only carries Save once every step is closed. On
          narrow screens the bar sticks to the bottom and also holds the card preview button. */}
      {barSaves || footerStart ? (
        <div
          className={cn(
            "flex items-center justify-end gap-2 border-t p-4 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:rounded-b-xl max-md:bg-card max-md:pb-[max(1rem,env(safe-area-inset-bottom))]",
            !barSaves && "md:hidden"
          )}
        >
          {footerStart ? <div className="me-auto">{footerStart}</div> : null}
          {barSaves && !isSubmitting ? (
            <Button type="button" size="sm" variant="ghost" onClick={() => form.reset()}>
              {m.settings_cancel()}
            </Button>
          ) : null}
          {barSaves ? (
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting ? m.settings_saving() : m.settings_save()}
            </Button>
          ) : null}
        </div>
      ) : null}
    </form>
  )
}

type CountryFieldProps = {
  value: CountryCode | null
  onChange: (country: CountryCode | null) => void
  disabled: boolean
}

/** Country picker shared by the settings form and the profile setup; needs a `country-label` element. */
export function CountryField({ value, onChange, disabled }: CountryFieldProps) {
  const collator = new Intl.Collator(getLocale())
  // Türkiye leads the list: most of the players are from there. The rest follow in alphabetical order.
  const countries = COUNTRIES.filter((country) => country !== PINNED_COUNTRY).sort((a, b) =>
    collator.compare(countryName(a), countryName(b))
  )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        type="button"
        aria-labelledby="country-label country-value"
        disabled={disabled}
        className={FIELD_TRIGGER_CLASS}
      >
        <span className="flex min-w-0 items-center gap-2">
          {value ? (
            <FlagImage src={COUNTRY_FLAG_URLS[value]} className={FLAG_CLASS} />
          ) : (
            <Globe aria-hidden />
          )}
          <span id="country-value" className="truncate">
            {value ? countryName(value) : m.owner_country_auto()}
          </span>
        </span>
        <ChevronDown aria-hidden className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-80 w-auto min-w-56 overscroll-contain">
        <DropdownMenuRadioGroup
          value={value ?? NONE}
          onValueChange={(next) => onChange(COUNTRIES.find((country) => country === next) ?? null)}
        >
          <DropdownMenuRadioItem value={NONE} closeOnClick>
            {m.owner_country_auto()}
          </DropdownMenuRadioItem>
          <DropdownMenuSeparator />
          <DropdownMenuRadioItem value={PINNED_COUNTRY} closeOnClick>
            <FlagImage src={COUNTRY_FLAG_URLS[PINNED_COUNTRY]} className={FLAG_CLASS} />
            <span className="whitespace-nowrap">{countryName(PINNED_COUNTRY)}</span>
          </DropdownMenuRadioItem>
          <DropdownMenuSeparator />
          {countries.map((country) => {
            return (
              <DropdownMenuRadioItem key={country} value={country} closeOnClick>
                <FlagImage src={COUNTRY_FLAG_URLS[country]} className={FLAG_CLASS} />
                <span className="whitespace-nowrap">{countryName(country)}</span>
              </DropdownMenuRadioItem>
            )
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
