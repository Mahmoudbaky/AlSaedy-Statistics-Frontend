import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useSearch } from '@tanstack/react-router'
import { AlertCircle, Eye, EyeOff, Languages, LogIn, Mail, Lock } from 'lucide-react'
import logo from '@/assets/logo.png'
import { useI18n } from '@/i18n/i18n'
import { useLogin } from '@/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function LoginPage() {
  const { t, toggleLang } = useI18n()
  const { redirect } = useSearch({ from: '/login' })
  const login = useLogin(redirect)
  const [showPassword, setShowPassword] = useState(false)

  // Same rules as the HIS frontend's login form.
  const schema = z.object({
    email: z.string().min(1, t('auth.emailRequired')).email(t('auth.emailInvalid')),
    password: z.string().min(1, t('auth.passwordRequired')),
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })

  return (
    <div className="grid min-h-svh bg-grey-50 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-navy-900 p-12 text-white lg:flex">
        <div className="absolute -end-24 -bottom-24 size-96 rounded-full border-[48px] border-red-500/90" aria-hidden="true" />
        <div className="absolute -end-10 bottom-40 size-40 rounded-full bg-sky-500/20" aria-hidden="true" />
        <span className="label-caps text-navy-100">{t('app.nameLatin')}</span>
        <div className="relative flex max-w-md flex-col gap-4">
          <h1 className="font-display text-5xl leading-[1.12] font-bold text-white">{t('app.name')}</h1>
          <p className="text-lg leading-relaxed text-navy-100">
            {t('nav.moh')} · {t('nav.doctors')} · {t('nav.unpaid')}
          </p>
        </div>
        <span className="relative text-[13px] text-navy-100">{t('auth.footer')}</span>
      </div>

      {/* Form */}
      <div className="flex flex-col">
        <div className="flex justify-end p-4">
          <Button variant="ghost" size="sm" onClick={toggleLang}>
            <Languages />
            {t('app.switchLanguage')}
          </Button>
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-16">
          <form
            noValidate
            onSubmit={handleSubmit((values) => login.mutate(values))}
            className="flex w-full max-w-[400px] flex-col gap-6 rounded-lg border border-border bg-card p-8 shadow-[0_4px_12px_rgb(16_43_78/0.08)]"
          >
            <img src={logo} alt="Al-Saedy Polyclinic — مجمع الصاعدي" className="h-14 w-auto self-center object-contain" />

            <div className="flex flex-col gap-1 border-b-2 border-navy-900 pb-4">
              <h2 className="font-display text-[28px] leading-tight font-semibold">{t('auth.title')}</h2>
              <p className="text-sm leading-relaxed text-grey-600">{t('auth.subtitle')}</p>
            </div>

            {login.error && (
              <div role="alert" className="flex items-start gap-2 rounded-md border border-red-100 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{login.error.message || t('auth.failed')}</span>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-sm font-semibold text-strong">
                {t('auth.email')}
              </label>
              <div className="relative" dir="ltr">
                <Mail className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-grey-500" />
                <Input
                  id="email"
                  type="email"
                  dir="ltr"
                  autoComplete="username"
                  placeholder={t('auth.emailPlaceholder')}
                  aria-invalid={!!errors.email || undefined}
                  className="ps-9"
                  {...register('email')}
                />
              </div>
              {errors.email && <p className="text-[13px] text-red-600">{errors.email.message}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="text-sm font-semibold text-strong">
                {t('auth.password')}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-grey-500" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  aria-invalid={!!errors.password || undefined}
                  className="px-9"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute end-2 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-grey-500 hover:bg-grey-100 hover:text-strong"
                  aria-label={t('auth.password')}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {errors.password && <p className="text-[13px] text-red-600">{errors.password.message}</p>}
            </div>

            <Button type="submit" size="lg" disabled={login.isPending} className="w-full">
              <LogIn className="rtl:-scale-x-100" />
              {login.isPending ? t('auth.submitting') : t('auth.submit')}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
