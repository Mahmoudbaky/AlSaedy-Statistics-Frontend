import { useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { ClipboardX, Download, Phone, PhoneCall, Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'
import { today } from '@/lib/dates'
import { formatInt, formatMoney, formatPhone, visitDay } from '@/lib/format'
import { downloadCsv } from '@/lib/export'
import { useI18n } from '@/i18n/i18n'
import { useUnpaidServices } from '@/hooks/use-statistics'
import type { PatientClass, UnpaidVisit } from '@/services/statistics'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DateRangeFilter } from '@/components/report/date-range-filter'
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
const MAX_DAYS = 31
/** Claims.M_Class 3 = credit companies; 1 cash and 2 discount bodies are both paid in cash. */
const isCredit = (v: UnpaidVisit) => v.patientClass === 3

function PatientClassSwitch({ value, onChange }: { value: PatientClass; onChange: (v: PatientClass) => void }) {
  const { t } = useI18n()
  const items: { value: PatientClass; label: string }[] = [
    { value: 'all', label: t('unpaid.classAll') },
    { value: 'cash', label: t('unpaid.classCash') },
    { value: 'credit', label: t('unpaid.classCredit') },
  ]
  return (
    <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1.5">
      <span id="classLabel" className="text-sm font-semibold text-strong">
        {t('unpaid.patientClass')}
      </span>
      <div role="radiogroup" aria-labelledby="classLabel" className="flex h-10 gap-1 rounded-md bg-grey-100 p-1">
        {items.map((item) => {
          const on = item.value === value
          return (
            <button
              key={item.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(item.value)}
              className={cn(
                'flex-1 rounded-sm px-3.5 text-sm whitespace-nowrap transition-colors',
                on ? 'bg-card font-semibold text-strong shadow-sm' : 'text-grey-500 hover:text-strong',
              )}
            >
              {item.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function UnpaidServicesPage() {
  const { t, tx, lang, locale } = useI18n()
  const search = useSearch({ from: '/app/unpaid-services' })
  const navigate = useNavigate({ from: '/unpaid-services' })
  const [fallback] = useState(today)
  const filters = {
    fromDate: search.from ?? fallback,
    toDate: search.to ?? fallback,
    patientClass: search.type ?? ('all' as PatientClass),
  }
  const [classDraft, setClassDraft] = useState<PatientClass>(filters.patientClass)

  const query = useUnpaidServices(filters)
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const visits = useMemo(() => query.data ?? [], [query.data])
  const term = filter.trim().toLowerCase()
  const visible = term
    ? visits.filter(
        (v) =>
          (v.patientName ?? '').toLowerCase().includes(term) ||
          String(v.fileNo).includes(term) ||
          String(v.visitNo).includes(term) ||
          (v.phone ?? '').includes(term),
      )
    : visits

  const pages = Math.max(1, Math.ceil(visible.length / pageSize))
  const currentPage = Math.min(page, pages)
  const rows = visible.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const sum = (list: UnpaidVisit[], pick: (v: UnpaidVisit) => number) => list.reduce((s, v) => s + pick(v), 0)
  const servicesCount = sum(visible, (v) => v.unpaidServices.length)
  const unpaidTotal = sum(visible, (v) => v.unpaidAmount)
  const cashTotal = sum(visible.filter((v) => !isCredit(v)), (v) => v.unpaidAmount)
  const creditTotal = unpaidTotal - cashTotal

  const n = (v: number) => formatInt(v, locale)
  const money = (v: number) => formatMoney(v, locale)
  const doctor = (v: UnpaidVisit) => (lang === 'ar' ? v.doctorAname || v.doctorEname : v.doctorEname || v.doctorAname) || '—'
  const group = (s: UnpaidVisit['unpaidServices'][number]) => (lang === 'ar' ? s.groupAr : s.groupEn) ?? s.groupAr

  const exportCsv = () =>
    downloadCsv(
      `unpaid-services_${filters.fromDate}_${filters.toDate}_${filters.patientClass}`,
      [
        t('unpaid.visit'),
        t('unpaid.visitDate'),
        t('unpaid.fileNo'),
        t('unpaid.patient'),
        t('unpaid.phone'),
        t('unpaid.doctor'),
        t('unpaid.serviceCode'),
        t('unpaid.serviceName'),
        t('unpaid.serviceGroup'),
        t('unpaid.serviceCost'),
        t('unpaid.refunded'),
        t('unpaid.required'),
        t('unpaid.paid'),
        t('unpaid.difference'),
      ],
      visible.flatMap((v) =>
        v.unpaidServices.map((s) => [
          v.visitNo,
          visitDay(v.visitDate),
          v.fileNo,
          v.patientName,
          v.phone?.trim(),
          doctor(v),
          s.code,
          s.name,
          group(s),
          s.cost.toFixed(2),
          s.refunded ? t('unpaid.refunded') : '',
          v.requiredAmount.toFixed(2),
          v.paidAmount.toFixed(2),
          v.difference.toFixed(2),
        ]),
      ),
    )

  const loading = query.isPending
  const pageRequired = sum(rows, (v) => v.requiredAmount)
  const pagePaid = sum(rows, (v) => v.paidAmount)

  return (
    <>
      <PageHeader
        title={t('unpaid.title')}
        description={t('unpaid.description')}
        actions={
          <Button variant="secondary" onClick={exportCsv} disabled={loading || visible.length === 0}>
            <Download />
            {t('common.exportExcel')}
          </Button>
        }
      />

      <DateRangeFilter
        value={{ fromDate: filters.fromDate, toDate: filters.toDate }}
        maxDays={MAX_DAYS}
        loading={query.isFetching}
        submitLabel={t('common.fetchData')}
        hint={t('unpaid.hint')}
        extra={<PatientClassSwitch value={classDraft} onChange={setClassDraft} />}
        onApply={(r) => {
          setPage(1)
          if (
            r.fromDate === filters.fromDate &&
            r.toDate === filters.toDate &&
            classDraft === filters.patientClass
          ) {
            query.refetch()
            return
          }
          navigate({
            search: { from: r.fromDate, to: r.toDate, type: classDraft === 'all' ? undefined : classDraft },
          })
        }}
      />

      {query.error ? (
        <Panel>
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        </Panel>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
            <StatCard icon={PhoneCall} label={t('unpaid.visitsCount')} value={n(visible.length)} caption={t('unpaid.visitsCaption')} loading={loading} />
            <StatCard icon={ClipboardX} label={t('unpaid.servicesCount')} value={n(servicesCount)} caption={t('unpaid.servicesCaption')} loading={loading} />
            <StatCard
              inverse
              icon={Wallet}
              label={t('unpaid.unpaidTotal')}
              value={
                <>
                  {money(unpaidTotal)} <span className="font-sans text-base font-semibold text-navy-300">{t('common.currency')}</span>
                </>
              }
              caption={t('unpaid.unpaidSplit', { cash: money(cashTotal), credit: money(creditTotal) })}
              loading={loading}
            />
          </div>

          <Panel
            header={
              <>
                <div className="flex items-center gap-3">
                  <PanelTitle>{t('unpaid.visits')}</PanelTitle>
                  <Badge variant="warning" size="sm">
                    <span className="size-1.5 rounded-full bg-current" />
                    {t('unpaid.needsFollowUp')}
                  </Badge>
                </div>
                <SearchInput
                  className="min-w-[220px] flex-[0_1_380px]"
                  placeholder={t('unpaid.search')}
                  aria-label={t('unpaid.searchLabel')}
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
            ) : visits.length === 0 ? (
              <EmptyState message={t('common.noData')} />
            ) : visible.length === 0 ? (
              <EmptyState message={t('common.noResults')} />
            ) : (
              <>
                <Table className="min-w-[1080px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[4%]">#</TableHead>
                      <TableHead className="w-[10%]">{t('unpaid.visit')}</TableHead>
                      <TableHead className="w-[15%]">{t('unpaid.patient')}</TableHead>
                      <TableHead className="w-[13%]">{t('unpaid.doctor')}</TableHead>
                      <TableHead className="w-[12%]">{t('unpaid.phone')}</TableHead>
                      <TableHead className="w-[25%]">{t('unpaid.unpaidServices')}</TableHead>
                      <TableHead className="w-[7%] text-end">{t('unpaid.required')}</TableHead>
                      <TableHead className="w-[7%] text-end">{t('unpaid.paid')}</TableHead>
                      <TableHead className="w-[7%] text-end">{t('unpaid.difference')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="[&_td]:align-top [&_th]:align-top">
                    {rows.map((v, i) => (
                      <TableRow key={v.visitNo}>
                        <TableCell className="text-grey-600 tabular">{n((currentPage - 1) * pageSize + i + 1)}</TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-0.5">
                            <span className="font-semibold text-strong tabular">{v.visitNo}</span>
                            <span className="text-[13px] text-grey-600 tabular">{visitDay(v.visitDate)}</span>
                          </div>
                        </TableCell>
                        <TableHead scope="row" className="bg-transparent">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-sm font-semibold text-strong">{v.patientName || '—'}</span>
                            <span className="text-[13px] font-normal text-grey-600">
                              {tx('unpaid.file', { no: <span className="tabular">{v.fileNo}</span> })}
                            </span>
                          </div>
                        </TableHead>
                        <TableCell>{doctor(v)}</TableCell>
                        <TableCell>
                          {v.phone?.trim() ? (
                            <a
                              href={`tel:${v.phone.trim()}`}
                              dir="ltr"
                              className="inline-flex items-center gap-1.5 font-semibold whitespace-nowrap text-sky-700 no-underline tabular hover:text-navy-900"
                            >
                              <Phone className="size-4" />
                              {formatPhone(v.phone)}
                            </a>
                          ) : (
                            <span className="text-grey-400">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <ul className="flex flex-col gap-1">
                            {v.unpaidServices.map((s, si) => (
                              <li key={`${s.code}-${si}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
                                <span>
                                  <span className="text-grey-600 tabular">{s.code}</span> ·{' '}
                                  <span dir="auto" className="text-strong">
                                    {s.name}
                                  </span>{' '}
                                  {group(s) && <span className="text-grey-600">({group(s)})</span>}
                                  {s.refunded && (
                                    <Badge variant="critical" size="sm" className="ms-1.5 align-middle" title={t('unpaid.refundedHint')}>
                                      {t('unpaid.refunded')}
                                    </Badge>
                                  )}
                                </span>
                                <span className="text-strong tabular">{money(s.cost)}</span>
                              </li>
                            ))}
                          </ul>
                        </TableCell>
                        <TableCell className="text-end tabular">{money(v.requiredAmount)}</TableCell>
                        <TableCell className="text-end tabular">{money(v.paidAmount)}</TableCell>
                        <TableCell className={cn('text-end font-bold tabular', v.difference > 0 ? 'text-red-600' : 'text-strong')}>
                          {money(v.difference)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow>
                      <TableCell />
                      <TableCell colSpan={4}>{t('unpaid.pageTotal')}</TableCell>
                      <TableCell>{t('unpaid.servicesN', { count: n(sum(rows, (v) => v.unpaidServices.length)) })}</TableCell>
                      <TableCell className="text-end tabular">{money(pageRequired)}</TableCell>
                      <TableCell className="text-end tabular">{money(pagePaid)}</TableCell>
                      <TableCell className="text-end text-red-600 tabular">{money(pageRequired - pagePaid)}</TableCell>
                    </TableRow>
                  </TableFooter>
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
        </>
      )}
    </>
  )
}
