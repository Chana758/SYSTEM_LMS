import { useAuthStore } from '@/features/auth/store/authStore'

export function authGuard(to) {
  const authStore = useAuthStore()

  if (!authStore.isAuthenticated) {
    // The door tablet joins with a code, never with the people's login page
    if (to.name === 'kiosk') return { name: 'kiosk-setup' }
    // Come back here after logging in (e.g. the door QR opens /my-card)
    return { name: 'login', query: to.fullPath && to.fullPath !== '/' ? { next: to.fullPath } : {} }
  }
}