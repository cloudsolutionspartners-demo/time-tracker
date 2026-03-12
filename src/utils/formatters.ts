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
