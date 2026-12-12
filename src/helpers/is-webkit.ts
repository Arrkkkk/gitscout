/**
 * Safari and every iOS browser (Chrome and Firefox on iOS run on WebKit too). Its first html-to-image draw
 * leaves images such as the avatar blank, so captures there draw once to warm up before the real one.
 */
export function isWebKit(): boolean {
  if (typeof navigator === "undefined") return false
  const agent = navigator.userAgent
  return /AppleWebKit/.test(agent) && !/Chrome|Chromium|Android/.test(agent)
}
