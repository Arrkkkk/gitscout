import { useState } from "react"

import { Link } from "@tanstack/react-router"
import { ArrowLeft, Ban, Check, ChevronDown, MapPin, Mars, Trophy, Venus, X } from "lucide-react"
import { cn } from "cn"

import type { CardOccasion } from "@/types/card-preview.types"
import type { ListPlayer } from "@/types/player.types"
import type { Gender } from "@/constants/account.constants"
import { FLAG_CLASS } from "@/constants/country-flag.constants"
import { FIELD_TRIGGER_CLASS } from "@/constants/form.constants"
import type { CountryCode } from "@/constants/player-country.constants"
import { CITY_LENGTH } from "@/constants/profile.constants"
import { TEAM_COUNTRY_FLAG_URLS, TEAM_COUNTRY_NAMES } from "@/constants/team-country.constants"
import { TEAM_NAMES } from "@/constants/team.constants"
import type { Team, TeamCountry } from "@/constants/team.constants"
import type { ProfileField } from "@/schemas/analytics.schema"
import { profileFormSchema } from "@/schemas/profile.schema"

import { trackEvent } from "@/lib/analytics"
import type { PublicViewer } from "@/lib/auth.functions"
import { reportError } from "@/lib/report-error"
import { getLangParam } from "@/helpers/localized-url"
import { playerCountry } from "@/helpers/player-country"
import { withRateLimitRetry } from "@/helpers/rate-limit-retry"
import { sortedTeamCountries, sortedTeams } from "@/helpers/team-sort"

import { useEmailPrefs } from "@/hooks/use-email-prefs"
import { useUpdateBirthDate } from "@/hooks/use-update-birth-date"
import { useUpdateEmailPrefs } from "@/hooks/use-update-email-prefs"
import { useUpdateProfileCountry } from "@/hooks/use-update-profile-country"
import { useUpdateProfileDetails } from "@/hooks/use-update-profile-details"

import { BirthDateField } from "@/components/shared/account/BirthDateField"
import { EmailPrefsFields } from "@/components/shared/account/EmailPrefsFields"
import { CountryField } from "@/components/shared/account/ProfileForm"
import { FlagImage } from "@/components/shared/FlagImage"
import { TeamCrest } from "@/components/shared/icons/TeamCrest"
import { PlayerCard } from "@/components/shared/player/PlayerCard"
import { Button, buttonVariants } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PROFILE_SETUP_STEPS } from "@/features/profile/constants/profile-setup.constants"
import type { ProfileSetupStep } from "@/features/profile/constants/profile-setup.constants"
import { TURKEY_CITIES } from "@/features/profile/constants/turkey-cities.constants"
import * as m from "@/paraglide/messages.js"

/** Radio value for "rather not say". */
const NONE = "none"

const GENDER_LABELS = {
  female: m.gender_female,
  male: m.gender_male
} as const satisfies Record<Gender, () => string>

/** The gender toggles, with "rather not say" last. */
const GENDER_CHOICES = [
  {
    value: "female",
    Icon: Venus,
    label: m.gender_female,
    tone: "text-rose-500 data-checked:border-rose-500 data-checked:bg-rose-500/15"
  },
  {
    value: "male",
    Icon: Mars,
    label: m.gender_male,
    tone: "text-sky-500 data-checked:border-sky-500 data-checked:bg-sky-500/15"
  },
  {
    value: null,
    Icon: Ban,
    label: m.gender_unset,
    tone: "text-muted-foreground data-checked:border-foreground data-checked:bg-muted data-checked:text-foreground"
  }
] as const satisfies readonly {
  value: Gender | null
  Icon: unknown
  label: () => string
  tone: string
}[]

/** A tile in the team choice. */
const CHOICE_CLASS =
  "flex min-h-12 items-center rounded-lg border px-3 py-2 text-sm transition-colors outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
const CHOICE_SELECTED_CLASS = "border-foreground bg-muted font-medium"

/** The steps the counter counts; the closing screen isn't one of them. */
const COUNTED_STEPS = PROFILE_SETUP_STEPS.length - 1

/** One save of a setup step, and the profile field it writes. */
type Save = { field: ProfileField; run: () => Promise<unknown> }

type ProfileSetupProps = {
  player: ListPlayer
  viewer: PublicViewer | null
  /** Development preview: every step works, nothing is saved. */
  preview: boolean
  /** Shows the picked team's card on the profile before and after it's saved. */
  onPreviewFace: (face: CardOccasion | null) => void
  /** Shows the picked country's flag on the card; `null` is "from GitHub", `undefined` drops the preview. */
  onPreviewCountry: (country: CountryCode | null | undefined) => void
  onClose: () => void
}

/**
 * An optional four-step setup on the owner's profile: team (which turns the card into the team card), place,
 * the private details, and the opt-in emails. Each step saves on its own, so leaving halfway keeps what was filled; every step can be
 * skipped and the box closed for good.
 */
export function ProfileSetup({
  player,
  viewer,
  preview,
  onPreviewFace,
  onPreviewCountry,
  onClose
}: ProfileSetupProps) {
  const updateDetails = useUpdateProfileDetails()
  const updateCountry = useUpdateProfileCountry()
  const updateBirthDate = useUpdateBirthDate()
  const updateEmail = useUpdateEmailPrefs()
  // The preview has no account to read, so it starts from the defaults: both off.
  const { prefs: savedEmail } = useEmailPrefs(!preview)

  // The preview has no signed-in owner, so it starts from the country the card already shows.
  const savedCountry = (viewer?.country ??
    (preview ? playerCountry(player) : undefined) ??
    null) as CountryCode | null
  const [step, setStep] = useState<ProfileSetupStep>("team")
  const [team, setTeam] = useState<Team | null>(viewer?.favoriteTeam ?? null)
  // The team card is offered, not forced: someone can name their team and keep the usual card.
  const [teamCard, setTeamCard] = useState(true)
  // Opens on the first tab of the page language's alphabetical order, the same for everyone.
  const [teamCountry, setTeamCountry] = useState<TeamCountry>(
    () => sortedTeamCountries()[0] ?? "turkey"
  )
  const [country, setCountry] = useState<CountryCode | null>(savedCountry)
  const [city, setCity] = useState(viewer?.city ?? "")
  const [cityError, setCityError] = useState<string | null>(null)
  const [gender, setGender] = useState<Gender | null>(viewer?.gender ?? null)
  const [birthDate, setBirthDate] = useState("")
  // Opt-in: unticked until the owner ticks it, or what they chose before.
  const [email, setEmail] = useState<{ weekly: boolean; news: boolean } | null>(null)
  const emailValue = email ?? savedEmail
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const stepIndex = PROFILE_SETUP_STEPS.indexOf(step)
  // "From GitHub" still counts as Türkiye when the GitHub location says so.
  const inTurkey = (country ?? playerCountry(player)) === "TR"
  const birthSaved = Boolean(viewer?.birthDate)

  const back = () => {
    setError(null)
    setStep(PROFILE_SETUP_STEPS[stepIndex - 1] ?? "team")
  }

  const next = () => {
    setError(null)
    setStep(PROFILE_SETUP_STEPS[stepIndex + 1] ?? "done")
  }

  // Skipping the team step drops the unsaved pick from the card too.
  const skip = () => {
    if (!preview) trackEvent({ name: "profile_setup", step, action: "skipped" })
    if (step === "team") {
      setTeam(viewer?.favoriteTeam ?? null)
      onPreviewFace(null)
    }
    if (step === "place") {
      setCountry(savedCountry)
      onPreviewCountry(undefined)
    }
    next()
  }

  /** Runs the step's saves, or nothing in the preview, then moves on; a failure keeps the step open. */
  const saveAndContinue = async (saves: Save[]) => {
    setSaving(true)
    setError(null)
    try {
      if (!preview) {
        for (const save of saves) {
          await withRateLimitRetry(save.run)
          trackEvent({ name: "profile_updated", field: save.field, from: "setup" })
        }
        trackEvent({ name: "profile_setup", step, action: "saved" })
      }
      next()
    } catch (saveError) {
      reportError(saveError, "Could not save the profile setup step")
      setError(m.profile_save_failed())
    } finally {
      setSaving(false)
    }
  }

  /** Closing counts where the box was left: mid-way, or from its last screen. */
  const close = () => {
    if (!preview) trackEvent({ name: "profile_setup", step, action: "closed" })
    onClose()
  }

  const pickCountry = (picked: CountryCode | null) => {
    setCountry(picked)
    onPreviewCountry(picked)
  }

  const pickTeam = (picked: Team) => {
    setTeam(picked)
    onPreviewFace(teamCard ? picked : null)
  }

  const toggleTeamCard = (checked: boolean) => {
    setTeamCard(checked)
    onPreviewFace(checked ? team : null)
  }

  const saveTeam = () => {
    // Going on with no team picked is a skip in all but name.
    if (!team) {
      if (!preview) trackEvent({ name: "profile_setup", step, action: "skipped" })
      return next()
    }
    // The card face goes with the team when chosen: a team alone leaves the card as it was.
    return saveAndContinue([
      {
        field: "favorite_team",
        run: () =>
          updateDetails.mutateAsync(
            teamCard ? { favoriteTeam: team, cardFace: "team" } : { favoriteTeam: team }
          )
      }
    ])
  }

  const savePlace = () => {
    const parsed = profileFormSchema.shape.city.safeParse(city)
    if (!parsed.success) {
      setCityError(parsed.error.issues[0]?.message ?? m.city_invalid())
      return
    }
    setCityError(null)
    const saves: Save[] = []
    if (country !== savedCountry) {
      saves.push({ field: "country", run: () => updateCountry.mutateAsync(country) })
    }
    if (parsed.data !== (viewer?.city ?? "")) {
      saves.push({ field: "city", run: () => updateDetails.mutateAsync({ city: parsed.data }) })
    }
    return saveAndContinue(saves)
  }

  const savePersonal = () => {
    const saves: Save[] = []
    if (gender !== (viewer?.gender ?? null)) {
      saves.push({ field: "gender", run: () => updateDetails.mutateAsync({ gender }) })
    }
    if (birthDate !== "") {
      saves.push({ field: "birth_date", run: () => updateBirthDate.mutateAsync(birthDate) })
    }
    return saveAndContinue(saves)
  }

  const saveEmail = () => {
    const changed = emailValue.weekly !== savedEmail.weekly || emailValue.news !== savedEmail.news
    return saveAndContinue(
      changed ? [{ field: "email", run: () => updateEmail.mutateAsync(emailValue) }] : []
    )
  }

  const submit = () => {
    if (step === "team") return void saveTeam()
    if (step === "place") return void savePlace()
    if (step === "email") return void saveEmail()
    void savePersonal()
  }

  return (
    <section aria-labelledby="profile-setup-heading" className="surface flex flex-col gap-4 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="profile-setup-heading" className="text-sm font-medium">
            {step === "done" ? m.setup_done_title() : m.setup_title()}
          </h2>
          <p className="text-xs text-muted-foreground">
            {step === "done"
              ? m.setup_done_body()
              : m.setup_progress({ step: stepIndex + 1, total: COUNTED_STEPS })}
          </p>
        </div>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={m.setup_close()}
          title={m.setup_close()}
          onClick={close}
          className="-me-2 -mt-2 size-8 shrink-0"
        >
          <X aria-hidden />
        </Button>
      </div>

      {step !== "done" ? (
        <ol aria-hidden className="grid grid-cols-4 gap-1.5">
          {PROFILE_SETUP_STEPS.slice(0, COUNTED_STEPS).map((item, index) => (
            <li
              key={item}
              className={cn("h-1 rounded-full bg-muted", index <= stepIndex && "bg-foreground")}
            />
          ))}
        </ol>
      ) : null}

      {step === "team" ? (
        <div className="flex flex-col gap-3">
          <StepHeading title={m.setup_team_title()} body={m.setup_team_body()} />

          {team && teamCard ? <PhoneCardPreview player={player} occasion={team} /> : null}

          <div
            role="group"
            aria-label={m.setup_team_countries()}
            className="flex flex-wrap gap-1.5"
          >
            {sortedTeamCountries().map((item) => {
              const active = item === teamCountry
              return (
                <Button
                  key={item}
                  type="button"
                  aria-pressed={active}
                  size="sm"
                  variant={active ? "secondary" : "ghost"}
                  onClick={() => setTeamCountry(item)}
                  // The button's icon padding keys on a direct svg; the flag is an img.
                  className="has-[>img]:px-2.5"
                >
                  <FlagImage src={TEAM_COUNTRY_FLAG_URLS[item]} className={FLAG_CLASS} />
                  {TEAM_COUNTRY_NAMES[item]()}
                </Button>
              )
            })}
          </div>

          <div
            role="radiogroup"
            aria-label={m.team_label()}
            className="grid grid-cols-2 gap-2 sm:grid-cols-3"
          >
            {sortedTeams(teamCountry).map((item) => {
              const selected = item === team
              return (
                <button
                  key={item}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => pickTeam(item)}
                  className={cn(
                    CHOICE_CLASS,
                    "gap-2.5 text-start",
                    selected && CHOICE_SELECTED_CLASS
                  )}
                >
                  <TeamCrest team={item} adaptive loading="lazy" className="size-6 shrink-0" />
                  <span className="min-w-0 truncate">{TEAM_NAMES[item]}</span>
                  {selected ? <Check aria-hidden className="ms-auto size-4 shrink-0" /> : null}
                </button>
              )
            })}
          </div>
        </div>
      ) : null}

      {step === "place" ? (
        <div className="flex flex-col gap-3">
          <StepHeading title={m.setup_place_title()} body={m.setup_place_body()} />
          <PhoneCardPreview player={player} occasion={(teamCard && team) || undefined} />
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              {/* CountryField names itself from this id. */}
              <Label id="country-label">{m.owner_country_label()}</Label>
              <CountryField value={country} onChange={pickCountry} disabled={saving} />
            </div>
            <div className="flex flex-col gap-2">
              {inTurkey ? (
                <>
                  <Label id="setup-city-label">{m.city_label()}</Label>
                  <CityField value={city} onChange={setCity} disabled={saving} />
                </>
              ) : (
                <>
                  <Label htmlFor="setup-city">{m.city_label()}</Label>
                  <Input
                    id="setup-city"
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                    placeholder={m.city_placeholder()}
                    autoComplete="address-level2"
                    maxLength={CITY_LENGTH.max}
                    disabled={saving}
                    aria-invalid={cityError ? true : undefined}
                    aria-describedby={cityError ? "setup-city-error" : undefined}
                  />
                </>
              )}
              {cityError ? (
                <FieldError id="setup-city-error" errors={[{ message: cityError }]} />
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {step === "personal" ? (
        <div className="flex flex-col gap-3">
          <StepHeading title={m.setup_personal_title()} body={m.setup_personal_body()} />
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label id="setup-gender-label">{m.gender_label()}</Label>
              {/* Small icon toggles; the picked one's name is written beside them, so the icons never stand alone. */}
              <div className="flex min-h-9 items-center gap-3">
                <div
                  role="radiogroup"
                  aria-labelledby="setup-gender-label"
                  className="flex items-center gap-1.5"
                >
                  {GENDER_CHOICES.map(({ value, Icon, label, tone }) => {
                    const selected = value === gender
                    return (
                      <button
                        key={value ?? NONE}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        data-checked={selected ? "" : undefined}
                        aria-label={label()}
                        title={label()}
                        disabled={saving}
                        onClick={() => setGender(value)}
                        className={cn(
                          "flex size-9 items-center justify-center rounded-md border transition-colors outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
                          tone
                        )}
                      >
                        <Icon aria-hidden className="size-4" />
                      </button>
                    )
                  })}
                </div>
                <span aria-hidden className="text-sm text-muted-foreground">
                  {gender ? GENDER_LABELS[gender]() : m.gender_unset()}
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label id="birth-label">{m.birth_date_label()}</Label>
              {birthSaved ? (
                <p className="flex min-h-9 items-center gap-2 text-sm text-muted-foreground">
                  <Check aria-hidden className="size-4" />
                  {m.setup_birth_saved()}
                </p>
              ) : (
                <BirthDateField value={birthDate} onChange={setBirthDate} disabled={saving} />
              )}
            </div>
          </div>
        </div>
      ) : null}

      {step === "email" ? (
        <div className="flex flex-col gap-3">
          <StepHeading title={m.setup_email_title()} body={m.setup_email_body()} />
          <EmailPrefsFields
            value={emailValue}
            onChange={(change) => setEmail({ ...emailValue, ...change })}
            disabled={saving}
          />
        </div>
      ) : null}

      {step === "done" ? (
        <div className="flex flex-wrap gap-2">
          <Link
            to="/{-$lang}/league"
            params={{ lang: getLangParam() }}
            onClick={close}
            className={buttonVariants({ size: "sm" })}
          >
            <Trophy aria-hidden />
            {m.setup_done_league()}
          </Link>
          <Button type="button" size="sm" variant="outline" onClick={close}>
            {m.setup_done_close()}
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-4">
          {/* The footer's empty left side holds Back, or on the first step the team card choice. */}
          <div className="me-auto flex flex-wrap items-center gap-x-3 gap-y-1">
            {step !== "team" ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={back}
                disabled={saving}
                className="-ms-2"
              >
                <ArrowLeft aria-hidden />
                {m.setup_back()}
              </Button>
            ) : team ? (
              <Label className="flex items-center gap-2 text-sm font-normal">
                <Checkbox checked={teamCard} onCheckedChange={toggleTeamCard} disabled={saving} />
                {m.setup_team_card({ team: TEAM_NAMES[team] })}
              </Label>
            ) : null}
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
          </div>
          <Button type="button" size="sm" variant="ghost" onClick={skip} disabled={saving}>
            {m.setup_skip()}
          </Button>
          <Button type="button" size="sm" disabled={saving} onClick={submit}>
            {saving ? m.settings_saving() : m.setup_continue()}
          </Button>
        </div>
      )}
    </section>
  )
}

function StepHeading({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-base font-semibold text-balance">{title}</h3>
      <p className="text-sm text-pretty text-muted-foreground">{body}</p>
    </div>
  )
}

/** On phones the profile card is far above the box, so a small copy shows the change right here. */
function PhoneCardPreview({ player, occasion }: { player: ListPlayer; occasion?: CardOccasion }) {
  return (
    <div aria-hidden className="flex justify-center md:hidden">
      <div className="[zoom:0.55]">
        <PlayerCard player={player} occasion={occasion} />
      </div>
    </div>
  )
}

type CityFieldProps = {
  value: string
  onChange: (city: string) => void
  disabled: boolean
}

/** Türkiye's 81 provinces in a menu, in Turkish alphabetical order, so the name is always spelled the same way. */
function CityField({ value, onChange, disabled }: CityFieldProps) {
  const collator = new Intl.Collator("tr")
  const cities = [...TURKEY_CITIES].sort((a, b) => collator.compare(a, b))

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        type="button"
        aria-labelledby="setup-city-label setup-city-value"
        disabled={disabled}
        className={FIELD_TRIGGER_CLASS}
      >
        <span className="flex min-w-0 items-center gap-2">
          <MapPin aria-hidden />
          <span
            id="setup-city-value"
            className={cn("truncate", value === "" && "text-muted-foreground")}
          >
            {value === "" ? m.setup_city_pick() : value}
          </span>
        </span>
        <ChevronDown aria-hidden className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-80 w-auto min-w-56 overscroll-contain">
        <DropdownMenuRadioGroup value={value} onValueChange={(next) => onChange(String(next))}>
          {cities.map((city) => (
            <DropdownMenuRadioItem key={city} value={city} closeOnClick>
              {city}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
