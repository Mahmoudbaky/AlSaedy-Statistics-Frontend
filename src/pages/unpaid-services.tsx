import { useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { today } from '@/lib/dates'
import { useUnpaidServices } from '@/hooks/use-statistics'
import type { ServiceFilters } from '@/services/statistics'
import { ServiceVisitsReport } from '@/components/report/service-visits-report'

export function UnpaidServicesPage() {
  const search = useSearch({ from: '/app/unpaid-services' })
  const navigate = useNavigate({ from: '/unpaid-services' })
  const [fallback] = useState(today)
  const filters: ServiceFilters = {
    fromDate: search.from ?? fallback,
    toDate: search.to ?? fallback,
    patientClass: search.type ?? 'all',
  }

  return (
    <ServiceVisitsReport
      kind="unpaid"
      filters={filters}
      query={useUnpaidServices(filters)}
      onFiltersChange={(f) =>
        navigate({
          search: { from: f.fromDate, to: f.toDate, type: f.patientClass === 'all' ? undefined : f.patientClass },
        })
      }
    />
  )
}
