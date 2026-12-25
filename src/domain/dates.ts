const pad = (n: number) => String(n).padStart(2, '0')
/** Noon avoids every daylight saving edge. */
const at = (date: string) => new Date(`${date}T12:00:00`)

export function localDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
export function localTime(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}
export const today = () => localDate(new Date())

export function addDays(date: string, days: number): string {
  const d = at(date)
  d.setDate(d.getDate() + days)
  return localDate(d)
}
export function daysBetween(from: string, to: string): number {
  return Math.round((at(to).getTime() - at(from).getTime()) / 86_400_000)
}
/** 0 is Monday. */
export function weekday(date: string): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
  return ((at(date).getDay() + 6) % 7) as 0 | 1 | 2 | 3 | 4 | 5 | 6
}
export function weekStart(date: string): string {
  return addDays(date, -weekday(date))
}
