<template>
  <!-- Where library messages reach me: Telegram bot and e-mail -->
  <div class="space-y-4">
    <div>
      <h2 class="text-lg font-bold text-gray-800 dark:text-white">{{ t('members.notify.title') }}</h2>
      <p class="text-sm text-gray-400 dark:text-slate-400">{{ t('members.notify.subtitle') }}</p>
    </div>

    <!-- Telegram (05/12: staff only; members get reminders in the app bell) -->
    <div v-if="status.for_me !== false" class="rounded-2xl border border-slate-200 dark:border-white/10 p-4 space-y-3">
      <div class="flex items-center gap-3">
        <span class="w-10 h-10 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0">
          <svg viewBox="0 0 24 24" class="w-5 h-5" fill="currentColor"><path d="M9.04 15.47 8.9 19.4c.4 0 .58-.17.79-.38l1.9-1.82 3.94 2.88c.72.4 1.24.19 1.43-.67l2.6-12.2c.25-1.08-.4-1.5-1.1-1.24L3.1 11.9c-1.05.41-1.03 1-.18 1.26l3.9 1.22 9.05-5.71c.43-.28.82-.12.5.16"/></svg>
        </span>
        <div class="flex-1 min-w-0">
          <p class="font-bold text-slate-800 dark:text-white">Telegram</p>
          <p class="text-xs text-slate-500 dark:text-slate-400 truncate">
            <template v-if="status.linked">{{ t('members.notify.linkedAs', { name: status.username ? '@' + status.username : t('members.notify.yourAccount') }) }}</template>
            <template v-else-if="!status.enabled">{{ t('members.notify.botOff') }}</template>
            <template v-else>{{ t('members.notify.notLinked') }}</template>
          </p>
        </div>
        <span class="px-2.5 py-1 rounded-full text-[11px] font-black"
          :class="status.linked ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300'">
          {{ status.linked ? t('members.notify.on') : t('members.notify.off') }}
        </span>
      </div>

      <!-- Waiting for the person to press Start in Telegram -->
      <div v-if="pending" class="rounded-xl bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-400/20 p-3 flex flex-col sm:flex-row items-center gap-4">
        <div class="bg-white p-2 rounded-xl shrink-0"><QrcodeVue :value="pending.url" :size="120" level="M" /></div>
        <div class="text-sm text-slate-700 dark:text-slate-200 space-y-1.5">
          <p class="font-bold">{{ t('members.notify.step1') }}</p>
          <p>{{ t('members.notify.step2') }}</p>
          <a :href="pending.url" target="_blank" rel="noopener" class="inline-block mt-1 px-3 py-1.5 rounded-lg bg-sky-500 text-white text-xs font-bold">{{ t('members.notify.openTelegram') }}</a>
          <p class="text-xs text-slate-400 flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-sky-500 animate-pulse"></span>{{ t('members.notify.waiting') }}</p>
        </div>
      </div>

      <div class="flex flex-wrap gap-2">
        <button v-if="!status.linked" type="button" :disabled="busy || !status.enabled" @click="connect"
          class="px-4 h-10 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-bold disabled:opacity-50 cursor-pointer">
          {{ pending ? t('members.notify.newLink') : t('members.notify.connect') }}
        </button>
        <template v-else>
          <label class="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 mr-auto">
            <input type="checkbox" class="w-4 h-4 accent-sky-500" :checked="prefs.telegram_notifications !== false" @change="setPref('telegram_notifications', $event.target.checked)" />
            {{ t('members.notify.receive') }}
          </label>
          <button type="button" :disabled="busy" @click="disconnect" class="px-3 h-9 rounded-lg border border-slate-300 dark:border-white/10 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer">{{ t('members.notify.disconnect') }}</button>
        </template>
      </div>
    </div>

    <!-- E-mail -->
    <div class="rounded-2xl border border-slate-200 dark:border-white/10 p-4 flex items-center gap-3">
      <span class="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0">@</span>
      <div class="flex-1 min-w-0">
        <p class="font-bold text-slate-800 dark:text-white">{{ t('members.notify.email') }}</p>
        <p class="text-xs text-slate-500 dark:text-slate-400 truncate">{{ authStore.user?.email || t('members.notify.noEmail') }}<span v-if="!status.email_ready"> · {{ t('members.notify.emailOff') }}</span></p>
      </div>
      <input type="checkbox" class="w-4 h-4 accent-rose-500" :disabled="!authStore.user?.email" :checked="prefs.email_notifications !== false" @change="setPref('email_notifications', $event.target.checked)" />
    </div>

    <button type="button" :disabled="busy || (!status.linked && !status.email_ready)" @click="sendTest"
      class="w-full h-11 rounded-xl border border-emerald-600 text-emerald-700 dark:text-emerald-300 text-sm font-bold hover:bg-emerald-50 dark:hover:bg-emerald-500/10 disabled:opacity-40 cursor-pointer">
      🔔 {{ t('members.notify.test') }}
    </button>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from 'vue-toastification'
import QrcodeVue from 'qrcode.vue'
import apiClient from '@/api/axios'
import { useAuthStore } from '@/features/auth/store/authStore'

const { t } = useI18n()
const toast = useToast()
const authStore = useAuthStore()

const status = ref({ enabled: false, linked: false, email_ready: false })
const prefs = ref({})
const pending = ref(null)
const busy = ref(false)
let poll = null

async function loadStatus() {
  try {
    status.value = (await apiClient.get('/auth/telegram')).data
    if (status.value.linked && pending.value) {
      pending.value = null
      stopPoll()
      toast.success(t('members.notify.linkedOk'))
    }
  } catch { /* keep last */ }
}

async function connect() {
  busy.value = true
  try {
    const { data } = await apiClient.post('/auth/telegram/link')
    pending.value = data
    window.open(data.url, '_blank', 'noopener')
    stopPoll()
    let left = 15 * 60 / 3
    poll = setInterval(() => { if (--left <= 0) { stopPoll(); pending.value = null } else loadStatus() }, 3000)
  } catch (e) {
    toast.error(e.response?.data?.message || t('common.messages.unexpectedError'))
  } finally {
    busy.value = false
  }
}

async function disconnect() {
  if (!window.confirm(t('members.notify.disconnectConfirm'))) return
  busy.value = true
  try {
    await apiClient.delete('/auth/telegram')
    await loadStatus()
  } finally {
    busy.value = false
  }
}

async function setPref(key, value) {
  prefs.value = { ...prefs.value, [key]: value }
  try {
    await apiClient.put('/auth/profile/preferences', { [key]: value })
  } catch {
    toast.error(t('common.messages.unexpectedError'))
  }
}

async function sendTest() {
  busy.value = true
  try {
    const { data } = await apiClient.post('/auth/notify-test')
    const parts = []
    if (data.telegram !== null) parts.push('Telegram ' + (data.telegram ? '✅' : '❌'))
    if (data.email !== null) parts.push('Email ' + (data.email ? '✅' : '❌'))
    parts.length ? toast.info(parts.join(' · ')) : toast.warning(t('members.notify.nothingToSend'))
  } catch (e) {
    toast.error(e.response?.data?.message || t('common.messages.unexpectedError'))
  } finally {
    busy.value = false
  }
}

function stopPoll() {
  if (poll) clearInterval(poll)
  poll = null
}

onMounted(async () => {
  loadStatus()
  try { prefs.value = (await apiClient.get('/auth/profile/preferences')).data || {} } catch { /* defaults */ }
})
onBeforeUnmount(stopPoll)
</script>
