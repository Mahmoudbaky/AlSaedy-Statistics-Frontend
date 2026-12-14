import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { API_ENDPOINTS, BASE_URL, LOGIN_PATH } from './config'
import type { ApiResponse } from './api-types'
import { tokenStore } from './tokens'

export const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStore.getAccess()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// 401 → refresh once, queueing concurrent requests while the refresh is in flight.
let refreshing: Promise<string> | null = null

const refreshAccessToken = async (): Promise<string> => {
  const refreshToken = tokenStore.getRefresh()
  if (!refreshToken) throw new Error('No refresh token')

  // Plain axios: the refresh call must not go through these interceptors.
  const { data } = await axios.post<ApiResponse<{ accessToken: string; refreshToken: string }>>(
    `${BASE_URL}${API_ENDPOINTS.AUTH.REFRESH}`,
    { refreshToken },
    { headers: { 'Content-Type': 'application/json' } },
  )
  if (!data.data?.accessToken || !data.data.refreshToken) {
    throw new Error('Invalid token refresh response')
  }
  tokenStore.set(data.data)
  return data.data.accessToken
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined

    if (error.response?.status !== 401 || !original || original._retry) {
      return Promise.reject(error)
    }
    original._retry = true

    try {
      refreshing ??= refreshAccessToken().finally(() => {
        refreshing = null
      })
      const token = await refreshing
      original.headers.Authorization = `Bearer ${token}`
      return apiClient(original)
    } catch (refreshError) {
      tokenStore.clear()
      if (window.location.pathname !== LOGIN_PATH) {
        window.location.href = LOGIN_PATH
      }
      return Promise.reject(refreshError)
    }
  },
)

/** Unwraps the `{ success, data, message }` envelope and turns API errors into readable Errors. */
export const unwrap = async <T>(request: Promise<{ data: ApiResponse<T> }>, fallback: string) => {
  try {
    const { data } = await request
    if (data.success && data.data !== undefined) return data.data
    throw new Error(data.message || fallback)
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const body = error.response?.data as ApiResponse<unknown> | undefined
      throw new Error(body?.message || error.message || fallback)
    }
    throw error instanceof Error ? error : new Error(fallback)
  }
}
