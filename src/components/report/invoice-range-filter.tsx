import { useState } from 'react'
import { Info, RefreshCw, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { parseInvoiceNo } from '@/lib/format'
import { useI18n } from '@/i18n/i18n'
import type { InvoiceEndMode, InvoiceRange } from '@/services/statistics'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'

const toDraft = (range: InvoiceRange | null) => ({
  from: range ? String(range.fromInvoice) : '',
  to: range?.toInvoice ? String(range.toInvoice) : '',
  endMode: range?.endMode ?? ('invoice' as InvoiceEndMode),
})

/** First invoice number, and where to stop: another invoice, now, or the end of the first invoice's day. */
export function InvoiceRangeFilter({
  value,
  loading,
  onApply,
  onReset,
}: {
  value: InvoiceRange | null
  loading?: boolean
  onApply: (range: InvoiceRange) => void
  onReset: () => void
}) {
  const { t } = useI18n()
  const [draft, setDraft] = useState(() => toDraft(value))
  const [synced, setSynced] = useState(value)

  // Follow outside changes (browser back/forward changes the URL search params).
  if (
    synced?.fromInvoice !== value?.fromInvoice ||
    synced?.toInvoice !== value?.toInvoice ||
    synced?.endMode !== value?.endMode
  ) {
    setSynced(value)
    setDraft(toDraft(value))
  }

  const from = parseInvoiceNo(draft.from)
  const to = parseInvoiceNo(draft.to)
  const byInvoice = draft.endMode === 'invoice'
  const fromInvalid = draft.from !== '' && !from
  const toInvalid = byInvoice && draft.to !== '' && (!to || (!!from && to < from))
  const error = fromInvalid || (toInvalid && !to) ? t('pharmacy.numberError') : toInvalid ? t('pharmacy.rangeError') : null
  const pristine = !value && !draft.from && !draft.to && byInvoice
  const ready = !!from && !error && (!byInvoice || !!to)

  return (
    <section
      aria-label={t('pharmacy.filter')}
      className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5"
      data-print="hide"
    >
      <form
        className="flex flex-wrap items-end gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!ready || !from) return
          onApply({ fromInvoice: from, endMode: draft.endMode, toInvoice: byInvoice ? to : undefined })
        }}
      >
        <div className="flex min-w-0 flex-1 basis-[200px] flex-col gap-1.5">
          <label htmlFor="fromInvoice" className="text-sm font-semibold text-strong">
            {t('pharmacy.fromInvoice')}
          </label>
          <Input
            id="fromInvoice"
            inputMode="numeric"
            autoComplete="off"
            className="tabular"
            value={draft.from}
            aria-invalid={fromInvalid || undefined}
            onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value.trim() }))}
          />
        </div>
        <div className="flex min-w-0 flex-1 basis-[200px] flex-col gap-1.5">
          <label htmlFor="toInvoice" className="text-sm font-semibold text-strong">
            {t('pharmacy.toInvoice')}
          </label>
          <Input
            id="toInvoice"
            inputMode="numeric"
            autoComplete="off"
            className="tabular"
            value={byInvoice ? draft.to : ''}
            disabled={!byInvoice}
            aria-invalid={toInvalid || undefined}
            onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value.trim() }))}
          />
        </div>
        <div className="flex min-h-10 flex-wrap items-center gap-x-5 gap-y-2">
          {(['now', 'day'] as const).map((mode) => (
            <label key={mode} className="flex cursor-pointer items-center gap-2 text-sm text-strong">
              <Checkbox
                checked={draft.endMode === mode}
                onCheckedChange={(on) => setDraft((d) => ({ ...d, endMode: on ? mode : 'invoice' }))}
              />
              {t(mode === 'now' ? 'pharmacy.untilNow' : 'pharmacy.untilDayEnd')}
            </label>
          ))}
        </div>
        <Button type="submit" disabled={!ready || loading} className="shrink-0">
          <RefreshCw className={cn(loading && 'animate-spin')} />
          {t('common.fetchData')}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pristine}
          className="shrink-0"
          onClick={() => {
            setDraft(toDraft(null))
            onReset()
          }}
        >
          <RotateCcw />
          {t('pharmacy.reset')}
        </Button>
      </form>

      {error && (
        <p role="alert" className="-mt-1 text-[13px] text-red-600">
          {error}
        </p>
      )}
      <p className="flex items-center gap-2 text-[13px] text-grey-600">
        <Info className="size-4 shrink-0" />
        {t('pharmacy.hint')}
      </p>
    </section>
  )
}
