import { useAuthStore } from '@/features/auth/store/authStore'

export function authGuard(to) {
  const authStore = useAuthStore()

  if (!authStore.isAuthenticated) {
    // The door tablet joins with a code, never with the people's login page
    if (to.name === 'kiosk') return { name: 'kiosk-setup' }
    return { name: 'login' }
  }
}