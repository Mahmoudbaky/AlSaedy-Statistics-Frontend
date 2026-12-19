import { useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { today } from '@/lib/dates'
import { useDepartmentServices } from '@/hooks/use-statistics'
import type { ServiceFilters } from '@/services/statistics'
import { ServiceVisitsReport } from '@/components/report/service-visits-report'

export function RadiologyPage() {
  const search = useSearch({ from: '/app/radiology' })
  const navigate = useNavigate({ from: '/radiology' })
  const [fallback] = useState(today)
  const filters: ServiceFilters = {
    fromDate: search.from ?? fallback,
    toDate: search.to ?? fallback,
    patientClass: search.type ?? 'all',
  }

  return (
    <ServiceVisitsReport
      kind="radiology"
      filters={filters}
      query={useDepartmentServices(filters, 'radiology')}
      onFiltersChange={(f) =>
        navigate({
          search: { from: f.fromDate, to: f.toDate, type: f.patientClass === 'all' ? undefined : f.patientClass },
        })
      }
    />
  )
}
