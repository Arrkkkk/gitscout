/** GitHub logins ignore case; false when either is missing. */
export function sameLogin(a: string | null | undefined, b: string | null | undefined): boolean {
  if (a == null || b == null) return false
  return a.toLowerCase() === b.toLowerCase()
}
