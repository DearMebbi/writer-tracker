import { useSyncExternalStore } from 'react'

export type Entry = { date: string; words: number; chars: number }

// Formats a date as YYYY-MM-DD in your local time zone
export function toKey(d: Date) {
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

export function fromKey(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key: string, amount: number) {
  const d = fromKey(key)
  d.setDate(d.getDate() + amount)
  return toKey(d)
}

const subscribe = () => () => {}

// Today's date, calculated only in the browser ('' on the server)
export function useToday() {
  return useSyncExternalStore(
    subscribe,
    () => toKey(new Date()),
    () => ''
  )
}