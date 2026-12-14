import { addDays, differenceInCalendarDays, endOfMonth, format, isValid, parseISO, startOfMonth, subMonths } from 'date-fns'

export const DAY = 'yyyy-MM-dd'

export const today = () => format(new Date(), DAY)

export const toDay = (d: Date) => format(d, DAY)

export const parseDay = (s: string | undefined) => {
  if (!s) return undefined
  const d = parseISO(s)
  return isValid(d) ? d : undefined
}

export const isDay = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !!parseDay(s)

export const daysBetween = (from: string, to: string) => {
  const a = parseDay(from)
  const b = parseDay(to)
  return a && b ? differenceInCalendarDays(b, a) : NaN
}

export type PresetKey = 'today' | 'd7' | 'd30' | 'month' | 'prev'

export const presetRange = (key: PresetKey, now = new Date()) => {
  switch (key) {
    case 'today':
      return { fromDate: toDay(now), toDate: toDay(now) }
    case 'd7':
      return { fromDate: toDay(addDays(now, -6)), toDate: toDay(now) }
    case 'd30':
      return { fromDate: toDay(addDays(now, -29)), toDate: toDay(now) }
    case 'month':
      return { fromDate: toDay(startOfMonth(now)), toDate: toDay(now) }
    case 'prev': {
      const prev = subMonths(now, 1)
      return { fromDate: toDay(startOfMonth(prev)), toDate: toDay(endOfMonth(prev)) }
    }
  }
}

export const matchPreset = (range: { fromDate: string; toDate: string }): PresetKey | null => {
  for (const key of ['today', 'd7', 'd30', 'month', 'prev'] as const) {
    const r = presetRange(key)
    if (r.fromDate === range.fromDate && r.toDate === range.toDate) return key
  }
  return null
}

export const defaultRange = () => presetRange('d30')
