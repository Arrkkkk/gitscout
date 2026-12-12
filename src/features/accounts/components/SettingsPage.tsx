import { useState } from "react"

import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { ArrowLeft, IdCard } from "lucide-react"
import { cn } from "cn"
import { useWatch } from "react-hook-form"

import type { CardOccasion } from "@/types/card-preview.types"
import type { ListPlayer } from "@/types/player.types"
import type { Gender, CardFace as ProfileCardFace } from "@/constants/account.constants"
import { COUNTRIES } from "@/constants/player-country.constants"
import type { CountryCode } from "@/constants/player-country.constants"
import type { Team } from "@/constants/team.constants"

import { BIRTHDAY_OVR } from "@/helpers/birthday"
import { isGithubStar } from "@/helpers/github-star"
import { getLangParam } from "@/helpers/localized-url"
import { playerCountry } from "@/helpers/player-country"

import { useProfileForm } from "@/hooks/use-profile-form"
import { useViewer } from "@/hooks/use-viewer"

import { VerifiedIcon } from "@/components/shared/icons/VerifiedIcon"
import { PlayerCard } from "@/components/shared/player/PlayerCard"
import { buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { AiToolsPrefsSection } from "@/features/accounts/components/AiToolsPrefsSection"
import { CardOccasionPicker } from "@/features/accounts/components/CardOccasionPicker"
import { CreateMyCardButton } from "@/features/accounts/components/CreateMyCardButton"
import { EmailPrefsSection } from "@/features/accounts/components/EmailPrefsSection"
import { PrivateContributionsTip } from "@/features/accounts/components/PrivateContributionsTip"
import { ProfileForm } from "@/features/accounts/components/ProfileForm"
import { ReadmeBadgeTeaser } from "@/features/accounts/components/ReadmeBadgeTeaser"
import { SettingsSkeleton } from "@/features/accounts/components/SettingsSkeleton"
import { SignInPanel } from "@/features/accounts/components/SignInPanel"
import { playerQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/**
 * Settings of the signed-in person. Visibility is UI-only: who they are
 * and their verification status are re-read from the session on the server when saving. New settings are added here as sections.
 */
export function SettingsPage() {
  const { data: viewer, isPending } = useViewer()
  const country = COUNTRIES.find((code) => code === viewer?.country)

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 pt-2 pb-20 outline-none sm:px-6"
    >
      {/* The sign-in panel brings its own heading, and the signed-in page opens on the card, as the profile does. */}
      <h1 className="sr-only">{m.settings_title()}</h1>

      {isPending ? (
        <>
          <Skeleton className="h-8 w-40" />
          <SettingsSkeleton />
        </>
      ) : !viewer ? (
        // The page's top padding shrank for the card row; this puts the heading where the sign-in page has it.
        <div className="pt-4">
          <SignInPanel
            placement="settings"
            returnTo="settings"
            title={m.settings_signed_out_title()}
            lead={m.settings_signed_out()}
          />
        </div>
      ) : (
        <>
          {/* One slim row like the profile's, so the card starts at the same height on both pages. */}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <Link
              to="/{-$lang}/u/$username"
              params={{ lang: getLangParam(), username: viewer.login }}
              className={buttonVariants({
                variant: "ghost",
                size: "sm",
                className: "-ms-2 w-fit ps-2"
              })}
            >
              <ArrowLeft aria-hidden />
              {m.account_my_profile()}
            </Link>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5 font-mono">
                @{viewer.login}
                {viewer.eligible ? <VerifiedIcon focusable /> : null}
              </span>
              {viewer.verifiedAt ? (
                <>
                  <span aria-hidden className="hidden h-4 w-px bg-border sm:block" />
                  <span>
                    {m.settings_verified_since({
                      date: new Intl.DateTimeFormat(getLocale(), { dateStyle: "long" }).format(
                        new Date(viewer.verifiedAt)
                      )
                    })}
                  </span>
                </>
              ) : null}
            </p>
          </div>
          <SettingsContent
            login={viewer.login}
            eligible={viewer.eligible}
            country={country}
            birthDate={viewer.birthDate}
            city={viewer.city}
            gender={viewer.gender}
            dreamTeam={viewer.dreamTeam}
            favoriteTeam={viewer.favoriteTeam}
            cardFace={viewer.cardFace}
          />
        </>
      )}
    </main>
  )
}

type SettingsContentProps = {
  login: string
  eligible: boolean
  country?: CountryCode
  birthDate: string | null
  city: string | null
  gender: Gender | null
  dreamTeam: string[]
  favoriteTeam: Team | null
  cardFace: ProfileCardFace | null
}

/** The form is set up here so the card can show the chosen country live before saving. */
function SettingsContent({
  login,
  eligible,
  country,
  birthDate,
  city,
  gender,
  dreamTeam,
  favoriteTeam,
  cardFace
}: SettingsContentProps) {
  const { data: player, isPending } = useQuery(playerQueryOptions(login))
  const form = useProfileForm({
    country,
    birthDate,
    city,
    gender,
    dreamTeam,
    favoriteTeam,
    cardFace
  })
  const draft = useWatch({ control: form.control, name: "country" })
  const changed = draft !== (country ?? null)
  // The chosen country is reflected on the card only for a verified account; otherwise the card stays as is.
  const previewPlayer =
    player && eligible ? { ...player, claimedCountry: draft ?? undefined } : player
  // On first open the saved permanent card shows; the real card if its condition no longer holds.
  const savedFace: CardFace =
    eligible && cardFace === "team" && favoriteTeam
      ? favoriteTeam
      : eligible && cardFace === "github-star" && isGithubStar(login)
        ? "github-star"
        : eligible && (cardFace === "pixel" || cardFace === "lego")
          ? cardFace
          : "real"
  // Every change draws the new card at once and slides it in from the side the arrow points to; a quick second
  // click restarts it, so nobody waits for an animation.
  const [preview, setPreview] = useState<{ face: CardFace; step: number; back: boolean }>({
    face: savedFace,
    step: 0,
    back: false
  })
  const shown = preview.face

  const genderDraft = useWatch({ control: form.control, name: "gender" })
  const teamDraft = useWatch({ control: form.control, name: "favoriteTeam" })
  // Only cards the person would get that day are previewed: Women's Day while female is selected, Republic Day when the country is
  // Türkiye. The team card is the chosen team's; other teams appear on the special cards page.
  const occasionOptions: CardOccasion[] = [
    "birthday",
    // Anyone can preview and download the GitHub Star card; the permanent choice will be open only to GitHub Stars.
    "github-star",
    "new-year",
    "programmers-day",
    "halloween",
    "pixel",
    "lego",
    ...(previewPlayer && playerCountry(previewPlayer) === "TR" ? (["republic-day"] as const) : []),
    ...(eligible && genderDraft === "female" ? (["womens-day"] as const) : []),
    ...(eligible && teamDraft ? [teamDraft] : [])
  ]

  const changePreview = (next: CardOccasion | null, direction?: 1 | -1) => {
    const target: CardFace = next ?? "real"
    if (target === shown) return
    // A radio in the form has no arrow: the card's place in the picker's order decides the side.
    const order: CardFace[] = ["real", ...occasionOptions]
    const back = direction ? direction < 0 : order.indexOf(target) < order.indexOf(shown)
    setPreview(({ step }) => ({ face: target, step: step + 1, back }))
  }

  // Card, card type picker and preview note: on the left when wide, opened in a dialog on narrow screens.
  const cardPreview = previewPlayer ? (
    <>
      <div
        data-rarity={shown === "birthday" ? "icon" : previewPlayer.rarity}
        className="relative flex w-full justify-center"
      >
        <div
          aria-hidden
          className="scout-card-glow pointer-events-none absolute inset-x-3 -top-2 -bottom-10"
        />
        {/* Rebuilt on every change, so the slide starts over; no slide on first open. */}
        <div
          key={preview.step}
          data-back={preview.back || undefined}
          className={cn("relative", preview.step > 0 && "card-step")}
        >
          <div className="card-lift">
            <PreviewCard player={previewPlayer} face={shown} />
          </div>
        </div>
      </div>
      <CardOccasionPicker
        value={shown === "real" ? null : shown}
        options={occasionOptions}
        onChange={changePreview}
      />
      <p
        aria-live="polite"
        className={cn(
          "text-center text-xs text-muted-foreground transition-opacity",
          changed ? "opacity-100" : "opacity-0"
        )}
      >
        {changed ? m.settings_card_preview() : null}
      </p>
    </>
  ) : null

  return (
    // The left column is always in place: a skeleton while the card loads, a placeholder if there is no card; the form stays on the right.
    <div className="grid items-start gap-8 md:grid-cols-[20rem_1fr]">
      {/* On a verified account the card does not come before the form on narrow screens; it opens with "See my card" in the button bar. */}
      <aside
        className={cn(
          "flex flex-col items-center gap-3 md:sticky md:top-[calc(var(--site-header-h)+--spacing(6))]",
          eligible && "max-md:hidden"
        )}
      >
        {cardPreview ??
          (isPending ? (
            <Skeleton className="h-120 w-80 rounded-[28px]" />
          ) : (
            <div className="flex h-120 w-80 max-w-full flex-col items-center justify-center gap-2 rounded-[28px] border border-dashed p-6 text-center">
              <IdCard aria-hidden className="size-6 text-muted-foreground" />
              <p className="text-sm text-balance text-muted-foreground">{m.settings_no_card()}</p>
              <CreateMyCardButton login={login} />
            </div>
          ))}
      </aside>

      <div className="flex min-w-0 flex-col gap-6">
        <PrivateContributionsTip login={login} placement="settings" className="max-w-none" />
        {eligible ? (
          <ProfileForm
            form={form}
            login={login}
            cardCountry={player ? playerCountry(player) : undefined}
            cardPreview={shown === "real" ? null : shown}
            onCardPreviewChange={changePreview}
            footerStart={
              cardPreview ? (
                <Dialog>
                  <DialogTrigger
                    className={cn(buttonVariants({ size: "sm", variant: "outline" }), "md:hidden")}
                  >
                    <IdCard aria-hidden />
                    {m.settings_show_card()}
                  </DialogTrigger>
                  <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-1rem)] justify-items-center overflow-x-hidden overflow-y-auto px-3 pt-10">
                    <DialogTitle className="sr-only">{m.settings_card_dialog_title()}</DialogTitle>
                    {/* The card is slightly smaller: so it does not touch the edges on a narrow phone and fits the screen with the picker. */}
                    <div className="flex [zoom:0.9] flex-col items-center gap-3">{cardPreview}</div>
                  </DialogContent>
                </Dialog>
              ) : null
            }
          />
        ) : (
          <p className="surface p-4 text-sm text-balance text-muted-foreground">
            {m.owner_not_eligible()}
          </p>
        )}
        <EmailPrefsSection />
        {eligible ? <AiToolsPrefsSection /> : null}

        {player ? <ReadmeBadgeTeaser player={player} /> : null}
      </div>
    </div>
  )
}

type CardFace = CardOccasion | "real"

/** A single face in the preview. The birthday card has a score of 100; other special cards keep real scores. */
function PreviewCard({ player, face }: { player: ListPlayer; face: CardFace }) {
  if (face === "real") return <PlayerCard player={player} />
  if (face === "birthday") {
    return (
      <PlayerCard
        player={{ ...player, ovr: BIRTHDAY_OVR, ovrExact: BIRTHDAY_OVR, rarity: "icon" }}
        occasion="birthday"
      />
    )
  }
  return <PlayerCard player={player} occasion={face} />
}
