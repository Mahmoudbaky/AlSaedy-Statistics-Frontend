import { Fragment, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { ChevronDown, Download, Package, Pill, ReceiptText, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { downloadCsv } from '@/lib/export'
import { formatInt, formatMoney, visitDay, visitTime } from '@/lib/format'
import { useI18n } from '@/i18n/i18n'
import { usePharmacyInvoices, usePharmacyItems } from '@/hooks/use-statistics'
import { statisticsService, type InvoiceRange, type PharmacyInvoice, type PharmacyItem } from '@/services/statistics'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { InvoiceRangeFilter } from '@/components/report/invoice-range-filter'
import {
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  Panel,
  PanelTitle,
  SearchInput,
  StatCard,
  TableSkeleton,
} from '@/components/report/report-ui'

const PAGE_SIZES = [10, 20, 50]
/** Most invoices the API returns in one request. */
const MAX_EXPORT = 5000

const rangeName = (r: InvoiceRange) => `${r.fromInvoice}_${r.toInvoice ?? r.endMode}`

function ItemsPanel({ items, loading }: { items: PharmacyItem[]; loading: boolean }) {
  const { t, lang, locale } = useI18n()
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const n = (v: number) => formatInt(v, locale)
  const money = (v: number) => formatMoney(v, locale)

  const term = filter.trim().toLowerCase()
  const visible = term
    ? items.filter((i) => String(i.code).includes(term) || (i.name ?? '').toLowerCase().includes(term))
    : items
  const currentPage = Math.min(page, Math.max(1, Math.ceil(visible.length / pageSize)))
  const rows = visible.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  return (
    <Panel
      header={
        <>
          <PanelTitle>{t('pharmacy.itemsTab')}</PanelTitle>
          <SearchInput
            className="min-w-[220px] flex-[0_1_340px]"
            placeholder={t('pharmacy.searchItem')}
            aria-label={t('pharmacy.searchItem')}
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value)
              setPage(1)
            }}
          />
        </>
      }
    >
      {loading ? (
        <TableSkeleton rows={8} />
      ) : visible.length === 0 ? (
        <EmptyState message={t(term ? 'common.noResults' : 'pharmacy.noData')} />
      ) : (
        <>
          <Table className="min-w-[1080px]">
            <TableHeader>
              <TableRow>
                <TableHead>{t('pharmacy.code')}</TableHead>
                <TableHead>{t('pharmacy.item')}</TableHead>
                <TableHead>{t('pharmacy.class')}</TableHead>
                <TableHead>{t('pharmacy.company')}</TableHead>
                <TableHead>{t('pharmacy.unit')}</TableHead>
                <TableHead className="text-end">{t('pharmacy.price')}</TableHead>
                <TableHead className="text-end">{t('pharmacy.quantity')}</TableHead>
                <TableHead className="text-end">{t('pharmacy.invoices')}</TableHead>
                <TableHead className="text-end">{t('pharmacy.total')}</TableHead>
                <TableHead className="text-end">{t('pharmacy.discount')}</TableHead>
                <TableHead className="text-end">{t('pharmacy.vat')}</TableHead>
                <TableHead className="text-end">{t('pharmacy.net')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((i) => (
                <TableRow key={i.code}>
                  <TableCell className="text-grey-600 tabular">{i.code}</TableCell>
                  <TableHead scope="row" className="bg-transparent text-sm font-semibold text-strong">
                    <bdi>{i.name ?? '—'}</bdi>
                  </TableHead>
                  <TableCell>{(lang === 'en' && i.classEn) || i.classAr || '—'}</TableCell>
                  <TableCell>{i.company ?? '—'}</TableCell>
                  <TableCell>{i.unit ?? '—'}</TableCell>
                  <TableCell className="text-end whitespace-nowrap tabular">
                    <bdi dir="ltr">
                      {i.minPrice === i.maxPrice ? money(i.minPrice) : `${money(i.minPrice)} – ${money(i.maxPrice)}`}
                    </bdi>
                  </TableCell>
                  <TableCell className="text-end text-[15px] font-bold text-strong tabular">{n(i.quantity)}</TableCell>
                  <TableCell className="text-end tabular">{n(i.invoices)}</TableCell>
                  <TableCell className="text-end tabular">{money(i.total)}</TableCell>
                  <TableCell className="text-end tabular">{money(i.discount)}</TableCell>
                  <TableCell className="text-end tabular">{money(i.vat)}</TableCell>
                  <TableCell className="text-end font-bold text-strong tabular">{money(i.net)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination
            page={currentPage}
            pageSize={pageSize}
            total={visible.length}
            pageSizes={PAGE_SIZES}
            onPage={setPage}
            onPageSize={(s) => {
              setPageSize(s)
              setPage(1)
            }}
          />
        </>
      )}
    </Panel>
  )
}

function InvoiceItems({ invoice }: { invoice: PharmacyInvoice }) {
  const { t, locale } = useI18n()
  const money = (v: number) => formatMoney(v, locale)
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t('pharmacy.code')}</TableHead>
          <TableHead>{t('pharmacy.item')}</TableHead>
          <TableHead className="text-end">{t('pharmacy.price')}</TableHead>
          <TableHead className="text-end">{t('pharmacy.quantity')}</TableHead>
          <TableHead className="text-end">{t('pharmacy.total')}</TableHead>
          <TableHead className="text-end">{t('pharmacy.discount')}</TableHead>
          <TableHead className="text-end">{t('pharmacy.vat')}</TableHead>
          <TableHead className="text-end">{t('pharmacy.net')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoice.items.map((i, index) => (
          <TableRow key={`${i.code}-${index}`}>
            <TableCell className="text-grey-600 tabular">{i.code}</TableCell>
            <TableCell className="text-strong">
              <bdi>{i.name ?? '—'}</bdi>
            </TableCell>
            <TableCell className="text-end tabular">{money(i.price)}</TableCell>
            <TableCell className="text-end font-semibold text-strong tabular">{formatInt(i.quantity, locale)}</TableCell>
            <TableCell className="text-end tabular">{money(i.total)}</TableCell>
            <TableCell className="text-end tabular">{money(i.discount)}</TableCell>
            <TableCell className="text-end tabular">{money(i.vat)}</TableCell>
            <TableCell className="text-end font-semibold text-strong tabular">{money(i.net)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function InvoicesPanel({ range }: { range: InvoiceRange }) {
  const { t, tx, lang, locale } = useI18n()
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [open, setOpen] = useState<number | null>(null)

  // The search runs on the server: wait until typing stops.
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(filter.trim())
      setPage(1)
    }, 500)
    return () => clearTimeout(id)
  }, [filter])

  const query = usePharmacyInvoices(range, { page, pageSize, search })
  const invoices = query.data?.invoices ?? []
  const money = (v: number) => formatMoney(v, locale)

  return (
    <Panel
      header={
        <>
          <PanelTitle>{t('pharmacy.invoicesTab')}</PanelTitle>
          <SearchInput
            className="min-w-[220px] flex-[0_1_340px]"
            placeholder={t('pharmacy.searchInvoice')}
            aria-label={t('pharmacy.searchInvoice')}
            maxLength={50}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </>
      }
    >
      {query.error ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : query.isPending ? (
        <TableSkeleton rows={8} />
      ) : invoices.length === 0 ? (
        <EmptyState message={t(search ? 'common.noResults' : 'pharmacy.noData')} />
      ) : (
        <div aria-busy={query.isFetching} className={cn('transition-opacity', query.isPlaceholderData && 'opacity-60')}>
          <Table className="min-w-[1080px]">
            <TableHeader>
              <TableRow>
                <TableHead>{t('pharmacy.invoiceNo')}</TableHead>
                <TableHead>{t('pharmacy.date')}</TableHead>
                <TableHead>{t('pharmacy.type')}</TableHead>
                <TableHead>{t('pharmacy.patient')}</TableHead>
                <TableHead>{t('pharmacy.user')}</TableHead>
                <TableHead className="text-end">{t('pharmacy.items')}</TableHead>
                <TableHead className="text-end">{t('pharmacy.total')}</TableHead>
                <TableHead className="text-end">{t('pharmacy.discount')}</TableHead>
                <TableHead className="text-end">{t('pharmacy.vat')}</TableHead>
                <TableHead className="text-end">{t('pharmacy.paid')}</TableHead>
                <TableHead className="text-end">{t('pharmacy.companyShare')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((v) => {
                const expanded = open === v.invoiceNo
                return (
                  <Fragment key={v.invoiceNo}>
                    <TableRow>
                      <TableHead scope="row" className="bg-transparent">
                        <button
                          type="button"
                          aria-expanded={expanded}
                          onClick={() => setOpen(expanded ? null : v.invoiceNo)}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 tabular hover:text-navy-900"
                        >
                          <ChevronDown className={cn('size-4 transition-transform', expanded && 'rotate-180')} />
                          {v.invoiceNo}
                        </button>
                      </TableHead>
                      <TableCell className="whitespace-nowrap tabular">
                        <bdi dir="ltr">{`${visitDay(v.date)} ${visitTime(v.date)}`}</bdi>
                      </TableCell>
                      <TableCell>
                        <Badge size="sm">{t(v.type === 2 ? 'pharmacy.credit' : 'pharmacy.cash')}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-0.5">
                          <span className="text-strong">{v.patientName ?? '—'}</span>
                          {!!v.fileNo && (
                            <span className="text-[13px] text-grey-600">
                              {tx('unpaid.file', { no: <span className="tabular">{v.fileNo}</span> })}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{(lang === 'ar' ? v.userAr || v.userEn : v.userEn || v.userAr) || '—'}</TableCell>
                      <TableCell className="text-end tabular">{formatInt(v.items.length, locale)}</TableCell>
                      <TableCell className="text-end tabular">{money(v.total)}</TableCell>
                      <TableCell className="text-end tabular">{money(v.discount)}</TableCell>
                      <TableCell className="text-end tabular">{money(v.vat)}</TableCell>
                      <TableCell className="text-end font-bold text-strong tabular">{money(v.paid)}</TableCell>
                      <TableCell className="text-end tabular">{money(v.companyShare)}</TableCell>
                    </TableRow>
                    {expanded && (
                      <TableRow>
                        <TableCell colSpan={11} className="bg-grey-50 px-6 py-3">
                          <InvoiceItems invoice={v} />
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                )
              })}
            </TableBody>
          </Table>
          <Pagination
            page={page}
            pageSize={pageSize}
            total={query.data?.total ?? 0}
            pageSizes={PAGE_SIZES}
            onPage={setPage}
            onPageSize={(s) => {
              setPageSize(s)
              setPage(1)
            }}
          />
        </div>
      )}
    </Panel>
  )
}

export function PharmacyPage() {
  const { t, lang, locale } = useI18n()
  const search = useSearch({ from: '/app/pharmacy' })
  const navigate = useNavigate({ from: '/pharmacy' })
  const view = search.view ?? 'items'
  const endMode = search.end ?? 'invoice'
  const range = useMemo<InvoiceRange | null>(
    () =>
      search.from && (endMode !== 'invoice' || search.to)
        ? { fromInvoice: search.from, endMode, toInvoice: endMode === 'invoice' ? search.to : undefined }
        : null,
    [search.from, search.to, endMode],
  )

  const query = usePharmacyItems(range)
  const [exporting, setExporting] = useState(false)
  const data = query.data
  const loading = query.isPending
  const n = (v: number) => formatInt(v, locale)

  const exportItems = (r: InvoiceRange, items: PharmacyItem[]) =>
    downloadCsv(
      `pharmacy-items_${rangeName(r)}`,
      [
        t('pharmacy.code'),
        t('pharmacy.item'),
        t('pharmacy.class'),
        t('pharmacy.company'),
        t('pharmacy.unit'),
        t('pharmacy.minPrice'),
        t('pharmacy.maxPrice'),
        t('pharmacy.quantity'),
        t('pharmacy.invoices'),
        t('pharmacy.total'),
        t('pharmacy.discount'),
        t('pharmacy.vat'),
        t('pharmacy.net'),
      ],
      items.map((i) => [
        i.code,
        i.name,
        (lang === 'en' && i.classEn) || i.classAr,
        i.company,
        i.unit,
        i.minPrice.toFixed(2),
        i.maxPrice.toFixed(2),
        i.quantity,
        i.invoices,
        i.total.toFixed(2),
        i.discount.toFixed(2),
        i.vat.toFixed(2),
        i.net.toFixed(2),
      ]),
    )

  /** One row per invoice line, so the file holds the items too. */
  const exportInvoices = async (r: InvoiceRange) => {
    setExporting(true)
    try {
      const { invoices } = await statisticsService.pharmacyInvoices(r, { page: 1, pageSize: MAX_EXPORT, search: '' })
      downloadCsv(
        `pharmacy-invoices_${rangeName(r)}`,
        [
          t('pharmacy.invoiceNo'),
          t('pharmacy.date'),
          t('pharmacy.type'),
          t('unpaid.fileNo'),
          t('pharmacy.patient'),
          t('pharmacy.user'),
          t('pharmacy.code'),
          t('pharmacy.item'),
          t('pharmacy.price'),
          t('pharmacy.quantity'),
          t('pharmacy.total'),
          t('pharmacy.discount'),
          t('pharmacy.vat'),
          t('pharmacy.net'),
        ],
        invoices.flatMap((v) =>
          v.items.map((i) => [
            v.invoiceNo,
            `${visitDay(v.date)} ${visitTime(v.date)}`,
            t(v.type === 2 ? 'pharmacy.credit' : 'pharmacy.cash'),
            v.fileNo,
            v.patientName,
            lang === 'ar' ? v.userAr || v.userEn : v.userEn || v.userAr,
            i.code,
            i.name,
            i.price.toFixed(2),
            i.quantity,
            i.total.toFixed(2),
            i.discount.toFixed(2),
            i.vat.toFixed(2),
            i.net.toFixed(2),
          ]),
        ),
      )
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error))
    } finally {
      setExporting(false)
    }
  }

  const tooMany = view === 'invoices' && (data?.totals.invoices ?? 0) > MAX_EXPORT
  const point = (p: { invoiceNo: number; date: string }) => (
    <bdi className="font-semibold text-strong tabular">{`${p.invoiceNo} (${visitDay(p.date)} ${visitTime(p.date)})`}</bdi>
  )
  const { tx } = useI18n()

  const tabs = [
    { value: 'items' as const, label: t('pharmacy.itemsTab'), icon: Pill, count: data?.totals.items },
    { value: 'invoices' as const, label: t('pharmacy.invoicesTab'), icon: ReceiptText, count: data?.totals.invoices },
  ]

  return (
    <>
      <PageHeader
        title={t('pharmacy.title')}
        description={t('pharmacy.description')}
        actions={
          <div className="flex flex-col items-end gap-1">
            <Button
              variant="secondary"
              disabled={!range || !data?.items.length || query.isPlaceholderData || !!query.error || tooMany || exporting}
              onClick={() => {
                if (!range || !data) return
                if (view === 'items') exportItems(range, data.items)
                else void exportInvoices(range)
              }}
            >
              <Download />
              {t('common.exportExcel')}
            </Button>
            {tooMany && <span className="text-[13px] text-grey-600">{t('pharmacy.exportLimit', { max: n(MAX_EXPORT) })}</span>}
          </div>
        }
      />

      <InvoiceRangeFilter
        value={range}
        loading={!!range && query.isFetching}
        onReset={() => navigate({ search: (s) => ({ view: s.view }) })}
        onApply={(r) => {
          if (r.fromInvoice === range?.fromInvoice && r.toInvoice === range?.toInvoice && r.endMode === range?.endMode) {
            void query.refetch()
            return
          }
          navigate({
            search: (s) => ({
              ...s,
              from: r.fromInvoice,
              to: r.toInvoice,
              end: r.endMode === 'invoice' ? undefined : r.endMode,
            }),
          })
        }}
      />

      {!range ? (
        <Panel>
          <EmptyState message={t('pharmacy.start')} />
        </Panel>
      ) : query.error ? (
        <Panel>
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        </Panel>
      ) : (
        <>
          {data && (
            <p className="text-sm text-grey-600">
              {tx('pharmacy.actualRange', { from: point(data.range.from), to: point(data.range.to) })}
            </p>
          )}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-4">
            <StatCard icon={ReceiptText} label={t('pharmacy.invoicesCount')} value={n(data?.totals.invoices ?? 0)} caption={t('pharmacy.invoicesCaption')} loading={loading} />
            <StatCard icon={Pill} label={t('pharmacy.itemsCount')} value={n(data?.totals.items ?? 0)} caption={t('pharmacy.itemsCaption')} loading={loading} />
            <StatCard icon={Package} label={t('pharmacy.quantityTotal')} value={n(data?.totals.quantity ?? 0)} caption={t('pharmacy.quantityCaption')} loading={loading} />
            <StatCard
              inverse
              icon={Wallet}
              label={t('pharmacy.netTotal')}
              value={
                <>
                  {formatMoney(data?.totals.net ?? 0, locale)}{' '}
                  <span className="font-sans text-base font-semibold text-navy-300">{t('common.currency')}</span>
                </>
              }
              caption={t('pharmacy.netCaption')}
              loading={loading}
            />
          </div>

          <div role="tablist" className="flex gap-6 border-b border-border" data-print="hide">
            {tabs.map(({ value, label, icon: Icon, count }) => {
              const on = value === view
              return (
                <button
                  key={value}
                  role="tab"
                  type="button"
                  aria-selected={on}
                  onClick={() => navigate({ search: (s) => ({ ...s, view: value === 'invoices' ? value : undefined }) })}
                  className={cn(
                    '-mb-px inline-flex items-center gap-2 border-b-2 pb-2.5 text-sm transition-colors',
                    on ? 'border-red-500 font-semibold text-strong' : 'border-transparent text-grey-500 hover:text-strong',
                  )}
                >
                  <Icon className="size-4" />
                  {label}
                  {count != null && <span className="label-caps tracking-normal text-grey-500 tabular">{n(count)}</span>}
                </button>
              )
            })}
          </div>

          {/* Keyed by range: a new range starts from the first page with an empty search. */}
          {view === 'items' ? (
            <ItemsPanel key={rangeName(range)} items={data?.items ?? []} loading={loading} />
          ) : (
            <InvoicesPanel key={rangeName(range)} range={range} />
          )}
        </>
      )}
    </>
  )
}
