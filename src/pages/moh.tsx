import { useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { format } from 'date-fns'
import { arSA, enUS } from 'date-fns/locale'
import { Download, Globe, IdCard, Printer, UserRound, Users } from 'lucide-react'
import { defaultRange, parseDay } from '@/lib/dates'
import { barWidth, formatInt, formatPct } from '@/lib/format'
import { downloadCsv } from '@/lib/export'
import { useI18n } from '@/i18n/i18n'
import { useMohStatistics } from '@/hooks/use-statistics'
import type { ClinicCounts } from '@/services/statistics'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DateRangeFilter } from '@/components/report/date-range-filter'
import {
  EmptyState,
  ErrorState,
  PageHeader,
  Panel,
  PanelTitle,
  SearchInput,
  ShareBar,
  StatCard,
  TableSkeleton,
} from '@/components/report/report-ui'

const TOP_CLINICS = 8

export function MohPage() {
  const { t, lang, locale } = useI18n()
  const search = useSearch({ from: '/app/moh' })
  const navigate = useNavigate({ from: '/moh' })
  const [fallback] = useState(defaultRange)
  const range = { fromDate: search.from ?? fallback.fromDate, toDate: search.to ?? fallback.toDate }

  const query = useMohStatistics(range)
  const [filter, setFilter] = useState('')

  const clinics = useMemo(() => [...(query.data ?? [])].sort((a, b) => b.total - a.total), [query.data])
  const name = (c: ClinicCounts) => t(`clinics.${c.key}`)

  const totals = useMemo(
    () =>
      clinics.reduce(
        (acc, c) => ({
          saudiMale: acc.saudiMale + c.saudiMale,
          saudiFemale: acc.saudiFemale + c.saudiFemale,
          nonSaudiMale: acc.nonSaudiMale + c.nonSaudiMale,
          nonSaudiFemale: acc.nonSaudiFemale + c.nonSaudiFemale,
        }),
        { saudiMale: 0, saudiFemale: 0, nonSaudiMale: 0, nonSaudiFemale: 0 },
      ),
    [clinics],
  )
  const saudi = totals.saudiMale + totals.saudiFemale
  const nonSaudi = totals.nonSaudiMale + totals.nonSaudiFemale
  const male = totals.saudiMale + totals.nonSaudiMale
  const female = totals.saudiFemale + totals.nonSaudiFemale
  const total = saudi + nonSaudi
  const maxClinic = clinics[0]?.total ?? 0

  const visible = filter.trim() ? clinics.filter((c) => name(c).toLowerCase().includes(filter.trim().toLowerCase())) : clinics

  const n = (v: number) => formatInt(v, locale)
  const pct = (v: number, of = total) => formatPct(v, of, locale)
  const dateFmt = (d: string) => {
    const date = parseDay(d)
    return date ? format(date, 'd MMMM yyyy', { locale: lang === 'ar' ? arSA : enUS }) : d
  }

  const exportCsv = () =>
    downloadCsv(
      `moh-statistics_${range.fromDate}_${range.toDate}`,
      [
        t('moh.clinic'),
        `${t('moh.saudi')} ${t('moh.males')}`,
        `${t('moh.saudi')} ${t('moh.females')}`,
        `${t('moh.nonSaudi')} ${t('moh.males')}`,
        `${t('moh.nonSaudi')} ${t('moh.females')}`,
        t('common.total'),
      ],
      [
        ...clinics.map((c) => [name(c), c.saudiMale, c.saudiFemale, c.nonSaudiMale, c.nonSaudiFemale, c.total]),
        [t('common.total'), totals.saudiMale, totals.saudiFemale, totals.nonSaudiMale, totals.nonSaudiFemale, total],
      ],
    )

  const loading = query.isPending
  const hasData = !loading && !query.error && total > 0

  return (
    <>
      <PageHeader
        title={t('moh.title')}
        description={t('moh.description')}
        actions={
          <>
            <Button variant="outline" onClick={() => window.print()} disabled={!hasData}>
              <Printer />
              {t('common.print')}
            </Button>
            <Button variant="secondary" onClick={exportCsv} disabled={!hasData}>
              <Download />
              {t('common.exportExcel')}
            </Button>
          </>
        }
      />

      <DateRangeFilter
        value={range}
        presets
        loading={query.isFetching}
        submitLabel={t('common.fetch')}
        onApply={(r) => navigate({ search: { from: r.fromDate, to: r.toDate } })}
      />

      {query.error ? (
        <Panel>
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        </Panel>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-4">
            <StatCard
              inverse
              icon={Users}
              label={t('moh.totalPatients')}
              value={n(total)}
              caption={t('moh.periodCaption', { from: dateFmt(range.fromDate), to: dateFmt(range.toDate) })}
              loading={loading}
            />
            <StatCard icon={IdCard} label={t('moh.saudiPatients')} value={n(saudi)} caption={t('common.ofTotal', { pct: pct(saudi) })} loading={loading} />
            <StatCard icon={Globe} label={t('moh.nonSaudiPatients')} value={n(nonSaudi)} caption={t('common.ofTotal', { pct: pct(nonSaudi) })} loading={loading} />
            <StatCard icon={UserRound} label={t('moh.male')} value={n(male)} caption={t('common.ofTotal', { pct: pct(male) })} loading={loading} />
            <StatCard icon={UserRound} label={t('moh.female')} value={n(female)} caption={t('common.ofTotal', { pct: pct(female) })} loading={loading} />
          </div>

          {!loading && total === 0 ? (
            <Panel>
              <EmptyState message={t('common.noData')} />
            </Panel>
          ) : (
            <>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] gap-6">
                <Panel
                  header={
                    <>
                      <PanelTitle>{t('moh.topClinics')}</PanelTitle>
                      <div className="flex flex-wrap gap-4 text-[13px] text-grey-600">
                        <span className="inline-flex items-center gap-2">
                          <span aria-hidden="true" className="size-2.5 rounded-[2px] bg-navy-900" />
                          {t('moh.saudi')}
                        </span>
                        <span className="inline-flex items-center gap-2">
                          <span aria-hidden="true" className="size-2.5 rounded-[2px] bg-sky-500" />
                          {t('moh.nonSaudi')}
                        </span>
                      </div>
                    </>
                  }
                >
                  {loading ? (
                    <TableSkeleton rows={TOP_CLINICS} />
                  ) : (
                    <ul className="flex flex-col gap-3 p-5">
                      {clinics.slice(0, TOP_CLINICS).map((c) => (
                        <li key={c.key} className="grid grid-cols-[148px_minmax(0,1fr)_56px] items-center gap-3">
                          <span className="truncate text-sm text-strong" title={name(c)}>
                            {name(c)}
                          </span>
                          <div className="flex h-3.5 overflow-hidden rounded-[3px] bg-grey-100">
                            <div title={`${t('moh.saudi')} ${n(c.saudi)}`} className="bg-navy-900" style={{ width: barWidth(c.saudi, maxClinic) }} />
                            <div title={`${t('moh.nonSaudi')} ${n(c.nonSaudi)}`} className="bg-sky-500" style={{ width: barWidth(c.nonSaudi, maxClinic) }} />
                          </div>
                          <span className="text-end text-sm font-semibold text-strong tabular">{n(c.total)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>

                <Panel header={<PanelTitle>{t('moh.distribution')}</PanelTitle>}>
                  {loading ? (
                    <TableSkeleton rows={4} />
                  ) : (
                    <div className="flex flex-col gap-5 p-5">
                      <SplitBar
                        label={t('moh.nationality')}
                        a={{ label: t('moh.saudi'), value: saudi, className: 'bg-navy-900 text-white' }}
                        b={{ label: t('moh.nonSaudi'), value: nonSaudi, className: 'bg-sky-100 text-navy-900' }}
                      />
                      <SplitBar
                        label={t('moh.gender')}
                        a={{ label: t('moh.males'), value: male, className: 'bg-navy-600 text-white' }}
                        b={{ label: t('moh.females'), value: female, className: 'bg-peach-100 text-navy-900' }}
                      />
                      <div className="overflow-hidden rounded-md border border-border">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="w-[34%]" />
                              <TableHead className="text-end">{t('moh.males')}</TableHead>
                              <TableHead className="text-end">{t('moh.females')}</TableHead>
                              <TableHead className="text-end">{t('common.total')}</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            <TableRow>
                              <TableHead scope="row" className="bg-transparent text-sm text-strong">{t('moh.saudi')}</TableHead>
                              <TableCell className="text-end tabular">{n(totals.saudiMale)}</TableCell>
                              <TableCell className="text-end tabular">{n(totals.saudiFemale)}</TableCell>
                              <TableCell className="text-end font-bold text-strong tabular">{n(saudi)}</TableCell>
                            </TableRow>
                            <TableRow>
                              <TableHead scope="row" className="bg-transparent text-sm text-strong">{t('moh.nonSaudi')}</TableHead>
                              <TableCell className="text-end tabular">{n(totals.nonSaudiMale)}</TableCell>
                              <TableCell className="text-end tabular">{n(totals.nonSaudiFemale)}</TableCell>
                              <TableCell className="text-end font-bold text-strong tabular">{n(nonSaudi)}</TableCell>
                            </TableRow>
                          </TableBody>
                          <TableFooter>
                            <TableRow>
                              <TableCell>{t('common.total')}</TableCell>
                              <TableCell className="text-end tabular">{n(male)}</TableCell>
                              <TableCell className="text-end tabular">{n(female)}</TableCell>
                              <TableCell className="text-end tabular">{n(total)}</TableCell>
                            </TableRow>
                          </TableFooter>
                        </Table>
                      </div>
                    </div>
                  )}
                </Panel>
              </div>

              <Panel
                header={
                  <>
                    <div className="flex items-center gap-3">
                      <PanelTitle>{t('moh.clinicsTable')}</PanelTitle>
                      {!loading && (
                        <Badge variant="navy" size="sm">
                          {t('moh.clinicsCount', { count: n(clinics.length) })}
                        </Badge>
                      )}
                    </div>
                    <SearchInput
                      className="min-w-[200px] flex-[0_1_300px]"
                      placeholder={t('moh.searchClinic')}
                      aria-label={t('moh.searchClinic')}
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                      data-print="hide"
                    />
                  </>
                }
              >
                {loading ? (
                  <TableSkeleton />
                ) : visible.length === 0 ? (
                  <EmptyState message={t('common.noResults')} />
                ) : (
                  <Table className="min-w-[860px]">
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[24%]">{t('moh.clinic')}</TableHead>
                        {[
                          [t('moh.saudi'), t('moh.males')],
                          [t('moh.saudi'), t('moh.females')],
                          [t('moh.nonSaudi'), t('moh.males')],
                          [t('moh.nonSaudi'), t('moh.females')],
                        ].map(([group, sex]) => (
                          <TableHead key={group + sex} className="w-[11%] text-end">
                            <span className="block font-normal">{group}</span>
                            {sex}
                          </TableHead>
                        ))}
                        <TableHead className="w-[10%] text-end">{t('common.total')}</TableHead>
                        <TableHead className="w-[22%] min-w-40">{t('moh.share')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visible.map((c) => (
                        <TableRow key={c.key}>
                          <TableHead scope="row" className="bg-transparent text-sm text-strong">
                            {name(c)}
                          </TableHead>
                          <TableCell className="text-end tabular">{n(c.saudiMale)}</TableCell>
                          <TableCell className="text-end tabular">{n(c.saudiFemale)}</TableCell>
                          <TableCell className="text-end tabular">{n(c.nonSaudiMale)}</TableCell>
                          <TableCell className="text-end tabular">{n(c.nonSaudiFemale)}</TableCell>
                          <TableCell className="text-end font-bold text-strong tabular">{n(c.total)}</TableCell>
                          <TableCell>
                            <ShareBar value={c.total} max={maxClinic} label={pct(c.total)} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                    <TableFooter>
                      <TableRow>
                        <TableCell>{t('moh.totalClinics', { count: n(clinics.length) })}</TableCell>
                        <TableCell className="text-end tabular">{n(totals.saudiMale)}</TableCell>
                        <TableCell className="text-end tabular">{n(totals.saudiFemale)}</TableCell>
                        <TableCell className="text-end tabular">{n(totals.nonSaudiMale)}</TableCell>
                        <TableCell className="text-end tabular">{n(totals.nonSaudiFemale)}</TableCell>
                        <TableCell className="text-end tabular">{n(total)}</TableCell>
                        <TableCell>{pct(total)}</TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                )}
              </Panel>
            </>
          )}
        </>
      )}
    </>
  )
}

function SplitBar({
  label,
  a,
  b,
}: {
  label: string
  a: { label: string; value: number; className: string }
  b: { label: string; value: number; className: string }
}) {
  const { locale } = useI18n()
  const total = a.value + b.value
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-semibold text-strong">{label}</span>
      <div className="flex h-7 overflow-hidden rounded-md bg-grey-100">
        {[a, b].map((part) =>
          part.value > 0 ? (
            <div
              key={part.label}
              className={`flex items-center ps-3 text-xs font-semibold tabular ${part.className}`}
              style={{ width: barWidth(part.value, total) }}
            >
              {formatPct(part.value, total, locale)}
            </div>
          ) : null,
        )}
      </div>
      <div className="flex justify-between text-[13px] text-grey-600">
        <span>
          {a.label} · {formatInt(a.value, locale)}
        </span>
        <span>
          {b.label} · {formatInt(b.value, locale)}
        </span>
      </div>
    </div>
  )
}
