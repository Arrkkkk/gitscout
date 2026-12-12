/** An SVG string as a base64 data URI, for an `<img>` drawn by Satori. */
export const svgDataUri = (svg: string) =>
  `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`
