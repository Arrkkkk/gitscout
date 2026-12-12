import type { ReactNode } from "react"

import { fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer } from "@/types/player.types"

import { ProfileSetup } from "@/features/accounts/components/ProfileSetup"
import type { PublicViewer } from "@/api/auth.functions"

const { updateDetails, updateCountry, updateBirthDate, updateEmail } = vi.hoisted(() => ({
  updateDetails: vi.fn(),
  updateCountry: vi.fn(),
  updateBirthDate: vi.fn(),
  updateEmail: vi.fn()
}))

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <a href="#link" onClick={onClick}>
      {children}
    </a>
  )
}))
vi.mock("@/hooks/use-update-profile-details", () => ({
  useUpdateProfileDetails: () => ({ mutateAsync: updateDetails })
}))
vi.mock("@/hooks/use-update-profile-country", () => ({
  useUpdateProfileCountry: () => ({ mutateAsync: updateCountry })
}))
vi.mock("@/hooks/use-update-birth-date", () => ({
  useUpdateBirthDate: () => ({ mutateAsync: updateBirthDate })
}))
vi.mock("@/hooks/use-update-email-prefs", () => ({
  useUpdateEmailPrefs: () => ({ mutateAsync: updateEmail })
}))
vi.mock("@/hooks/use-email-prefs", () => ({
  useEmailPrefs: () => ({ prefs: { weekly: false, news: false }, loaded: true })
}))
// The small card copy for phones isn't what these tests are about.
vi.mock("@/components/shared/player/PlayerCard", () => ({ PlayerCard: () => null }))

const viewer = {
  login: "octocat",
  country: "TR",
  favoriteTeam: null,
  city: null,
  gender: null,
  birthDate: null
} as unknown as PublicViewer

function renderSetup(preview = false, country = "TR") {
  const onPreviewFace = vi.fn()
  const onPreviewCountry = vi.fn()
  const onClose = vi.fn()
  render(
    <ProfileSetup
      player={{ login: "octocat" } as ListPlayer}
      viewer={{ ...viewer, country }}
      preview={preview}
      onPreviewFace={onPreviewFace}
      onPreviewCountry={onPreviewCountry}
      onClose={onClose}
    />
  )
  return { onPreviewFace, onPreviewCountry, onClose }
}

afterEach(() => vi.clearAllMocks())

describe("ProfileSetup", () => {
  it("previews the picked team and saves it together with the team card face", async () => {
    updateDetails.mockResolvedValue(undefined)
    const { onPreviewFace } = renderSetup()

    fireEvent.click(screen.getByRole("radio", { name: /Arsenal/ }))
    expect(onPreviewFace).toHaveBeenCalledWith("arsenal")

    fireEvent.click(screen.getByRole("button", { name: "Continue" }))
    expect(await screen.findByText("Where are you from?")).toBeInTheDocument()
    expect(updateDetails).toHaveBeenCalledWith({ favoriteTeam: "arsenal", cardFace: "team" })
  })

  it("drops an unsaved pick from the card when the team step is skipped", () => {
    const { onPreviewFace } = renderSetup()

    fireEvent.click(screen.getByRole("radio", { name: /Chelsea/ }))
    fireEvent.click(screen.getByRole("button", { name: "Skip" }))

    expect(onPreviewFace).toHaveBeenLastCalledWith(null)
    expect(updateDetails).not.toHaveBeenCalled()
    expect(screen.getByText("Where are you from?")).toBeInTheDocument()
  })

  it("keeps the step open with a message when a save fails", async () => {
    const failure = new Error("down")
    updateDetails.mockRejectedValue(failure)
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
    renderSetup()

    fireEvent.click(screen.getByRole("radio", { name: /Arsenal/ }))
    fireEvent.click(screen.getByRole("button", { name: "Continue" }))

    expect(await screen.findByRole("alert")).toBeInTheDocument()
    expect(screen.getByText("Which team do you support?")).toBeInTheDocument()
    expect(consoleError).toHaveBeenCalledWith(expect.objectContaining({ cause: failure }))
    consoleError.mockRestore()
  })

  it("walks every step in the preview without saving anything", async () => {
    const { onClose } = renderSetup(true)

    fireEvent.click(screen.getByRole("radio", { name: /Arsenal/ }))
    fireEvent.click(screen.getByRole("button", { name: "Continue" }))
    fireEvent.click(await screen.findByRole("button", { name: "Continue" }))
    fireEvent.click(await screen.findByRole("button", { name: "Continue" }))
    fireEvent.click(await screen.findByRole("checkbox", { name: /Monthly report/ }))
    fireEvent.click(screen.getByRole("button", { name: "Continue" }))
    fireEvent.click(await screen.findByRole("button", { name: "Done" }))

    expect(onClose).toHaveBeenCalled()
    expect(updateDetails).not.toHaveBeenCalled()
    expect(updateCountry).not.toHaveBeenCalled()
    expect(updateBirthDate).not.toHaveBeenCalled()
    expect(updateEmail).not.toHaveBeenCalled()
  })

  it("offers the 81 provinces as a menu for Türkiye and a text field elsewhere", async () => {
    renderSetup(false, "TR")
    fireEvent.click(screen.getByRole("button", { name: "Skip" }))
    expect(await screen.findByRole("button", { name: /City/ })).toHaveTextContent("Pick a province")
    expect(screen.queryByRole("textbox", { name: "City" })).not.toBeInTheDocument()
  })

  it("keeps the city as text outside Türkiye", async () => {
    renderSetup(false, "DE")
    fireEvent.click(screen.getByRole("button", { name: "Skip" }))
    expect(await screen.findByRole("textbox", { name: "City" })).toBeInTheDocument()
  })

  it("drops the country preview when the place step is skipped", async () => {
    const { onPreviewCountry } = renderSetup()
    fireEvent.click(screen.getByRole("button", { name: "Skip" }))
    fireEvent.click(await screen.findByRole("button", { name: "Skip" }))
    expect(onPreviewCountry).toHaveBeenLastCalledWith(undefined)
  })

  it("saves only the team when the team card is turned off", async () => {
    updateDetails.mockResolvedValue(undefined)
    const { onPreviewFace } = renderSetup()

    fireEvent.click(screen.getByRole("radio", { name: /Arsenal/ }))
    fireEvent.click(screen.getByRole("checkbox", { name: /Arsenal card/ }))
    expect(onPreviewFace).toHaveBeenLastCalledWith(null)

    fireEvent.click(screen.getByRole("button", { name: "Continue" }))
    expect(await screen.findByText("Where are you from?")).toBeInTheDocument()
    expect(updateDetails).toHaveBeenCalledWith({ favoriteTeam: "arsenal" })
  })

  it("goes back to the previous step with the pick kept", async () => {
    renderSetup()
    fireEvent.click(screen.getByRole("radio", { name: /Arsenal/ }))
    fireEvent.click(screen.getByRole("button", { name: "Skip" }))
    fireEvent.click(await screen.findByRole("button", { name: "Back" }))
    expect(screen.getByText("Which team do you support?")).toBeInTheDocument()
  })

  it("picks a gender with the icon toggles", async () => {
    updateDetails.mockResolvedValue(undefined)
    renderSetup()
    fireEvent.click(screen.getByRole("button", { name: "Skip" }))
    fireEvent.click(await screen.findByRole("button", { name: "Skip" }))
    fireEvent.click(await screen.findByRole("radio", { name: "Woman" }))
    expect(screen.getByRole("radio", { name: "Woman" })).toHaveAttribute("aria-checked", "true")
    fireEvent.click(screen.getByRole("button", { name: "Continue" }))
    expect(await screen.findByText("Last step: want emails from Gitscout?")).toBeInTheDocument()
    expect(updateDetails).toHaveBeenCalledWith({ gender: "female" })
  })

  it("starts both emails unticked and saves only what was ticked", async () => {
    updateEmail.mockResolvedValue(undefined)
    renderSetup()
    fireEvent.click(screen.getByRole("button", { name: "Skip" }))
    fireEvent.click(await screen.findByRole("button", { name: "Skip" }))
    fireEvent.click(await screen.findByRole("button", { name: "Skip" }))

    const weekly = await screen.findByRole("checkbox", { name: /Monthly report/ })
    expect(weekly).not.toBeChecked()
    expect(screen.getByRole("checkbox", { name: /Gitscout news/ })).not.toBeChecked()
    fireEvent.click(weekly)
    fireEvent.click(screen.getByRole("button", { name: "Continue" }))

    expect(await screen.findByText("Thanks, your profile is complete")).toBeInTheDocument()
    expect(updateEmail).toHaveBeenCalledWith({ weekly: true, news: false })
  })

  it("saves no email choice when the email step is skipped", async () => {
    renderSetup()
    for (let step = 0; step < 4; step++) {
      fireEvent.click(await screen.findByRole("button", { name: "Skip" }))
    }
    expect(await screen.findByText("Thanks, your profile is complete")).toBeInTheDocument()
    expect(updateEmail).not.toHaveBeenCalled()
  })
})
