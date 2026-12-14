import type { ComponentProps, ReactNode } from 'react'
import { AlertCircle, ChevronLeft, ChevronRight, Inbox, RotateCw, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { barWidth, formatInt } from '@/lib/format'
import { useI18n } from '@/i18n/i18n'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

/** Title block with the navy rule underneath, as in every report in the design. */
export function PageHeader({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-navy-900 pb-4">
      <div className="flex max-w-[72ch] flex-col gap-1">
        <h1 className="font-display text-[28px] leading-tight font-semibold">{title}</h1>
        <p className="text-sm leading-relaxed text-grey-600">{description}</p>
      </div>
      {actions && (
        <div className="flex flex-wrap gap-2" data-print="hide">
          {actions}
        </div>
      )}
    </div>
  )
}

/** White bordered section; `header` renders above a hairline. */
export function Panel({ header, className, children, ...props }: ComponentProps<'section'> & { header?: ReactNode }) {
  return (
    <section className={cn('flex min-w-0 flex-col rounded-lg border border-border bg-card', className)} {...props}>
      {header && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">{header}</div>
      )}
      {children}
    </section>
  )
}

export function PanelTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-lg leading-tight font-medium">{children}</h2>
}

export function StatCard({
  icon: Icon,
  label,
  value,
  caption,
  inverse,
  loading,
  valueClassName,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: ReactNode
  caption?: ReactNode
  inverse?: boolean
  loading?: boolean
  valueClassName?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-lg p-5',
        inverse ? 'bg-navy-900 text-white' : 'border border-border bg-card',
      )}
    >
      <div className={cn('flex items-center gap-2 text-sm', inverse ? 'text-navy-100' : 'text-grey-600')}>
        <Icon className="size-4" />
        <span>{label}</span>
      </div>
      {loading ? (
        <Skeleton className={cn('h-9 w-28', inverse && 'bg-white/15')} />
      ) : (
        <div
          className={cn(
            'font-numeric text-[32px] leading-[1.1] font-bold tabular',
            inverse ? 'text-white' : 'text-strong',
            valueClassName,
          )}
        >
          {value}
        </div>
      )}
      {caption && <div className={cn('text-[13px]', inverse ? 'text-navy-100' : 'text-grey-600')}>{caption}</div>}
    </div>
  )
}

export function SearchInput({ className, ...props }: ComponentProps<'input'>) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-grey-500" />
      <Input type="search" className="h-8 ps-9" {...props} />
    </div>
  )
}

/** Thin progress bar with the percentage beside it (clinic share / doctor share columns). */
export function ShareBar({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 flex-1 rounded-full bg-grey-100">
        <div className="h-1.5 rounded-full bg-navy-900" style={{ width: barWidth(value, max) }} />
      </div>
      <span className="w-12 shrink-0 text-end text-grey-600 tabular">{label}</span>
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useI18n()
  return (
    <div role="alert" className="m-5 flex flex-wrap items-start gap-3 rounded-md border border-red-100 bg-red-50 p-4 text-red-700">
      <AlertCircle className="mt-0.5 size-5 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="font-semibold">{t('common.errorTitle')}</span>
        <span className="text-sm">{error instanceof Error ? error.message : String(error)}</span>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCw />
          {t('common.retry')}
        </Button>
      )}
    </div>
  )
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-5 py-14 text-center text-grey-600">
      <Inbox className="size-8 text-grey-400" />
      <span className="text-sm">{message}</span>
    </div>
  )
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-3 p-5" aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-9 w-full" />
      ))}
    </div>
  )
}

const pageWindow = (page: number, total: number) => {
  const size = Math.min(5, total)
  const start = Math.max(1, Math.min(page - 2, total - size + 1))
  return Array.from({ length: size }, (_, i) => start + i)
}

export function Pagination({
  page,
  pageSize,
  total,
  pageSizes,
  onPage,
  onPageSize,
}: {
  page: number
  pageSize: number
  total: number
  pageSizes: number[]
  onPage: (page: number) => void
  onPageSize: (size: number) => void
}) {
  const { t, tx, locale, dir } = useI18n()
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(total, page * pageSize)
  // "Previous" points toward the start of the line: right in Arabic, left in English.
  const Prev = dir === 'rtl' ? ChevronRight : ChevronLeft
  const Next = dir === 'rtl' ? ChevronLeft : ChevronRight

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-4 border-t border-border px-5 py-4"
      data-print="hide"
    >
      <span className="text-sm text-grey-600">
        {tx('common.showing', {
          range: <strong className="font-semibold text-strong tabular">{`${formatInt(from, locale)}–${formatInt(to, locale)}`}</strong>,
          total: <strong className="font-semibold text-strong tabular">{formatInt(total, locale)}</strong>,
        })}
      </span>
      <div className="flex items-center gap-2">
        <span className="text-sm text-grey-600">{t('common.rowsPerPage')}</span>
        <Select value={String(pageSize)} onValueChange={(v) => onPageSize(Number(v))}>
          <SelectTrigger size="sm" className="w-[84px]" aria-label={t('common.rowsPerPage')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {pageSizes.map((s) => (
              <SelectItem key={s} value={String(s)}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <nav className="flex items-center gap-1" aria-label="pagination">
        <Button variant="outline" size="icon-sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label={t('common.previous')}>
          <Prev />
        </Button>
        {pageWindow(page, pages).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPage(p)}
            aria-current={p === page ? 'page' : undefined}
            className={cn(
              'inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm tabular transition-colors',
              p === page ? 'bg-navy-900 font-semibold text-white' : 'font-medium text-strong hover:bg-navy-50',
            )}
          >
            {formatInt(p, locale)}
          </button>
        ))}
        <Button variant="outline" size="icon-sm" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label={t('common.next')}>
          <Next />
        </Button>
      </nav>
    </div>
  )
}
