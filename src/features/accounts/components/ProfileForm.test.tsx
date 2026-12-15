import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer } from "@/types/player.types"
import type { Gender } from "@/constants/account.constants"
import type { Team } from "@/constants/team.constants"

import { useProfileForm } from "@/hooks/use-profile-form"

import { ProfileForm } from "@/features/accounts/components/ProfileForm"
import {
  updateBirthDate,
  updateProfileCountry,
  updateProfileDetails
} from "@/api/account.functions"
import { getPlayersByLogin, searchPlayers } from "@/api/player-list.functions"
import { renderWithProviders } from "@/test/render"

vi.mock("@/api/player-list.functions", () => ({
  getPlayersByLogin: vi.fn(),
  searchPlayers: vi.fn()
}))
vi.mock("@/api/account.functions", () => ({
  updateBirthDate: vi.fn(),
  updateProfileCountry: vi.fn(),
  updateProfileDetails: vi.fn()
}))
vi.mock("@/api/players.functions", () => ({}))
vi.mock("@/api/home-top.functions", () => ({}))

const player = (login: string) =>
  ({ login, name: login, avatarUrl: "", ovr: 70, rarity: "silver" }) as ListPlayer

type Saved = {
  city?: string | null
  gender?: Gender | null
  dreamTeam?: string[]
  favoriteTeam?: Team | null
}

function Harness({ city = null, gender = null, dreamTeam = [], favoriteTeam = null }: Saved) {
  const form = useProfileForm({ birthDate: null, city, gender, dreamTeam, favoriteTeam })
  return <ProfileForm form={form} login="me" />
}

function renderForm(saved: Saved = {}, initialPath = "/settings") {
  const user = userEvent.setup()
  const { history } = renderWithProviders(<Harness {...saved} />, {
    route: { path: "/{-$lang}/settings" },
    initialPath
  })
  return Object.assign(user, { history })
}

const STEP_NAMES = {
  team: /^Which team do you support\?/,
  place: /^Where are you from\?/,
  about: /^A little about you/,
  dream: /^Your dream team/
} as const

/** Opens one of the form's steps; the others close. */
async function openStep(user: ReturnType<typeof userEvent.setup>, step: keyof typeof STEP_NAMES) {
  const trigger = await screen.findByRole("button", { name: STEP_NAMES[step] })
  if (trigger.getAttribute("aria-expanded") !== "true") await user.click(trigger)
}

describe("ProfileForm", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // jsdom has no layout, so no scrolling; a step asked for by the address scrolls into view.
    Element.prototype.scrollIntoView = vi.fn()
    const players = [player("me"), player("ada"), player("linus")]
    // Mirrors the server: match by login, leave out excluded logins.
    vi.mocked(searchPlayers).mockImplementation((({
      data
    }: {
      data: { q: string; exclude: string[] }
    }) =>
      Promise.resolve(
        players.filter(
          (entry) =>
            entry.login.includes(data.q.toLowerCase()) && !data.exclude.includes(entry.login)
        )
      )) as unknown as typeof searchPlayers)
    vi.mocked(getPlayersByLogin).mockImplementation(({ data }: { data: { logins: string[] } }) =>
      Promise.resolve(players.filter((entry) => data.logins.includes(entry.login)))
    )
    vi.mocked(updateProfileDetails).mockResolvedValue(undefined)
  })

  it("açık adım adreste hash olarak durur, hepsi kapanınca hash silinir", async () => {
    const user = renderForm({ city: "İzmir" })

    // With nothing asked for, the first unfilled step opens and the address says so.
    await waitFor(() => expect(user.history.location.hash).toBe("#team"))
    await openStep(user, "dream")
    await waitFor(() => expect(user.history.location.hash).toBe("#dream"))
    await user.click(screen.getByRole("button", { name: STEP_NAMES.dream }))
    await waitFor(() => expect(user.history.location.hash).toBe(""))
    expect(user.history.location.href).not.toContain("#")
  })

  it("#dream ile gelince rüya takımı adımı açık gelir", async () => {
    renderForm({}, "/settings#dream")

    expect(await screen.findByRole("button", { name: STEP_NAMES.dream })).toHaveAttribute(
      "aria-expanded",
      "true"
    )
    expect(screen.getByRole("button", { name: STEP_NAMES.team })).toHaveAttribute(
      "aria-expanded",
      "false"
    )
  })

  it("tek kaydette yalnızca değişen alanı gönderir", async () => {
    const user = renderForm()

    await openStep(user, "place")
    await user.type(screen.getByLabelText("City"), "İzmir")
    await user.click(screen.getByRole("button", { name: "Save and continue" }))

    // Validation is async: the save request goes out some time after the click.
    await waitFor(() =>
      expect(updateProfileDetails).toHaveBeenCalledWith({ data: { city: "İzmir" } })
    )
    expect(updateProfileCountry).not.toHaveBeenCalled()
    expect(updateBirthDate).not.toHaveBeenCalled()
  })

  it("şehir alanına rakam ve işaret yazılamaz", async () => {
    const user = renderForm()
    await openStep(user, "place")
    const city = screen.getByLabelText("City")

    await user.type(city, "İz3mir!")

    expect(city).toHaveValue("İzmir")
  })

  it("değişiklik yokken kaydet çubuğu çıkmaz", async () => {
    renderForm({ city: "İzmir" })
    await screen.findByRole("button", { name: STEP_NAMES.team })

    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument()
  })

  it("kadro beş kişiyle dolar ve arama kutusu kalkar", async () => {
    const user = renderForm({ dreamTeam: ["a", "b", "c", "d", "e"] })
    await openStep(user, "dream")

    expect(screen.getByText("Your team is full.")).toBeInTheDocument()
    expect(screen.queryByPlaceholderText("Search and add a developer")).not.toBeInTheDocument()
  })

  it("kişi kendini rüya takımında bulamaz", async () => {
    const user = renderForm()
    await openStep(user, "dream")

    await user.click(screen.getByPlaceholderText("Search and add a developer"))

    expect(await screen.findByRole("option", { name: /ada/ })).toBeInTheDocument()
    expect(screen.queryByRole("option", { name: /@me/ })).not.toBeInTheDocument()
  })

  it("cinsiyet ve kadroya eklenen oyuncu tek istekte gönderilir", async () => {
    const user = renderForm()

    await openStep(user, "about")
    await user.click(screen.getByRole("radio", { name: "Woman" }))
    await openStep(user, "dream")
    await user.click(screen.getByPlaceholderText("Search and add a developer"))
    await user.click(await screen.findByRole("option", { name: /ada/ }))
    await user.click(screen.getByRole("button", { name: "Save and finish" }))

    await waitFor(() =>
      expect(updateProfileDetails).toHaveBeenCalledWith({
        data: { gender: "female", dreamTeam: ["ada"] }
      })
    )
  })

  it("yalnızca kadro değişince adım kaydın cevabını beklemeden kapanır", async () => {
    // The save never answers: the step has to close without it.
    vi.mocked(updateProfileDetails).mockReturnValue(new Promise(() => undefined))
    const user = renderForm({ dreamTeam: ["ada", "linus"] })
    await openStep(user, "dream")

    await user.click(await screen.findByRole("button", { name: "Remove ada from your team" }))
    await user.click(screen.getByRole("button", { name: "Save and finish" }))

    await waitFor(() =>
      expect(screen.getByRole("button", { name: STEP_NAMES.dream })).toHaveAttribute(
        "aria-expanded",
        "false"
      )
    )
    expect(updateProfileDetails).toHaveBeenCalledWith({ data: { dreamTeam: ["linus"] } })
  })

  it("kadro kaydı başarısız olursa adım hatayla yeniden açılır ve değişiklik kaybolmaz", async () => {
    vi.mocked(updateProfileDetails).mockRejectedValue(new Error("network"))
    vi.spyOn(console, "error").mockImplementation(() => undefined)
    const user = renderForm({ dreamTeam: ["ada", "linus"] })
    await openStep(user, "dream")

    await user.click(await screen.findByRole("button", { name: "Remove ada from your team" }))
    await user.click(screen.getByRole("button", { name: "Save and finish" }))

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't save. Try again.")
    expect(screen.getByRole("button", { name: STEP_NAMES.dream })).toHaveAttribute(
      "aria-expanded",
      "true"
    )
    expect(screen.queryByRole("button", { name: "Remove ada from your team" })).toBeNull()
    expect(screen.getByRole("button", { name: "Save and finish" })).toBeInTheDocument()
  })

  it("favori takım seçimi ve kaldırılması kaydedilir", async () => {
    const user = renderForm()

    await user.click(await screen.findByRole("button", { name: /^Your favorite team/ }))
    await user.click(await screen.findByRole("menuitem", { name: "Türkiye" }))
    // While a submenu is open Base UI temporarily sets pointer-events: none on the parent menu; this check is turned off in jsdom.
    await userEvent
      .setup({ pointerEventsCheck: 0 })
      .click(await screen.findByRole("menuitemradio", { name: "Beşiktaş" }))
    await user.click(screen.getByRole("button", { name: "Save and continue" }))

    await waitFor(() =>
      expect(updateProfileDetails).toHaveBeenCalledWith({ data: { favoriteTeam: "besiktas" } })
    )

    // Saving moved on to the next step; the team step opens again.
    await openStep(user, "team")
    await user.click(screen.getByRole("button", { name: /^Your favorite team/ }))
    await user.click(await screen.findByRole("menuitemradio", { name: "No team" }))
    await user.click(screen.getByRole("button", { name: "Save and continue" }))

    await waitFor(() =>
      expect(updateProfileDetails).toHaveBeenLastCalledWith({ data: { favoriteTeam: null } })
    )
  })

  it("favori takım seçiliyken takım kartı kalıcı kart olarak kaydedilir", async () => {
    const user = renderForm({ favoriteTeam: "besiktas" })
    await openStep(user, "team")

    // The GitHub Star option is not shown to someone outside the GitHub Stars program.
    expect(screen.queryByRole("radio", { name: "GitHub Star card" })).not.toBeInTheDocument()

    await user.click(screen.getByRole("radio", { name: "Team card (Beşiktaş)" }))
    await user.click(screen.getByRole("button", { name: "Save and continue" }))

    await waitFor(() =>
      expect(updateProfileDetails).toHaveBeenCalledWith({ data: { cardFace: "team" } })
    )
  })

  it("favori takım yokken takım kartı seçilemez", async () => {
    const user = renderForm()
    const teamCard = await screen.findByRole("radio", { name: /Team card/ })

    await user.click(teamCard)

    expect(teamCard).not.toBeChecked()
    expect(screen.getByRole("radio", { name: "Real card" })).toBeChecked()
  })

  it("arama kutusunda Enter formu göndermez", async () => {
    const user = renderForm()

    await openStep(user, "place")
    await user.type(screen.getByLabelText("City"), "İzmir")
    await openStep(user, "dream")
    await user.type(screen.getByPlaceholderText("Search and add a developer"), "zzz{Enter}")
    // Validation finishes asynchronously; if it were submitting, the request would go out during this wait.
    await new Promise((resolve) => setTimeout(resolve, 100))

    expect(updateProfileDetails).not.toHaveBeenCalled()
    // Nobody matches "zzz", so the list stays open saying so; closing it shows the form again.
    await user.keyboard("{Escape}")
    // The form still carries unsaved changes.
    expect(screen.getByRole("button", { name: "Save and finish" })).toBeEnabled()
  })

  it("adımlar kapalıyken kaydedilmemiş değişiklik alt çubuktan kaydedilir", async () => {
    const user = renderForm()

    await openStep(user, "place")
    await user.type(screen.getByLabelText("City"), "İzmir")
    // While a step is open, only its own button saves.
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: STEP_NAMES.place }))
    await user.click(screen.getByRole("button", { name: "Save" }))

    await waitFor(() =>
      expect(updateProfileDetails).toHaveBeenCalledWith({ data: { city: "İzmir" } })
    )
  })

  it("ilk eksik adım açık başlar, dolu adımlar işaretlenir", async () => {
    renderForm({ favoriteTeam: "besiktas" })

    expect(await screen.findByRole("button", { name: STEP_NAMES.team })).toHaveAttribute(
      "aria-expanded",
      "false"
    )
    await waitFor(() =>
      expect(screen.getByRole("button", { name: STEP_NAMES.place })).toHaveAttribute(
        "aria-expanded",
        "true"
      )
    )
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "20")
  })

  it("adımın butonu değişeni kaydedip sonraki adımı açar", async () => {
    const user = renderForm()

    await openStep(user, "place")
    await user.type(screen.getByLabelText("City"), "İzmir")
    await user.click(screen.getByRole("button", { name: "Save and continue" }))

    await waitFor(() =>
      expect(updateProfileDetails).toHaveBeenCalledWith({ data: { city: "İzmir" } })
    )
    await waitFor(() =>
      expect(screen.getByRole("button", { name: STEP_NAMES.about })).toHaveAttribute(
        "aria-expanded",
        "true"
      )
    )
    // The meter counts what is saved: the city is the first of five.
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "20")
  })
})
