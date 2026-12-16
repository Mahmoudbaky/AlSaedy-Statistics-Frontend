import { useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { today } from '@/lib/dates'
import { usePaidServices } from '@/hooks/use-statistics'
import type { ServiceFilters } from '@/services/statistics'
import { ServiceVisitsReport } from '@/components/report/service-visits-report'

export function PaidServicesPage() {
  const search = useSearch({ from: '/app/paid-services' })
  const navigate = useNavigate({ from: '/paid-services' })
  const [fallback] = useState(today)
  const filters: ServiceFilters = {
    fromDate: search.from ?? fallback,
    toDate: search.to ?? fallback,
    patientClass: search.type ?? 'all',
  }

  return (
    <ServiceVisitsReport
      kind="paid"
      filters={filters}
      query={usePaidServices(filters)}
      onFiltersChange={(f) =>
        navigate({
          search: { from: f.fromDate, to: f.toDate, type: f.patientClass === 'all' ? undefined : f.patientClass },
        })
      }
    />
  )
}
