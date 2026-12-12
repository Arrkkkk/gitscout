import { useRef, useState } from "react"

import { freezeForCapture } from "@/helpers/card/freeze-for-capture"
import { copyOrDownloadPng, saveImage, shareImage } from "@/helpers/card/save-image"
import type { SaveImageResult } from "@/helpers/card/save-image"
import { isWebKit } from "@/helpers/is-webkit"

const PIXEL_RATIO = 2

/**
 * The card already prints its address in the nameplate band, so the capture is the card as shown.
 * html-to-image is loaded here, on the first capture, so it stays out of the page's own bundle.
 */
function renderShareCanvas(node: HTMLElement): Promise<HTMLCanvasElement> {
  // Freeze only once the module is here, so the card's animations don't stall while it downloads.
  return import("html-to-image").then(({ toCanvas }) => {
    const restore = freezeForCapture(node)
    const options = { pixelRatio: PIXEL_RATIO, cacheBust: true }
    // WebKit's first draw leaves the avatar blank; the second one has it.
    const warmUp = isWebKit() ? toCanvas(node, options) : Promise.resolve()
    return warmUp.then(() => toCanvas(node, options)).finally(restore)
  })
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Görsel oluşturulamadı"))))
  })
}

/**
 * Downloads the card as a shareable PNG or copies it to the clipboard. On phones `download` opens the share
 * sheet so the card can go to the photo library; when drawing outlasted the tap, `isSaveReady` turns on and
 * the next `download` call, from a fresh tap, opens the sheet with the file already made.
 */
export function useCardDownload(fileName: string) {
  const cardRef = useRef<HTMLElement>(null)
  const [isDownloading, setIsDownloading] = useState(false)
  const [isCopying, setIsCopying] = useState(false)
  // The file made for a share tap; it belongs to the card it was drawn from.
  const [ready, setReady] = useState<File | null>(null)
  const readyFile = ready?.name === `${fileName}.png` ? ready : null

  const download = async (): Promise<SaveImageResult | "skipped"> => {
    if (readyFile) {
      try {
        const result = await shareImage(readyFile)
        // Closing the sheet keeps the file for another try.
        if (result !== "cancelled") setReady(null)
        return result
      } catch (error) {
        setReady(null)
        throw new Error("Kart görseli paylaşılamadı", { cause: error })
      }
    }
    const node = cardRef.current
    if (!node) return "skipped"
    setIsDownloading(true)
    try {
      const blob = await canvasToBlob(await renderShareCanvas(node))
      const file = new File([blob], `${fileName}.png`, { type: "image/png" })
      const result = await saveImage(file)
      if (result === "needs-tap") setReady(file)
      return result
    } catch (error) {
      throw new Error("Kart görseli oluşturulamadı", { cause: error })
    } finally {
      setIsDownloading(false)
    }
  }

  /** Without clipboard permission the image is downloaded as a file so it isn't lost. */
  const copy = async (): Promise<"copied" | "downloaded" | "skipped"> => {
    const node = cardRef.current
    if (!node) return "skipped"
    setIsCopying(true)
    try {
      // `return await` keeps a failed PNG inside this try, so it is wrapped below.
      return await copyOrDownloadPng(renderShareCanvas(node).then(canvasToBlob), `${fileName}.png`)
    } catch (error) {
      throw new Error("Kart görseli kopyalanamadı", { cause: error })
    } finally {
      setIsCopying(false)
    }
  }

  return { cardRef, download, isDownloading, isSaveReady: readyFile !== null, copy, isCopying }
}
