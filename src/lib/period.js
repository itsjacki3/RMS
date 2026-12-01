import { useRef, useState } from 'react'
import { formatDate, lastMonths, todayISO } from './constants'

export const PRESET_LABELS = {
  '3': 'Last 3 months',
  '6': 'Last 6 months',
  '12': 'Last 12 months',
  ytd: 'This year so far',
  all: 'All time',
  custom: 'Custom range…',
}

/**
 * Turn the picker's state into { from, to } as 'YYYY-MM-DD' (both null = no limit),
 * or { error } while a custom range is incomplete or back to front.
 * "Last N months" means whole calendar months including the current one,
 * so "Last 3 months" in November starts on 1 September.
 */
export function resolvePeriod(value) {
  const { preset, from, to } = value
  const today = todayISO()
  if (preset === 'all') return { from: null, to: null }
  if (preset === 'ytd') return { from: `${today.slice(0, 4)}-01-01`, to: today }
  if (preset === 'custom') {
    if (!from || !to) return { error: 'Enter both dates as dd/mm/yy.' }
    if (from > to) return { error: 'The start date must be on or before the end date.' }
    return { from, to }
  }
  return { from: `${lastMonths(Number(preset))[0].key}-01`, to: today }
}

export function describeRange(range) {
  if (!range.from) return 'All time'
  return `${formatDate(range.from)} to ${formatDate(range.to)}`
}

/**
 * const period = usePeriod('6')
 * period.range      -> the last VALID { from, to } (it stays put while a custom date is half typed)
 * period.error      -> message when the current custom entry is not usable
 * <PeriodPicker period={period} presets={['3','6','12','ytd','custom']} />
 */
export function usePeriod(defaultPreset = '6') {
  const [value, setValue] = useState({ preset: defaultPreset, from: '', to: '' })
  const resolved = resolvePeriod(value)
  const lastValid = useRef(resolved.error ? { from: null, to: null } : resolved)
  if (!resolved.error) lastValid.current = resolved
  return { value, setValue, range: lastValid.current, error: resolved.error || '', preset: value.preset }
}
