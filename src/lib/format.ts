export const formatInt = (n: number, locale: string) => n.toLocaleString(locale, { maximumFractionDigits: 0 })

export const formatMoney = (n: number, locale: string) =>
  n.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const formatPct = (part: number, whole: number, locale: string, digits = 1) =>
  (whole > 0 ? part / whole : 0).toLocaleString(locale, {
    style: 'percent',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })

/** Width for a bar, as a CSS percentage string. */
export const barWidth = (part: number, whole: number) => `${whole > 0 ? Math.min(100, (part / whole) * 100) : 0}%`

/** `2026-12-14T09:11:58Z` → `2026/12/14` (HIS stores local time without a zone, so keep the wall-clock date). */
export const visitDay = (iso: string) => iso.slice(0, 10).replace(/-/g, '/')

/** `0558909914` → `0558 909 914` */
export const formatPhone = (phone: string) => {
  const p = phone.trim()
  return /^05\d{8}$/.test(p) ? `${p.slice(0, 4)} ${p.slice(4, 7)} ${p.slice(7)}` : p
}

/** `2026-12-14T09:11:58Z` → `09:11` (wall-clock time, see `visitDay`). */
export const visitTime = (iso: string) => iso.slice(11, 16)

/** Reads an invoice number typed with Latin or Arabic digits; undefined when it is not a valid one. */
export const parseInvoiceNo = (value: unknown) => {
  const s = String(value ?? '').replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
  const n = /^\d{1,10}$/.test(s) ? Number(s) : 0
  return n > 0 && n <= 2147483647 ? n : undefined
}
