/**
 * Formats a total number of seconds into HH:MM:SS string with zero-padding.
 */
export function formatElapsed(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = Math.floor(totalSeconds % 60)

  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
}

/**
 * Formats hours as "X.XXh" with exactly 2 decimal places.
 */
export function formatHours(hours: number): string {
  return `${hours.toFixed(2)}h`
}

/**
 * Formats a YYYY-MM-DD date string as a short readable date like "Mar 9".
 */
export function formatDateShort(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date)
}
