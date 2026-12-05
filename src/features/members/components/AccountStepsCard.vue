<template>
  <!-- 05/12 "two rules": the QR opens the door at once; borrowing = school e-mail / one desk visit.
       Shown as ONE status line (plus the school e-mail code box when it applies). -->
  <div v-if="access" class="space-y-3">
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

    <!-- Two clear rows: 1) the door (always open after sign-up)  2) borrowing (open, or what it needs) -->
    <div class="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800/60 divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
      <div class="flex items-center gap-3 px-4 py-3">
        <span class="shrink-0 w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-500/15 flex items-center justify-center text-lg">🚪</span>
        <div class="min-w-0 flex-1">
          <p class="text-sm font-black text-slate-900 dark:text-white">{{ t('auth.status.enterTitle') }}</p>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{{ onCardPage ? t('auth.status.enterSubCard') : t('auth.status.enterSubOther') }}</p>
        </div>
        <router-link v-if="!onCardPage" :to="{ name: 'my-card' }"
          class="shrink-0 inline-flex items-center gap-1 h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap">
          {{ t('auth.status.openCard') }} ›
        </router-link>
        <span v-else class="shrink-0 w-6 h-6 rounded-full bg-emerald-500 text-white text-xs font-black flex items-center justify-center">✓</span>
      </div>

      <div class="flex items-center gap-3 px-4 py-3">
        <span class="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-lg"
          :class="access.borrow_verified ? 'bg-emerald-100 dark:bg-emerald-500/15' : 'bg-amber-100 dark:bg-amber-500/15'">📚</span>
        <div class="min-w-0 flex-1">
          <p class="text-sm font-black text-slate-900 dark:text-white">
            {{ access.borrow_verified ? t('auth.status.borrowOkTitle', { n: access.max_books }) : t('auth.status.borrowNeedTitle') }}
          </p>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {{ access.borrow_verified ? t('auth.status.borrowOkSub') : access.external ? t('auth.status.borrowExternal') : t('auth.status.borrowSchool') }}
          </p>
        </div>
        <span v-if="access.borrow_verified" class="shrink-0 w-6 h-6 rounded-full bg-emerald-500 text-white text-xs font-black flex items-center justify-center">✓</span>
        <span v-else class="shrink-0 px-2 py-1 rounded-lg bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-200 text-[11px] font-bold whitespace-nowrap">{{ t('auth.status.atDesk') }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import apiClient from '@/api/axios'
import { useAuthStore } from '@/features/auth/store/authStore'

const { t } = useI18n()
// The QR is ready right after sign-up (no approval needed); it lives on "My card"
const route = useRoute()
const onCardPage = computed(() => route.name === 'my-card')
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
