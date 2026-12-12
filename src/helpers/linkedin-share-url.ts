import { canShareNatively } from "@/helpers/can-share-natively"

/**
 * Opens LinkedIn's post composer with the text filled in; a link inside the text becomes the preview.
 * The older share-offsite link takes only a URL and now leaves an empty page.
 */
export function linkedInShareUrl(text: string) {
  return `https://www.linkedin.com/feed/?${new URLSearchParams({ shareActive: "true", text }).toString()}`
}

/**
 * Shares the text on LinkedIn. On phones the composer link only opens the app's feed, so they get the
 * system share sheet, whose LinkedIn choice opens the app's composer with the text. Desktops open the
 * composer link. "cancelled" means the sheet was closed, which is no share.
 */
export async function shareOnLinkedIn(text: string): Promise<"opened" | "cancelled"> {
  if (canShareNatively()) {
    try {
      await navigator.share({ text })
      return "opened"
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled"
      // A sheet that won't open still leaves the composer link, so the share isn't lost.
    }
  }
  window.open(linkedInShareUrl(text), "_blank", "noopener,noreferrer")
  return "opened"
}
