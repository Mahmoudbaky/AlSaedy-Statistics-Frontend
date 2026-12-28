import { Link } from '@tanstack/react-router'
import { BadgeCheck, FlaskConical, /* Hospital, */ Languages, LogOut, Pill, ReceiptText, ScanLine /* , Stethoscope */ } from 'lucide-react'
import logoMark from '@/assets/logo-mark.png'
import { useI18n, type MessageKey } from '@/i18n/i18n'
import { useLogout } from '@/hooks/use-auth'

export const NAV_ITEMS = [
  // Hidden for now: uncomment these two (and their icons in the import above) to bring them back.
  // { to: '/moh', label: 'nav.moh', icon: Hospital },
  // { to: '/doctors', label: 'nav.doctors', icon: Stethoscope },
  { to: '/unpaid-services', label: 'nav.unpaid', icon: ReceiptText },
  { to: '/paid-services', label: 'nav.paid', icon: BadgeCheck },
  { to: '/lab', label: 'nav.lab', icon: FlaskConical },
  { to: '/radiology', label: 'nav.radiology', icon: ScanLine },
  { to: '/pharmacy', label: 'nav.pharmacy', icon: Pill },
] as const satisfies readonly { to: string; label: MessageKey; icon: unknown }[]

const itemClass =
  'flex min-h-11 items-center gap-3 rounded-md px-3 text-sm text-strong no-underline transition-colors hover:bg-navy-50 [&_svg]:size-5 [&_svg]:shrink-0'

export function AppSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { t, toggleLang } = useI18n()
  const logout = useLogout()

  return (
    <div className="flex h-full flex-col gap-6 px-4 py-5">
      <div className="flex items-center gap-3 px-1">
        <img src={logoMark} alt="" className="size-10 shrink-0 object-contain" />
        <div className="flex flex-col gap-0.5">
          <span className="font-display text-[17px] leading-tight font-bold text-strong">{t('app.name')}</span>
          <span className="label-caps text-grey-600">{t('app.nameLatin')}</span>
        </div>
      </div>

      <nav aria-label={t('app.reports')} className="flex flex-col gap-1">
        <span className="label-caps px-3 pb-2 text-grey-600">{t('app.reports')}</span>
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            onClick={onNavigate}
            className={itemClass}
            activeProps={{ className: 'bg-navy-900 font-semibold text-white hover:bg-navy-900', 'aria-current': 'page' }}
          >
            <Icon />
            <span>{t(label)}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-1 border-t border-border pt-4">
        <button type="button" className={itemClass} onClick={toggleLang}>
          <Languages />
          <span>{t('app.switchLanguage')}</span>
        </button>
        <button type="button" className={itemClass} onClick={() => logout.mutate()} disabled={logout.isPending}>
          <LogOut className="rtl:-scale-x-100" />
          <span>{t('app.logout')}</span>
        </button>
      </div>
    </div>
  )
}
