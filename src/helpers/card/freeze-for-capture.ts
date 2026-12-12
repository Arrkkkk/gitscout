/** Properties that give color to SVG parts; written with their resolved values in the image. */
const SVG_PAINT = ["fill", "stroke"] as const

/**
 * Freezes the card in its on-screen state while an image is captured and returns a function to undo it.
 * - The floating animation of the decorations is stopped; otherwise the copy restarts the animation from the beginning
 *   and the decorations are captured in the first frame, i.e. invisible.
 * - The `fill`/`stroke` values of SVG parts are CSS variables like `var(--card-accent)`. The image
 *   library doesn't carry variables into the inner parts of an SVG, so the color can't be resolved and falls to black;
 *   that's why the computed color is written inline on each part.
 */
export function freezeForCapture(node: HTMLElement): () => void {
  node.setAttribute("data-capturing", "")
  const restores = Array.from(node.querySelectorAll<SVGElement>("svg *")).flatMap((element) => {
    const computed = getComputedStyle(element)
    return SVG_PAINT.map((property) => {
      const previous = element.style.getPropertyValue(property)
      element.style.setProperty(property, computed.getPropertyValue(property))
      return () => {
        if (previous) element.style.setProperty(property, previous)
        else element.style.removeProperty(property)
      }
    })
  })
  return () => {
    node.removeAttribute("data-capturing")
    for (const restore of restores) restore()
  }
}
