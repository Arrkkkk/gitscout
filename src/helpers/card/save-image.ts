/**
 * Hands a file to the browser as a download. `fileName` carries its extension. The address is freed a
 * moment later: freed right away, some browsers cancel the download.
 */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Copies a PNG to the clipboard, or downloads it when the clipboard refuses, so the image is never lost.
 * Call it straight from the click handler, with no `await` before it: Safari only lets the clipboard be
 * written during the user's gesture, so the promise goes into the ClipboardItem unresolved. It settles
 * only after `png` has, so the caller's cleanup can sit in a `finally`. A PNG that cannot be made rejects.
 */
export async function copyOrDownloadPng(
  png: Promise<Blob>,
  fileName: string
): Promise<"copied" | "downloaded"> {
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": png })])
    return "copied"
  } catch {
    // Not a failure: no clipboard permission (or no ClipboardItem) means the file is downloaded instead.
    downloadBlob(await png, fileName)
    return "downloaded"
  }
}

/** What became of a picture handed to `saveImage` or `shareImage`. */
export type SaveImageResult = "shared" | "downloaded" | "cancelled" | "needs-tap"

/** Whether a save ended with the picture kept, so it counts; a closed sheet or a pending tap doesn't. */
export function isImageSaved(result: SaveImageResult | "skipped"): boolean {
  return result === "shared" || result === "downloaded"
}

/** Touch devices that can share files get the share sheet; desktops keep a plain download. */
function canShareImage(file: File): boolean {
  return (
    typeof matchMedia === "function" &&
    matchMedia("(pointer: coarse)").matches &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] })
  )
}

function isDomError(error: unknown, name: string): boolean {
  return error instanceof DOMException && error.name === name
}

/**
 * Saves a picture. On phones it opens the share sheet, whose "Save Image" puts it in the photo library;
 * a download there only offers Files or Drive. Drawing the picture can outlast the tap, and the sheet
 * then refuses to open: "needs-tap" asks the caller for a fresh tap that calls `shareImage`.
 * Closing the sheet is "cancelled", the person's choice rather than a failure.
 */
export async function saveImage(file: File): Promise<SaveImageResult> {
  if (!canShareImage(file)) {
    downloadBlob(file, file.name)
    return "downloaded"
  }
  try {
    await navigator.share({ files: [file] })
    return "shared"
  } catch (error) {
    if (isDomError(error, "AbortError")) return "cancelled"
    if (isDomError(error, "NotAllowedError")) return "needs-tap"
    throw error
  }
}

/** Opens the share sheet from its own tap; a sheet the browser still refuses falls back to a download. */
export async function shareImage(file: File): Promise<SaveImageResult> {
  try {
    await navigator.share({ files: [file] })
    return "shared"
  } catch (error) {
    if (isDomError(error, "AbortError")) return "cancelled"
    if (isDomError(error, "NotAllowedError")) {
      downloadBlob(file, file.name)
      return "downloaded"
    }
    throw error
  }
}
