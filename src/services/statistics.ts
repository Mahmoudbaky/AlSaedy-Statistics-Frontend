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

// ---------- Unpaid services ----------

export type PatientClass = 'all' | 'cash' | 'credit'

export interface UnpaidService {
  code: string
  name: string | null
  cost: number
  groupAr: string | null
  groupEn: string | null
  /** Was paid, then refunded (Financial f_active 2/3). */
  refunded: boolean
}

export interface UnpaidVisit {
  visitNo: number
  visitDate: string
  fileNo: number
  /** Claims.M_Class: 1 cash, 2 discount bodies, 3 credit companies, 4 no file */
  patientClass: number
  patientName: string | null
  phone: string | null
  doctorAname: string | null
  doctorEname: string | null
  requiredAmount: number
  paidAmount: number
  difference: number
  unpaidAmount: number
  unpaidServices: UnpaidService[]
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

  unpaidServices: (range: DateRange & { patientClass: PatientClass }) =>
    unwrap<UnpaidVisit[]>(
      apiClient.get(API_ENDPOINTS.STATISTICS.UNPAID_SERVICES, {
        params: { ...rangeParams(range), patientClass: range.patientClass },
      }),
      'Failed to fetch unpaid services',
    ),
}
