import { apiClient, unwrap } from '@/lib/api-client'
import { API_ENDPOINTS } from '@/lib/config'

/** `yyyy-MM-dd` dates, sent as UTC midnight ISO strings like the HIS frontend does. */
export interface DateRange {
  fromDate: string
  toDate: string
}

const toApiDate = (day: string) => new Date(day).toISOString()
const rangeParams = ({ fromDate, toDate }: DateRange) => ({
  fromDate: toApiDate(fromDate),
  toDate: toApiDate(toDate),
})

// ---------- MOH (holy capital hospitals) ----------

/** `{ internalCount: { saudiMaleInternalCount, saudiFemaleInternalCount, ... }, ... }` */
export type MohStatisticsResponse = Record<string, Record<string, number>>

export interface ClinicCounts {
  key: string
  saudiMale: number
  saudiFemale: number
  nonSaudiMale: number
  nonSaudiFemale: number
  saudi: number
  nonSaudi: number
  total: number
}

export const toClinicCounts = (data: MohStatisticsResponse): ClinicCounts[] =>
  Object.entries(data).map(([key, counts]) => {
    // "internalCount" → "Internal" → "saudiMaleInternalCount"
    const base = key.replace(/Count$/, '')
    const name = base.charAt(0).toUpperCase() + base.slice(1)
    const get = (prefix: string) => Number(counts?.[`${prefix}${name}Count`] ?? 0)
    const saudiMale = get('saudiMale')
    const saudiFemale = get('saudiFemale')
    const nonSaudiMale = get('nonSaudiMale')
    const nonSaudiFemale = get('nonSaudiFemale')
    return {
      key,
      saudiMale,
      saudiFemale,
      nonSaudiMale,
      nonSaudiFemale,
      saudi: saudiMale + saudiFemale,
      nonSaudi: nonSaudiMale + nonSaudiFemale,
      total: saudiMale + saudiFemale + nonSaudiMale + nonSaudiFemale,
    }
  })

// ---------- Doctors ----------

export interface DoctorStatisticsResponseItem {
  doctor_Aname: string
  doctor_Ename: string
  service_category_counts: { service_category: string; count: number }[]
}

export interface DoctorStats {
  nameAr: string
  nameEn: string
  categories: { category: string; count: number }[]
  total: number
}

/** The API can return the same category more than once per doctor (it groups by service code). */
export const toDoctorStats = (items: DoctorStatisticsResponseItem[]): DoctorStats[] =>
  items
    .map((doctor) => {
      const merged = new Map<string, number>()
      for (const c of doctor.service_category_counts ?? []) {
        const category = c.service_category?.trim() || 'other'
        merged.set(category, (merged.get(category) ?? 0) + Number(c.count ?? 0))
      }
      const categories = [...merged.entries()]
        .map(([category, count]) => ({ category, count }))
        .sort((a, b) => b.count - a.count)
      return {
        nameAr: doctor.doctor_Aname?.trim() ?? '',
        nameEn: doctor.doctor_Ename?.trim() ?? '',
        categories,
        total: categories.reduce((sum, c) => sum + c.count, 0),
      }
    })
    .filter((d) => d.total > 0)
    .sort((a, b) => b.total - a.total)

// ---------- Unpaid / paid / department services ----------

export type PatientClass = 'all' | 'cash' | 'credit'
export type ServiceFilters = DateRange & { patientClass: PatientClass }

interface VisitInfo {
  visitNo: number
  visitDate: string
  fileNo: number
  /** Claims.M_Class: 1 cash, 2 discount bodies, 3 credit companies, 4 no file */
  patientClass: number
  patientName: string | null
  phone: string | null
  doctorAname: string | null
  doctorEname: string | null
}

interface ServiceInfo {
  code: string
  cost: number
  groupAr: string | null
  groupEn: string | null
}

export interface UnpaidVisitResponse extends VisitInfo {
  unpaidAmount: number
  unpaidServices: (ServiceInfo & { name: string | null; nameAr: string | null; refunded: boolean })[]
}

export interface PaidVisitResponse extends VisitInfo {
  paidAmount: number
  paidServices: (ServiceInfo & { nameAr: string | null; nameEn: string | null })[]
}

export type Department = 'lab' | 'radiology'
export type DepartmentVisitResponse = UnpaidVisitResponse & PaidVisitResponse

/** One row of the unpaid, paid, lab or radiology report. */
export interface ServiceVisit extends VisitInfo {
  total: number
  services: (ServiceInfo & {
    nameAr: string | null
    nameEn: string | null
    /** Was paid, then refunded (Financial f_active 2/3). Unpaid services only. */
    refunded?: boolean
    /** Lab and radiology reports only: they list paid and unpaid services together. */
    paid?: boolean
  })[]
}

/** Identifies a visit's doctor; empty when the visit has none. */
export const doctorKey = (v: ServiceVisit) => v.doctorAname?.trim() || v.doctorEname?.trim() || ''

export const fromUnpaid = (visits: UnpaidVisitResponse[]): ServiceVisit[] =>
  visits.map(({ unpaidAmount, unpaidServices, ...visit }) => ({
    ...visit,
    total: unpaidAmount,
    services: unpaidServices.map(({ name, ...s }) => ({ ...s, nameAr: name, nameEn: name })),
  }))

export const fromPaid = (visits: PaidVisitResponse[]): ServiceVisit[] =>
  visits.map(({ paidAmount, paidServices, ...visit }) => ({ ...visit, total: paidAmount, services: paidServices }))

export const fromDepartment = (visits: DepartmentVisitResponse[]): ServiceVisit[] =>
  visits.map(({ unpaidAmount, unpaidServices, paidAmount, paidServices, ...visit }) => ({
    ...visit,
    total: unpaidAmount + paidAmount,
    services: [
      ...unpaidServices.map(({ name, nameAr, ...s }) => ({ ...s, nameAr: nameAr ?? name, nameEn: name, paid: false })),
      ...paidServices.map((s) => ({ ...s, paid: true })),
    ],
  }))

// ---------- Pharmacy (Makkah) ----------

/** invoice = up to `toInvoice`, now = latest invoice, day = midnight of the first invoice's day */
export type InvoiceEndMode = 'invoice' | 'now' | 'day'

export interface InvoiceRange {
  fromInvoice: number
  endMode: InvoiceEndMode
  toInvoice?: number
}

export interface InvoicePage {
  page: number
  pageSize: number
  search: string
}

interface ResolvedInvoiceRange {
  from: { invoiceNo: number; date: string }
  to: { invoiceNo: number; date: string }
}

interface PharmacyAmounts {
  quantity: number
  total: number
  discount: number
  vat: number
}

export interface PharmacyItem extends PharmacyAmounts {
  code: number
  name: string | null
  unit: string | null
  classAr: string | null
  classEn: string | null
  company: string | null
  invoices: number
  minPrice: number
  maxPrice: number
  net: number
}

export interface PharmacyInvoice extends PharmacyAmounts {
  invoiceNo: number
  date: string
  /** Drug_Invo.Inv_Type: 1 cash, 2 credit (insurance) */
  type: number | null
  fileNo: number | null
  patientName: string | null
  userAr: string | null
  userEn: string | null
  paid: number
  companyShare: number
  items: (PharmacyAmounts & { code: number; name: string | null; price: number; net: number })[]
}

export interface PharmacyItemsResponse {
  range: ResolvedInvoiceRange
  totals: { invoices: number; items: number; quantity: number; net: number }
  items: PharmacyItem[]
}

export interface PharmacyInvoicesResponse {
  range: ResolvedInvoiceRange
  total: number
  invoices: PharmacyInvoice[]
}

export const statisticsService = {
  moh: (range: DateRange) =>
    unwrap<MohStatisticsResponse>(
      apiClient.get(API_ENDPOINTS.STATISTICS.HOLY_CAPITAL_HOSPITALS, { params: rangeParams(range) }),
      'Failed to fetch statistics',
    ),

  doctors: (range: DateRange, dental: boolean) =>
    unwrap<DoctorStatisticsResponseItem[]>(
      apiClient.get(dental ? API_ENDPOINTS.STATISTICS.DENTAL_DOCTORS : API_ENDPOINTS.STATISTICS.DOCTORS, {
        params: rangeParams(range),
      }),
      'Failed to fetch doctor statistics',
    ),

  unpaidServices: (filters: ServiceFilters) =>
    unwrap<UnpaidVisitResponse[]>(
      apiClient.get(API_ENDPOINTS.STATISTICS.UNPAID_SERVICES, {
        params: { ...rangeParams(filters), patientClass: filters.patientClass },
      }),
      'Failed to fetch unpaid services',
    ),

  paidServices: (filters: ServiceFilters) =>
    unwrap<PaidVisitResponse[]>(
      apiClient.get(API_ENDPOINTS.STATISTICS.PAID_SERVICES, {
        params: { ...rangeParams(filters), patientClass: filters.patientClass },
      }),
      'Failed to fetch paid services',
    ),

  departmentServices: (filters: ServiceFilters, department: Department) =>
    unwrap<DepartmentVisitResponse[]>(
      apiClient.get(API_ENDPOINTS.STATISTICS.DEPARTMENT_SERVICES, {
        params: { ...rangeParams(filters), patientClass: filters.patientClass, department },
      }),
      'Failed to fetch department services',
    ),

  pharmacyItems: (range: InvoiceRange) =>
    unwrap<PharmacyItemsResponse>(
      apiClient.get(API_ENDPOINTS.STATISTICS.PHARMACY_ITEMS, { params: range }),
      'Failed to fetch pharmacy items',
    ),

  pharmacyInvoices: (range: InvoiceRange, { search, ...page }: InvoicePage) =>
    unwrap<PharmacyInvoicesResponse>(
      apiClient.get(API_ENDPOINTS.STATISTICS.PHARMACY_INVOICES, {
        params: { ...range, ...page, search: search || undefined },
      }),
      'Failed to fetch pharmacy invoices',
    ),
}
