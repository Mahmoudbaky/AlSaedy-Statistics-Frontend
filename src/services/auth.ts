import axios from 'axios'
import { apiClient, unwrap } from '@/lib/api-client'
import { API_ENDPOINTS, BASE_URL } from '@/lib/config'
import { tokenStore } from '@/lib/tokens'

export interface LoginCredentials {
  email: string
  password: string
}

export interface User {
  id: string
  username: string
  email: string
  branch: string
  role: string | null
  confirmed: boolean
  created_at: string
  updated_at: string
}

interface LoginResponse {
  user: User
  tokens: { accessToken: string; refreshToken: string }
}

export const authService = {
  isAuthenticated: () => !!tokenStore.getAccess(),

  getStoredUser: () => tokenStore.getUser<User>(),

  /** Same endpoint as AlSaedy-HIS-Frontend: the no-OTP login that returns tokens directly. */
  async login(credentials: LoginCredentials) {
    const result = await unwrap<LoginResponse>(
      axios.post(`${BASE_URL}${API_ENDPOINTS.AUTH.LOGIN_DIRECT}`, credentials, {
        headers: { 'Content-Type': 'application/json' },
      }),
      'Login failed',
    )
    tokenStore.setUser(result.user)
    tokenStore.set(result.tokens)
    return result
  },

  async logout() {
    const refreshToken = tokenStore.getRefresh()
    try {
      if (refreshToken) await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT, { refreshToken })
    } catch {
      // The session is cleared locally either way.
    } finally {
      tokenStore.clear()
    }
  },

  async me() {
    const user = await unwrap<User>(apiClient.get(API_ENDPOINTS.AUTH.ME), 'Failed to get user')
    tokenStore.setUser(user)
    return user
  },
}
