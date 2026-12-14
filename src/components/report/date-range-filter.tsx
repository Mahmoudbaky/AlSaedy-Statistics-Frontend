import { useState, type ReactNode } from 'react'
import { format } from 'date-fns'
import { arSA, enUS } from 'date-fns/locale'
import { CalendarDays, Info, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { daysBetween, matchPreset, parseDay, presetRange, toDay, type PresetKey } from '@/lib/dates'
import { useI18n } from '@/i18n/i18n'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

export interface DayRange {
  fromDate: string
  toDate: string
}

function DatePicker({
  id,
  label,
  value,
  onChange,
  invalid,
}: {
  id: string
  label: string
  value: string
  onChange: (day: string) => void
  invalid?: boolean
}) {
  const { t, lang } = useI18n()
  const [open, setOpen] = useState(false)
  const [now] = useState(() => new Date())
  const date = parseDay(value)

  return (
    <div className="flex min-w-0 flex-1 basis-[200px] flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-strong">
        {label}
      </label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            aria-invalid={invalid || undefined}
            className={cn(
              'flex h-10 w-full items-center gap-2 rounded-md border border-grey-300 bg-white px-3 text-start text-sm text-strong shadow-field transition-[border-color,box-shadow] outline-none',
              'focus-visible:border-sky-500 focus-visible:shadow-focus aria-expanded:border-sky-500 aria-expanded:shadow-focus aria-invalid:border-red-500',
            )}
          >
            <CalendarDays className="size-4 text-grey-500" />
            <span className={cn('tabular', !date && 'text-grey-400')}>
              {date ? format(date, 'yyyy/MM/dd') : t('common.pickDate')}
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            locale={lang === 'ar' ? arSA : enUS}
            selected={date}
            defaultMonth={date}
            onSelect={(d) => {
              if (d) onChange(toDay(d))
              setOpen(false)
            }}
            disabled={{ after: now }}
            autoFocus
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}

const PRESETS: PresetKey[] = ['today', 'd7', 'd30', 'month', 'prev']

/**
 * From/To pickers with a submit button. The draft range is local; `onApply` fires on submit
 * (or straight away when a quick-range preset is picked).
 */
export function DateRangeFilter({
  value,
  onApply,
  loading,
  submitLabel,
  maxDays,
  presets,
  extra,
  hint,
}: {
  value: DayRange
  onApply: (range: DayRange) => void
  loading?: boolean
  submitLabel: string
  maxDays?: number
  presets?: boolean
  /** Extra controls placed before the submit button (e.g. patient type). */
  extra?: ReactNode
  hint?: string
}) {
  const { t } = useI18n()
  const [draft, setDraft] = useState(value)
  const [synced, setSynced] = useState(value)

  // Follow outside changes (browser back/forward changes the URL search params).
  if (synced.fromDate !== value.fromDate || synced.toDate !== value.toDate) {
    setSynced(value)
    setDraft(value)
  }

  const span = daysBetween(draft.fromDate, draft.toDate)
  const error =
    span < 0
      ? t('common.rangeError')
      : maxDays != null && span > maxDays - 1
        ? t('common.maxRangeError', { days: maxDays })
        : null

  const activePreset = matchPreset(value)

  return (
    <section
      aria-label={t('common.periodFilter')}
      className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5"
      data-print="hide"
    >
      <form
        className="flex flex-wrap items-end gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!error) onApply(draft)
        }}
      >
        <DatePicker
          id="fromDate"
          label={t('common.fromDate')}
          value={draft.fromDate}
          invalid={!!error}
          onChange={(fromDate) => setDraft((d) => ({ ...d, fromDate }))}
        />
        <DatePicker
          id="toDate"
          label={t('common.toDate')}
          value={draft.toDate}
          invalid={!!error}
          onChange={(toDate) => setDraft((d) => ({ ...d, toDate }))}
        />
        {extra}
        <Button type="submit" disabled={!!error || loading} className="shrink-0">
          <RefreshCw className={cn(loading && 'animate-spin')} />
          {submitLabel}
        </Button>
      </form>

      {error && (
        <p role="alert" className="-mt-1 text-[13px] text-red-600">
          {error}
        </p>
      )}

      {presets && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="me-1 text-[13px] text-grey-600">{t('presets.label')}</span>
          {PRESETS.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={activePreset === key}
              onClick={() => onApply(presetRange(key))}
              className={cn(
                'inline-flex h-[30px] items-center rounded-full border px-3.5 text-sm font-medium leading-none transition-colors',
                activePreset === key
                  ? 'border-navy-900 bg-navy-900 text-white'
                  : 'border-grey-300 bg-card text-strong hover:bg-navy-50',
              )}
            >
              {t(`presets.${key}`)}
            </button>
          ))}
        </div>
      )}

      {hint && (
        <p className="flex items-center gap-2 text-[13px] text-grey-600">
          <Info className="size-4" />
          {hint}
        </p>
      )}
    </section>
  )
}
