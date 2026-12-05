<template>
  <!-- Way in #2: a door tablet joins as a kiosk with the admin's 6-digit code. No password at the door. -->
  <div class="min-h-screen bg-gradient-to-br from-emerald-950 via-slate-900 to-emerald-900 text-white flex items-center justify-center p-6">
    <form @submit.prevent="pair" class="w-full max-w-md text-center space-y-6">
      <div class="mx-auto w-20 h-20 rounded-3xl bg-white/10 border border-white/15 flex items-center justify-center text-4xl">🖥</div>
      <div>
        <h1 class="text-3xl font-black">{{ t('visits.setup.title') }}</h1>
        <p class="mt-2 text-emerald-100/80">{{ t('visits.setup.hint') }}</p>
      </div>

      <input
        ref="input"
        v-model="code"
        inputmode="numeric"
        autocomplete="one-time-code"
        maxlength="6"
        placeholder="000000"
        class="w-full h-20 rounded-2xl bg-white/10 border border-white/20 text-center text-5xl font-black tracking-[0.4em] tabular-nums outline-none focus:border-emerald-400 placeholder:text-white/20"
        @input="code = code.replace(/\D/g, '').slice(0, 6)"
      />

      <p v-if="error" class="rounded-xl bg-rose-500/20 border border-rose-400/40 px-4 py-3 text-rose-100 text-sm">{{ error }}</p>

      <button type="submit" :disabled="code.length !== 6 || busy"
        class="w-full h-14 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-emerald-950 text-lg font-black cursor-pointer">
        {{ busy ? t('visits.setup.joining') : t('visits.setup.join') }}
      </button>

      <ol class="text-left text-sm text-emerald-100/70 space-y-1 list-decimal list-inside">
        <li>{{ t('visits.setup.step1') }}</li>
        <li>{{ t('visits.setup.step2') }}</li>
        <li>{{ t('visits.setup.step3') }}</li>
      </ol>

      <router-link :to="{ name: 'login' }" class="block text-xs text-emerald-100/50 underline">{{ t('visits.setup.notKiosk') }}</router-link>
    </form>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/features/auth/store/authStore'
import { visitService } from '../services/visitService'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const input = ref(null)
const code = ref(String(route.query.code || '').replace(/\D/g, '').slice(0, 6))
const busy = ref(false)
const error = ref('')

async function pair() {
  if (code.value.length !== 6 || busy.value) return
  busy.value = true
  error.value = ''
  try {
    const { data } = await visitService.kioskPair(code.value)
    authStore._setSession(data.user, data.access_token, null)
    router.replace({ name: 'kiosk' })
  } catch (e) {
    error.value = e.response?.data?.message || t('visits.error')
    code.value = ''
    input.value?.focus()
  } finally {
    busy.value = false
  }
}

onMounted(() => {
  // A tablet that is already a kiosk goes straight to the door screen
  if (authStore.isAuthenticated && authStore.role === 'kiosk') {
    router.replace({ name: 'kiosk' })
    return
  }
  // Opened from the admin's QR (…/kiosk/setup?code=123456): join at once
  if (code.value.length === 6) pair()
  else input.value?.focus()
})
</script>
