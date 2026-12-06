/** Only a path on this site: starts with one slash, not `//` or `/\`. */
export function safeReturnTo(value: string | null | undefined, fallback = '/admin'): string {
  return value && /^\/(?![/\\])/.test(value) ? value : fallback
}
