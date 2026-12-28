import { useState, useSyncExternalStore } from 'react'
import { Outlet, useRouterState } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { Database, Languages, Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useI18n } from '@/i18n/i18n'
import { useUser } from '@/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { AppSidebar, NAV_ITEMS } from './app-sidebar'

const QUERY_KEY_BY_PATH: Record<string, string[]> = {
  '/moh': ['moh'],
  '/doctors': ['doctors', 'dental-doctors'],
  '/unpaid-services': ['unpaid-services'],
  '/paid-services': ['paid-services'],
  '/lab': ['lab'],
  '/radiology': ['radiology'],
  '/pharmacy': ['pharmacy'],
}

/** Time the current page's data last came back from the API. */
function useLastUpdated(pathname: string) {
  const queryClient = useQueryClient()
  const cache = queryClient.getQueryCache()
  const keys = QUERY_KEY_BY_PATH[pathname] ?? []
  return useSyncExternalStore(
    (cb) => cache.subscribe(cb),
    () =>
      cache
        .findAll({ queryKey: ['statistics'] })
        .filter((q) => keys.includes(String(q.queryKey[1])))
        .reduce((latest, q) => Math.max(latest, q.state.dataUpdatedAt), 0),
  )
}

function AppHeader({ onMenu }: { onMenu: () => void }) {
  const { t, toggleLang } = useI18n()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const current = NAV_ITEMS.find((item) => pathname.startsWith(item.to))
  const updatedAt = useLastUpdated(pathname)
  const { data: user } = useUser()
  const name = user?.username || user?.email || ''

  return (
    <header
      className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 md:px-8"
      data-print="hide"
    >
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenu} aria-label={t('app.openMenu')}>
          <Menu />
        </Button>
        <nav aria-label={t('app.breadcrumb')} className="flex items-center gap-2 text-sm text-grey-600">
          <span>{t('app.statistics')}</span>
          {current && (
            <>
              <span aria-hidden="true" className="text-grey-400">
                /
              </span>
              <span className="font-semibold text-strong">{t(current.label)}</span>
            </>
          )}
        </nav>
      </div>

      <div className="flex items-center gap-3">
        {updatedAt > 0 && (
          <span className="hidden items-center gap-2 text-[13px] text-grey-600 sm:inline-flex">
            <Database className="size-4" />
            <span className="tabular">{t('app.lastUpdated', { time: format(updatedAt, 'HH:mm') })}</span>
          </span>
        )}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" onClick={toggleLang} aria-label={t('app.switchLanguage')}>
              <Languages />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t('app.switchLanguage')}</TooltipContent>
        </Tooltip>
        {name && (
          <div className="flex items-center gap-2 border-s border-border ps-3">
            <span
              aria-hidden="true"
              className="inline-flex size-9 items-center justify-center rounded-full bg-navy-50 text-sm font-bold text-navy-900 uppercase"
            >
              {name.charAt(0)}
            </span>
            <div className="hidden flex-col sm:flex">
              <span className="text-sm leading-tight font-semibold text-strong">{name}</span>
              {(user?.branch || user?.role) && (
                <span className="text-[13px] text-grey-600">{[user?.role, user?.branch].filter(Boolean).join(' · ')}</span>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}

export function AppLayout() {
  const { t } = useI18n()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="min-h-svh bg-grey-50 text-body lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside
        className="sticky top-0 hidden h-svh border-e border-border bg-card lg:block print:hidden"
        aria-label={t('app.reports')}
      >
        <AppSidebar />
      </aside>

      {/* Mobile drawer */}
      <div
        className={cn('fixed inset-0 z-40 lg:hidden', menuOpen ? 'visible' : 'invisible')}
        aria-hidden={!menuOpen}
        data-print="hide"
      >
        <div
          className={cn('absolute inset-0 bg-navy-900/55 transition-opacity', menuOpen ? 'opacity-100' : 'opacity-0')}
          onClick={() => setMenuOpen(false)}
        />
        <div
          className={cn(
            'absolute inset-y-0 start-0 w-[272px] bg-card shadow-xl transition-transform duration-200',
            menuOpen ? 'translate-x-0' : 'ltr:-translate-x-full rtl:translate-x-full',
          )}
        >
          <Button
            variant="ghost"
            size="icon-sm"
            className="absolute end-3 top-3"
            onClick={() => setMenuOpen(false)}
            aria-label={t('app.closeMenu')}
          >
            <X />
          </Button>
          <AppSidebar onNavigate={() => setMenuOpen(false)} />
        </div>
      </div>

      <main className="flex min-w-0 flex-col">
        <AppHeader onMenu={() => setMenuOpen(true)} />
        <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-6 px-4 pt-8 pb-12 md:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
