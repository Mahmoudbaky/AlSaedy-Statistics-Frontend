import { createRootRoute, createRoute, createRouter, lazyRouteComponent, Outlet, redirect } from '@tanstack/react-router'
import { AppLayout } from '@/components/layout/app-layout'
import { isDay } from '@/lib/dates'
import { parseInvoiceNo } from '@/lib/format'
import { authService } from '@/services/auth'
import type { PatientClass } from '@/services/statistics'

/** Report filters live in the URL so a report can be bookmarked or shared. */
export interface RangeSearch {
  from?: string
  to?: string
}

const rangeSearch = (search: Record<string, unknown>): RangeSearch => ({
  from: isDay(search.from) ? search.from : undefined,
  to: isDay(search.to) ? search.to : undefined,
})

const rootRoute = createRootRoute({ component: Outlet })

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({
    redirect: typeof search.redirect === 'string' ? search.redirect : undefined,
  }),
  beforeLoad: () => {
    if (authService.isAuthenticated()) throw redirect({ to: '/' })
  },
  component: lazyRouteComponent(() => import('@/pages/login'), 'LoginPage'),
})

const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'app',
  beforeLoad: ({ location }) => {
    if (!authService.isAuthenticated()) {
      throw redirect({ to: '/login', search: { redirect: location.href } })
    }
  },
  component: AppLayout,
})

const indexRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/',
  beforeLoad: () => {
    throw redirect({ to: '/unpaid-services' })
  },
})

export const mohRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/moh',
  validateSearch: rangeSearch,
  component: lazyRouteComponent(() => import('@/pages/moh'), 'MohPage'),
})

export const doctorsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/doctors',
  validateSearch: (search: Record<string, unknown>): RangeSearch & { tab?: 'doctors' | 'dental' } => ({
    ...rangeSearch(search),
    tab: search.tab === 'dental' ? 'dental' : undefined,
  }),
  component: lazyRouteComponent(() => import('@/pages/doctors'), 'DoctorsPage'),
})

const serviceSearch = (search: Record<string, unknown>): RangeSearch & { type?: PatientClass } => ({
  ...rangeSearch(search),
  type: search.type === 'cash' || search.type === 'credit' ? search.type : undefined,
})

export const unpaidRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/unpaid-services',
  validateSearch: serviceSearch,
  component: lazyRouteComponent(() => import('@/pages/unpaid-services'), 'UnpaidServicesPage'),
})

export const paidRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/paid-services',
  validateSearch: serviceSearch,
  component: lazyRouteComponent(() => import('@/pages/paid-services'), 'PaidServicesPage'),
})

export const labRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/lab',
  validateSearch: serviceSearch,
  component: lazyRouteComponent(() => import('@/pages/lab'), 'LabPage'),
})

export const radiologyRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/radiology',
  validateSearch: serviceSearch,
  component: lazyRouteComponent(() => import('@/pages/radiology'), 'RadiologyPage'),
})

export interface PharmacySearch {
  from?: number
  to?: number
  end?: 'now' | 'day'
  view?: 'invoices'
}

export const pharmacyRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/pharmacy',
  validateSearch: (search: Record<string, unknown>): PharmacySearch => ({
    from: parseInvoiceNo(search.from),
    to: parseInvoiceNo(search.to),
    end: search.end === 'now' || search.end === 'day' ? search.end : undefined,
    view: search.view === 'invoices' ? 'invoices' : undefined,
  }),
  component: lazyRouteComponent(() => import('@/pages/pharmacy'), 'PharmacyPage'),
})

const routeTree = rootRoute.addChildren([
  loginRoute,
  appRoute.addChildren([indexRoute, mohRoute, doctorsRoute, unpaidRoute, paidRoute, labRoute, radiologyRoute, pharmacyRoute]),
])

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
  defaultNotFoundComponent: () => {
    throw redirect({ to: '/' })
  },
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
