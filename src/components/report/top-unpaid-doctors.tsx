import { useMemo } from 'react'
import { formatInt, formatMoney, formatPct } from '@/lib/format'
import { useI18n } from '@/i18n/i18n'
import { doctorKey, type ServiceVisit } from '@/services/statistics'
import { Panel, PanelTitle, ShareBar } from './report-ui'

const TOP = 3

/** The doctors with the most unpaid services in the period; ties go to the higher unpaid value. */
export function TopUnpaidDoctors({ visits }: { visits: ServiceVisit[] }) {
  const { t, lang, locale } = useI18n()

  const { top, allServices } = useMemo(() => {
    const byDoctor = new Map<string, { nameAr: string; nameEn: string; services: number; visits: number; amount: number }>()
    let allServices = 0
    for (const v of visits) {
      allServices += v.services.length
      const nameAr = v.doctorAname?.trim() ?? ''
      const nameEn = v.doctorEname?.trim() ?? ''
      const key = doctorKey(v)
      if (!key) continue
      const d = byDoctor.get(key) ?? { nameAr, nameEn, services: 0, visits: 0, amount: 0 }
      d.services += v.services.length
      d.visits += 1
      d.amount += v.total
      byDoctor.set(key, d)
    }
    const top = [...byDoctor.values()].sort((a, b) => b.services - a.services || b.amount - a.amount).slice(0, TOP)
    return { top, allServices }
  }, [visits])

  if (top.length === 0) return null

  return (
    <Panel
      header={
        <div className="flex flex-col gap-1">
          <PanelTitle>{t('unpaid.topDoctors')}</PanelTitle>
          <p className="text-[13px] text-grey-600">{t('unpaid.topDoctorsCaption')}</p>
        </div>
      }
    >
      <ol className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-6 p-5">
        {top.map((d, i) => (
          <li key={d.nameAr || d.nameEn} className="flex gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-white tabular">
              {formatInt(i + 1, locale)}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-strong">{lang === 'ar' ? d.nameAr || d.nameEn : d.nameEn || d.nameAr}</span>
                <span className="font-bold whitespace-nowrap text-red-600 tabular">
                  {t('unpaid.servicesN', { count: formatInt(d.services, locale) })}
                </span>
              </div>
              <div className="text-sm">
                <ShareBar value={d.services} max={allServices} label={formatPct(d.services, allServices, locale)} />
              </div>
              <span className="text-[13px] text-grey-600 tabular">
                {t('unpaid.topDoctorsDetail', { visits: formatInt(d.visits, locale), amount: formatMoney(d.amount, locale) })}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  )
}
