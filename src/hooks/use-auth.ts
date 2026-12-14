import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useSyncExternalStore } from 'react'
import { AUTH_EVENT } from '@/lib/tokens'
import { authService, type LoginCredentials } from '@/services/auth'

const subscribe = (onChange: () => void) => {
  window.addEventListener(AUTH_EVENT, onChange)
  window.addEventListener('storage', onChange) // other tabs
  return () => {
    window.removeEventListener(AUTH_EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

export const useIsAuthenticated = () => useSyncExternalStore(subscribe, authService.isAuthenticated)

export const useUser = () => {
  const isAuthenticated = useIsAuthenticated()
  return useQuery({
    queryKey: ['auth', 'user'],
    queryFn: authService.me,
    enabled: isAuthenticated,
    initialData: authService.getStoredUser() ?? undefined,
    staleTime: 5 * 60 * 1000,
  })
}

export const useLogin = (redirect?: string) => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (credentials: LoginCredentials) => authService.login(credentials),
    onSuccess: ({ user }) => {
      queryClient.setQueryData(['auth', 'user'], user)
      navigate({ to: redirect && redirect.startsWith('/') ? redirect : '/' })
    },
  })
}

export const useLogout = () => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: authService.logout,
    onSettled: () => {
      queryClient.clear()
      navigate({ to: '/login' })
    },
  })
}
