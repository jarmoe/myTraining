/** Reads a number typed with either a comma or a point. Anything else is undefined. */
export function parseDecimal(text: string): number | undefined {
  const t = text.trim().replace(',', '.')
  return /^\d+(\.\d*)?$|^\.\d+$/.test(t) ? Number(t) : undefined
}
