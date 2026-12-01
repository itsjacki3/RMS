import DateInput from './DateInput'
import { describeRange, PRESET_LABELS } from '../lib/period'
import { firstOfMonthsAgo, formatDate, todayISO } from '../lib/constants'

/**
 * Period chooser: preset durations plus a custom dd/mm/yy range.
 *   const period = usePeriod('6')
 *   <PeriodPicker period={period} presets={['3', '6', '12', 'ytd', 'custom']} snapMonths />
 * snapMonths: tell the person the range is rounded out to whole months (used by reports).
 */
export default function PeriodPicker({ period, presets = ['3', '6', '12', 'ytd', 'all', 'custom'], snapMonths = false }) {
  const { value, setValue, range, error } = period

  function choose(preset) {
    if (preset === 'custom' && !value.from && !value.to) {
      setValue({ preset, from: firstOfMonthsAgo(12), to: todayISO() })
    } else {
      setValue({ ...value, preset })
    }
  }

  const note = error ? null : snapMonths && range.from
    ? `Whole months: ${formatDate(`${range.from.slice(0, 7)}-01`)} to month-end of ${formatDate(range.to)}`
    : describeRange(range)

  return (
    <div className="period-picker">
      <label className="period-field">
        <span>Period</span>
        <select value={value.preset} onChange={(e) => choose(e.target.value)}>
          {presets.map((p) => <option key={p} value={p}>{PRESET_LABELS[p]}</option>)}
        </select>
      </label>

      {value.preset === 'custom' && (
        <>
          <div className="period-field">
            <span>From</span>
            <DateInput value={value.from} onChange={(v) => setValue({ ...value, from: v })} />
          </div>
          <div className="period-field">
            <span>To</span>
            <DateInput value={value.to} onChange={(v) => setValue({ ...value, to: v })} />
          </div>
        </>
      )}

      <div className="period-note">{error ? <span className="field-error">{error}</span> : note}</div>
    </div>
  )
}
