const LOCALE = 'nb-NO'
export const WEEKDAYS = ['Mandag', 'Tirsdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lørdag', 'Søndag']

export function num(n: number, decimals = 1): string {
  return new Intl.NumberFormat(LOCALE, { maximumFractionDigits: decimals }).format(n)
}
/** For filling an input field: decimal comma, no grouping. */
export function inputNum(n: number | undefined): string {
  return n === undefined ? '' : String(n).replace('.', ',')
}
export function signed(n: number, decimals = 1): string {
  const r = Number(n.toFixed(decimals))
  return r > 0 ? `+${num(r, decimals)}` : r < 0 ? `−${num(-r, decimals)}` : '0'
}
const date = (d: string) => new Date(`${d}T12:00:00`)
export function shortDate(d: string): string {
  return new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short' }).format(date(d))
}
export function longDate(d: string): string {
  return new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' }).format(date(d))
}
export function fullDate(d: string): string {
  return new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' }).format(date(d))
}
export const count = (n: number, one: string, many: string) => `${num(n, 0)} ${n === 1 ? one : many}`
export function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
