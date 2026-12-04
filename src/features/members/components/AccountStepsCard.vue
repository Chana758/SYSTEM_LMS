<template>
  <!-- 05/12 rules: (1) confirm the e-mail to open the door, (2) one desk check before borrowing -->
  <div v-if="access && (access.needs_email_code || !access.borrow_verified)" class="space-y-3">
    <!-- Step 1: e-mail code -->
    <div v-if="access.needs_email_code" class="rounded-2xl border border-amber-200 dark:border-amber-400/25 bg-amber-50 dark:bg-amber-500/10 p-4 space-y-3">
      <div class="flex items-start gap-3">
        <span class="text-xl leading-none">✉️</span>
        <div class="min-w-0">
          <p class="text-sm font-black text-amber-900 dark:text-amber-100">{{ t('auth.emailCode.title') }}</p>
          <p class="text-xs text-amber-800/90 dark:text-amber-200/90 mt-0.5 break-words">{{ t('auth.emailCode.body', { email: user?.email }) }}</p>
        </div>
      </div>
      <div class="flex gap-2">
        <input v-model="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="••••••"
          @keyup.enter="verify"
          class="flex-1 min-w-0 h-11 rounded-xl border border-amber-300 dark:border-amber-400/30 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 text-lg font-black tracking-[0.4em] text-center outline-none focus:border-emerald-600" />
        <button type="button" :disabled="busy || code.length !== 6" @click="verify"
          class="px-4 h-11 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-50 cursor-pointer">
          {{ t('auth.emailCode.confirm') }}
        </button>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <button type="button" :disabled="wait > 0 || busy" @click="resend"
          class="font-bold text-emerald-700 dark:text-emerald-300 hover:underline disabled:opacity-50 disabled:no-underline cursor-pointer">
          {{ wait > 0 ? t('auth.emailCode.resendIn', { s: wait }) : t('auth.emailCode.resend') }}
        </button>
        <span v-if="message" class="font-semibold" :class="ok ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'">{{ message }}</span>
      </div>
      <!-- Local testing only (MAIL_MAILER=log): the server shows the code instead of e-mailing it -->
      <p v-if="debugCode" class="text-[11px] font-mono text-slate-500 dark:text-slate-400">{{ t('auth.emailCode.debug') }}: <b>{{ debugCode }}</b></p>
    </div>

    <!-- Step 2: borrowing needs one visit to the desk -->
    <div v-if="!access.borrow_verified" class="rounded-2xl border border-violet-200 dark:border-violet-400/25 bg-violet-50 dark:bg-violet-500/10 p-4 flex items-start gap-3">
      <span class="text-xl leading-none">📚</span>
      <div class="min-w-0">
        <p class="text-sm font-black text-violet-900 dark:text-violet-100">{{ t('auth.borrowCheck.title') }}</p>
        <p class="text-xs text-violet-800/90 dark:text-violet-200/90 mt-0.5">{{ access.external ? t('auth.borrowCheck.external') : t('auth.borrowCheck.school') }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import apiClient from '@/api/axios'
import { useAuthStore } from '@/features/auth/store/authStore'

const { t } = useI18n()
const authStore = useAuthStore()

const user = computed(() => authStore.user)
const access = computed(() => authStore.user?.access || null)
const debugCode = computed(() => authStore.emailCodeInfo?.debug_code || '')

const code = ref('')
const busy = ref(false)
const message = ref('')
const ok = ref(false)
const wait = ref(0)
let timer = null

function startWait(seconds = 60) {
  wait.value = seconds
  clearInterval(timer)
  timer = setInterval(() => {
    wait.value -= 1
    if (wait.value <= 0) clearInterval(timer)
  }, 1000)
}

async function verify() {
  if (code.value.length !== 6) return
  busy.value = true
  message.value = ''
  try {
    const { data } = await apiClient.post('/auth/email/verify', { code: code.value })
    authStore.user = data.user
    localStorage.setItem('user', JSON.stringify(data.user))
    authStore.emailCodeInfo = null
    ok.value = true
    message.value = data.message
  } catch (e) {
    ok.value = false
    message.value = e.response?.data?.message || 'Error'
  } finally {
    busy.value = false
  }
}

async function resend() {
  busy.value = true
  message.value = ''
  try {
    const { data } = await apiClient.post('/auth/email/send-code')
    authStore.emailCodeInfo = data
    ok.value = true
    message.value = data.message
    startWait()
  } catch (e) {
    ok.value = false
    message.value = e.response?.data?.message || 'Error'
    startWait()
  } finally {
    busy.value = false
  }
}

// Refresh "access" quietly (older sessions don't have it; staff may have checked the member since)
onMounted(async () => {
  if (!authStore.token) return
  try {
    const { data } = await apiClient.get('/auth/me')
    const fresh = data.user ?? data
    if (fresh?.id) {
      authStore.user = fresh
      localStorage.setItem('user', JSON.stringify(fresh))
    }
  } catch {
    // offline or slow server: keep what we have
  }
})

onBeforeUnmount(() => clearInterval(timer))
</script>
