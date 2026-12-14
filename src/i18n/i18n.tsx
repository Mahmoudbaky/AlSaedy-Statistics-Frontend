import { createContext, Fragment, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { DirectionProvider } from '@/components/ui/direction'
import { messages, type Lang, type Messages } from './messages'

type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends Record<string, string>
    ? string extends keyof T[K]
      ? `${P}${K}.${string}`
      : `${P}${K}.${keyof T[K] & string}`
    : T[K] extends object
      ? Leaves<T[K], `${P}${K}.`>
      : `${P}${K}`
}[keyof T & string]

export type MessageKey = Leaves<Messages>

interface I18nValue {
  lang: Lang
  dir: 'rtl' | 'ltr'
  setLang: (lang: Lang) => void
  toggleLang: () => void
  t: (key: MessageKey, vars?: Record<string, string | number>) => string
  /** Like `t`, but placeholders can be elements (e.g. bold numbers inside a sentence). */
  tx: (key: MessageKey, vars: Record<string, ReactNode>) => ReactNode
  /** Locale for numbers and dates: Latin digits in both languages, as in the design. */
  locale: string
}

const STORAGE_KEY = 'statistics-lang'
const I18nContext = createContext<I18nValue | null>(null)

const lookup = (lang: Lang, key: string): string | undefined => {
  let node: unknown = messages[lang]
  for (const part of key.split('.')) {
    if (node && typeof node === 'object' && part in node) node = (node as Record<string, unknown>)[part]
    else return undefined
  }
  return typeof node === 'string' ? node : undefined
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'ar'))
  const dir = lang === 'ar' ? 'rtl' : 'ltr'

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, lang)
    document.documentElement.lang = lang
    document.documentElement.dir = dir
  }, [lang, dir])

  const t = useCallback<I18nValue['t']>(
    (key, vars) => {
      const text = lookup(lang, key) ?? lookup('ar', key) ?? key
      return vars ? text.replace(/\{(\w+)\}/g, (m, name: string) => String(vars[name] ?? m)) : text
    },
    [lang],
  )

  const tx = useCallback<I18nValue['tx']>(
    (key, vars) => {
      const text = lookup(lang, key) ?? lookup('ar', key) ?? key
      return text.split(/\{(\w+)\}/).map((part, i) =>
        i % 2 === 1 ? <Fragment key={i}>{vars[part] ?? `{${part}}`}</Fragment> : part,
      )
    },
    [lang],
  )

  const value = useMemo<I18nValue>(
    () => ({
      lang,
      dir,
      setLang,
      toggleLang: () => setLang((l) => (l === 'ar' ? 'en' : 'ar')),
      t,
      tx,
      locale: lang === 'ar' ? 'ar-SA-u-nu-latn' : 'en-US',
    }),
    [lang, dir, t, tx],
  )

  return (
    <I18nContext value={value}>
      <DirectionProvider dir={dir}>{children}</DirectionProvider>
    </I18nContext>
  )
}

export function useI18n() {
  const ctx = use(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>')
  return ctx
}
