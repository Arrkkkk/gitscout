const X_INTENT = "https://twitter.com/intent/tweet"

type XIntent = {
  text: string
  /** Link X appends after the text; omit it when the text already ends with one. */
  url?: string
  /** Account credited as "via @handle", without the @. */
  via?: string
}

/** Opens X's post composer with the text filled in. Parameters keep the order text, url, via. */
export function xIntentUrl({ text, url, via }: XIntent) {
  const params = new URLSearchParams({ text })
  if (url) params.set("url", url)
  if (via) params.set("via", via)
  return `${X_INTENT}?${params.toString()}`
}

/**
 * Opens WhatsApp with the text filled in. With a mouse it goes straight to WhatsApp Web, skipping
 * wa.me's "Use WhatsApp Web" page that opens a second tab; touch devices keep wa.me, which opens the app.
 * `encodeURIComponent` writes spaces as %20 rather than the "+" of URLSearchParams, which some
 * WhatsApp clients show literally.
 */
export function whatsappShareUrl(text: string) {
  const prefersWeb = typeof matchMedia === "function" && matchMedia("(pointer: fine)").matches
  const base = prefersWeb ? "https://web.whatsapp.com/send" : "https://wa.me/"
  return `${base}?text=${encodeURIComponent(text)}`
}
