import { useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { Award, Calculator, ClipboardList, Download, Smile, Stethoscope } from 'lucide-react'
import { cn } from '@/lib/utils'
import { defaultRange } from '@/lib/dates'
import { barWidth, formatInt, formatPct } from '@/lib/format'
import { downloadCsv } from '@/lib/export'
import { useI18n } from '@/i18n/i18n'
import { useDoctorStatistics } from '@/hooks/use-statistics'
import type { DoctorStats } from '@/services/statistics'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DateRangeFilter } from '@/components/report/date-range-filter'
import {
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  Panel,
  PanelTitle,
  SearchInput,
  ShareBar,
  StatCard,
  TableSkeleton,
} from '@/components/report/report-ui'

const PAGE_SIZES = [5, 10, 20]

export function DoctorsPage() {
  const { t, lang, locale } = useI18n()
  const search = useSearch({ from: '/app/doctors' })
  const navigate = useNavigate({ from: '/doctors' })
  const [fallback] = useState(defaultRange)
  const range = { fromDate: search.from ?? fallback.fromDate, toDate: search.to ?? fallback.toDate }
  const tab = search.tab ?? 'doctors'

  // Both tabs load together so each tab can show its doctor count.
  const doctorsQuery = useDoctorStatistics(range, false)
  const dentalQuery = useDoctorStatistics(range, true)
  const query = tab === 'dental' ? dentalQuery : doctorsQuery

  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const doctors = useMemo(() => query.data ?? [], [query.data])
  const totalServices = doctors.reduce((sum, d) => sum + d.total, 0)
  const maxDoctor = doctors[0]?.total ?? 0

  const categories = useMemo(() => {
    const map = new Map<string, number>()
    for (const d of doctors) for (const c of d.categories) map.set(c.category, (map.get(c.category) ?? 0) + c.count)
    return [...map.entries()].map(([category, count]) => ({ category, count })).sort((a, b) => b.count - a.count)
  }, [doctors])
  const top = categories[0]

  const cat = (c: string) => t(`categories.${c}`)
  const doctorName = (d: DoctorStats) => (lang === 'ar' ? d.nameAr || d.nameEn : d.nameEn || d.nameAr)
  const otherName = (d: DoctorStats) => (lang === 'ar' ? d.nameEn : d.nameAr)
  const n = (v: number) => formatInt(v, locale)

  const term = filter.trim().toLowerCase()
  const visible = term
    ? doctors.filter((d) => d.nameAr.toLowerCase().includes(term) || d.nameEn.toLowerCase().includes(term))
    : doctors
  const pages = Math.max(1, Math.ceil(visible.length / pageSize))
  const currentPage = Math.min(page, pages)
  const rows = visible.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const setTab = (next: 'doctors' | 'dental') => {
    setPage(1)
    setFilter('')
    navigate({ search: (s) => ({ ...s, tab: next === 'dental' ? 'dental' : undefined }) })
  }

  const exportCsv = () => {
    const cats = categories.map((c) => c.category)
    downloadCsv(
      `${tab === 'dental' ? 'dental-doctors' : 'doctors'}_${range.fromDate}_${range.toDate}`,
      [t('doctors.doctor'), 'Doctor', ...cats.map(cat), t('common.total')],
      doctors.map((d) => [
        d.nameAr,
        d.nameEn,
        ...cats.map((c) => d.categories.find((x) => x.category === c)?.count ?? 0),
        d.total,
      ]),
    )
  }

  const loading = query.isPending
  const tabs = [
    { value: 'doctors' as const, label: t('doctors.doctorsTab'), icon: Stethoscope, count: doctorsQuery.data?.length },
    { value: 'dental' as const, label: t('doctors.dentalTab'), icon: Smile, count: dentalQuery.data?.length },
  ]

  return (
    <>
      <PageHeader
        title={t('doctors.title')}
        description={t('doctors.description')}
        actions={
          <Button variant="secondary" onClick={exportCsv} disabled={loading || doctors.length === 0}>
            <Download />
            {t('common.exportExcel')}
          </Button>
        }
      />

      <DateRangeFilter
        value={range}
        loading={doctorsQuery.isFetching || dentalQuery.isFetching}
        submitLabel={t('common.fetch')}
        onApply={(r) => {
          setPage(1)
          navigate({ search: (s) => ({ ...s, from: r.fromDate, to: r.toDate }) })
        }}
      />

      <div role="tablist" className="flex gap-6 border-b border-border" data-print="hide">
        {tabs.map(({ value, label, icon: Icon, count }) => {
          const on = value === tab
          return (
            <button
              key={value}
              role="tab"
              type="button"
              aria-selected={on}
              onClick={() => setTab(value)}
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

      {query.error ? (
        <Panel>
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        </Panel>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-4">
            <StatCard icon={Stethoscope} label={t('doctors.doctorsCount')} value={n(doctors.length)} caption={t('doctors.doctorsCaption')} loading={loading} />
            <StatCard icon={ClipboardList} label={t('doctors.totalServices')} value={n(totalServices)} caption={t('doctors.allCategories')} loading={loading} />
            <StatCard
              icon={Calculator}
              label={t('doctors.avgPerDoctor')}
              value={n(doctors.length ? Math.round(totalServices / doctors.length) : 0)}
              caption={t('doctors.avgCaption')}
              loading={loading}
            />
            <StatCard
              icon={Award}
              label={t('doctors.topCategory')}
              value={top ? cat(top.category) : '—'}
              valueClassName="font-display"
              caption={top ? t('doctors.topCategoryCaption', { count: n(top.count), pct: formatPct(top.count, totalServices, locale) }) : undefined}
              loading={loading}
            />
          </div>

          {!loading && doctors.length === 0 ? (
            <Panel>
              <EmptyState message={t('common.noData')} />
            </Panel>
          ) : (
            <div className="flex flex-wrap gap-6">
              <Panel
                className="flex-[999_1_640px]"
                header={
                  <>
                    <PanelTitle>{t('doctors.byDoctor')}</PanelTitle>
                    <SearchInput
                      className="min-w-[200px] flex-[0_1_300px]"
                      placeholder={t('doctors.searchDoctor')}
                      aria-label={t('doctors.searchDoctor')}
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
                  <TableSkeleton />
                ) : visible.length === 0 ? (
                  <EmptyState message={t('common.noResults')} />
                ) : (
                  <>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[27%]">{t('doctors.doctor')}</TableHead>
                          <TableHead className="w-[43%]">{t('doctors.categories')}</TableHead>
                          <TableHead className="w-[10%] text-end">{t('common.total')}</TableHead>
                          <TableHead className="w-[20%] min-w-36">{t('doctors.share')}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rows.map((d, i) => (
                          <TableRow key={`${d.nameAr}-${d.nameEn}-${i}`}>
                            <TableHead scope="row" className="bg-transparent">
                              <div className="flex flex-col gap-0.5">
                                <span className="text-sm font-semibold text-strong">{doctorName(d) || '—'}</span>
                                {otherName(d) && (
                                  <span dir="auto" className="text-[13px] font-normal text-grey-600">
                                    {otherName(d)}
                                  </span>
                                )}
                              </div>
                            </TableHead>
                            <TableCell>
                              <div className="flex flex-wrap gap-1.5">
                                {d.categories.map((c) => (
                                  <Badge key={c.category} size="sm">
                                    {cat(c.category)}
                                    <span className="text-navy-900 tabular">{n(c.count)}</span>
                                  </Badge>
                                ))}
                              </div>
                            </TableCell>
                            <TableCell className="text-end text-[15px] font-bold text-strong tabular">{n(d.total)}</TableCell>
                            <TableCell>
                              <ShareBar value={d.total} max={maxDoctor} label={formatPct(d.total, totalServices, locale)} />
                            </TableCell>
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

              <Panel
                className="flex-[1_1_300px] self-start"
                header={
                  <div className="flex flex-col gap-1">
                    <PanelTitle>{t('doctors.distribution')}</PanelTitle>
                    <p className="text-[13px] text-grey-600">{t('doctors.distributionCaption')}</p>
                  </div>
                }
              >
                {loading ? (
                  <TableSkeleton rows={5} />
                ) : (
                  <>
                    <ul className="flex flex-col gap-4 p-5">
                      {categories.map((c) => (
                        <li key={c.category} className="flex flex-col gap-1.5">
                          <div className="flex justify-between text-sm">
                            <span className="text-strong">{cat(c.category)}</span>
                            <span className="font-semibold text-strong tabular">{n(c.count)}</span>
                          </div>
                          <div className="h-2 rounded bg-grey-100">
                            <div className="h-2 rounded bg-navy-900" style={{ width: barWidth(c.count, top?.count ?? 0) }} />
                          </div>
                        </li>
                      ))}
                    </ul>
                    <div className="flex justify-between border-t border-border bg-grey-50 px-5 py-4 text-sm">
                      <span className="text-grey-600">{t('common.total')}</span>
                      <span className="font-bold text-strong tabular">{n(totalServices)}</span>
                    </div>
                  </>
                )}
              </Panel>
            </div>
          )}
        </>
      )}
    </>
  )
}
