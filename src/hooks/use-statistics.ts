import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query'
import {
  fromDepartment,
  fromPaid,
  fromUnpaid,
  statisticsService,
  toClinicCounts,
  toDoctorStats,
  type DateRange,
  type Department,
  type InvoicePage,
  type InvoiceRange,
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

export const useDepartmentServices = (filters: ServiceFilters, department: Department) =>
  useQuery({
    queryKey: ['statistics', department, filters],
    queryFn: () => statisticsService.departmentServices(filters, department),
    select: fromDepartment,
    ...common,
  })

export const usePharmacyItems = (range: InvoiceRange | null) =>
  useQuery({
    queryKey: ['statistics', 'pharmacy', 'items', range],
    queryFn: range ? () => statisticsService.pharmacyItems(range) : skipToken,
    ...common,
  })

export const usePharmacyInvoices = (range: InvoiceRange, page: InvoicePage) =>
  useQuery({
    queryKey: ['statistics', 'pharmacy', 'invoices', range, page],
    queryFn: () => statisticsService.pharmacyInvoices(range, page),
    ...common,
  })
