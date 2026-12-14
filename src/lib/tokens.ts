// Same localStorage keys as AlSaedy-HIS-Frontend.
const ACCESS = 'accessToken'
const REFRESH = 'refreshToken'
const USER = 'user'

export const AUTH_EVENT = 'auth-state-changed'

const notify = () => window.dispatchEvent(new Event(AUTH_EVENT))

export const tokenStore = {
  getAccess: () => localStorage.getItem(ACCESS),
  getRefresh: () => localStorage.getItem(REFRESH),
  set(tokens: { accessToken: string; refreshToken: string }) {
    localStorage.setItem(ACCESS, tokens.accessToken)
    localStorage.setItem(REFRESH, tokens.refreshToken)
    notify()
  },
  clear() {
    localStorage.removeItem(ACCESS)
    localStorage.removeItem(REFRESH)
    localStorage.removeItem(USER)
    notify()
  },
  getUser<T>(): T | null {
    const raw = localStorage.getItem(USER)
    if (!raw) return null
    try {
      return JSON.parse(raw) as T
    } catch {
      return null
    }
  },
  setUser(user: unknown) {
    localStorage.setItem(USER, JSON.stringify(user))
  },
}
