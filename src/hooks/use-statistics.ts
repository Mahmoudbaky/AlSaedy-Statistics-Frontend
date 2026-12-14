import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  statisticsService,
  toClinicCounts,
  toDoctorStats,
  type DateRange,
  type PatientClass,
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

export const useUnpaidServices = (range: DateRange & { patientClass: PatientClass }) =>
  useQuery({
    queryKey: ['statistics', 'unpaid-services', range],
    queryFn: () => statisticsService.unpaidServices(range),
    ...common,
  })
