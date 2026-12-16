import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  fromPaid,
  fromUnpaid,
  statisticsService,
  toClinicCounts,
  toDoctorStats,
  type DateRange,
  type ServiceFilters,
} from '@/services/statistics'

const common = { retry: 1, refetchOnWindowFocus: false, placeholderData: keepPreviousData } as const

export const useMohStatistics = (range: DateRange) =>
  useQuery({
    queryKey: ['statistics', 'moh', range],
    queryFn: () => statisticsService.moh(range),
    select: toClinicCounts,
    ...common,
  })

export const useDoctorStatistics = (range: DateRange, dental: boolean) =>
  useQuery({
    queryKey: ['statistics', dental ? 'dental-doctors' : 'doctors', range],
    queryFn: () => statisticsService.doctors(range, dental),
    select: toDoctorStats,
    ...common,
  })

export const useUnpaidServices = (filters: ServiceFilters) =>
  useQuery({
    queryKey: ['statistics', 'unpaid-services', filters],
    queryFn: () => statisticsService.unpaidServices(filters),
    select: fromUnpaid,
    ...common,
  })

export const usePaidServices = (filters: ServiceFilters) =>
  useQuery({
    queryKey: ['statistics', 'paid-services', filters],
    queryFn: () => statisticsService.paidServices(filters),
    select: fromPaid,
    ...common,
  })
