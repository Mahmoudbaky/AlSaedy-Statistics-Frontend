// Same rule as AlSaedy-HIS-Frontend: dev talks to localhost:<VITE_API_PORT>,
// a production build talks to VITE_BASE_URL.
const version = import.meta.env.VITE_API_VERSION ?? 'v1'

export const BASE_URL = import.meta.env.PROD
  ? `${import.meta.env.VITE_BASE_URL}/api/${version}`
  : `http://localhost:${import.meta.env.VITE_API_PORT ?? 3001}/api/${version}`

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN_DIRECT: '/auth/login-direct',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
  },
  STATISTICS: {
    HOLY_CAPITAL_HOSPITALS: '/statistics/holy-capital-hospitals',
    DOCTORS: '/statistics/doctors',
    DENTAL_DOCTORS: '/statistics/dental-doctors',
    UNPAID_SERVICES: '/statistics/unpaid-services',
    PAID_SERVICES: '/statistics/paid-services',
    DEPARTMENT_SERVICES: '/statistics/department-services',
    PHARMACY_ITEMS: '/statistics/pharmacy/items',
    PHARMACY_INVOICES: '/statistics/pharmacy/invoices',
  },
} as const

export const LOGIN_PATH = '/login'
