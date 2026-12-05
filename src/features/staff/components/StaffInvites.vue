<template>
  <!-- 05/12: invite a librarian with a one-time link; they set their own e-mail and password -->
  <div class="bg-white dark:bg-slate-800/50 rounded-3xl border border-slate-300 dark:border-white/10 p-4 sm:p-6 shadow-sm space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-lg font-black text-slate-900 dark:text-white">📨 {{ t('staff.invite.title') }}</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{{ t('staff.invite.subtitle') }}</p>
      </div>
    </div>

    <form @submit.prevent="create" class="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <label class="block">
        <span :class="label">{{ t('staff.invite.name') }}</span>
        <input v-model.trim="form.name" required maxlength="100" :placeholder="t('staff.invite.namePlaceholder')" :class="input" />
      </label>
      <label class="block">
        <span :class="label">{{ t('staff.invite.position') }}</span>
        <input v-model.trim="form.position" maxlength="100" :placeholder="t('staff.invite.positionPlaceholder')" :class="input" />
      </label>
      <button type="submit" :disabled="busy || !form.name" class="h-10 px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-50 cursor-pointer">
        {{ t('staff.invite.create') }}
      </button>
    </form>
    <p v-if="error" class="text-xs font-bold text-rose-600">{{ error }}</p>

    <!-- The new link (shown once: only its hash is stored) -->
    <div v-if="fresh" class="rounded-2xl border border-emerald-300 dark:border-emerald-400/30 bg-emerald-50 dark:bg-emerald-500/10 p-4 flex flex-col sm:flex-row gap-4 items-center">
      <img :src="fresh.qr" alt="" class="w-36 h-36 rounded-xl bg-white p-2 border border-slate-200" />
      <div class="flex-1 min-w-0 space-y-2">
        <p class="text-sm font-black text-emerald-900 dark:text-emerald-100">{{ t('staff.invite.readyFor', { name: fresh.name }) }}</p>
        <p class="text-[11px] font-mono break-all text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 rounded-lg px-2 py-1.5 border border-slate-200 dark:border-white/10">{{ fresh.url }}</p>
        <div class="flex flex-wrap gap-2">
          <button type="button" @click="copy" class="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-bold cursor-pointer">{{ copied ? '✓ ' + t('staff.invite.copied') : t('staff.invite.copy') }}</button>
          <button type="button" @click="fresh = null" class="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">{{ t('staff.invite.done') }}</button>
        </div>
        <p class="text-[11px] text-emerald-800/80 dark:text-emerald-200/80">{{ t('staff.invite.onceOnly') }}</p>
      </div>
    </div>

    <!-- Recent invites -->
    <div v-if="invites.length" class="divide-y divide-slate-100 dark:divide-white/10">
      <div v-for="i in invites" :key="i.id" class="py-2.5 flex flex-wrap items-center gap-3 text-sm">
        <span class="font-bold text-slate-900 dark:text-white">{{ i.name }}</span>
        <span v-if="i.position" class="text-xs text-slate-500">{{ i.position }}</span>
        <span class="px-2 py-0.5 rounded-full text-[10px] font-black" :class="stateClass[i.state]">{{ t('staff.invite.state.' + i.state) }}</span>
        <span v-if="i.user" class="text-xs text-slate-500">→ {{ i.user.email }}</span>
        <span class="text-[11px] text-slate-400 ml-auto">{{ i.state === 'pending' ? t('staff.invite.until', { date: when(i.expires_at) }) : when(i.used_at || i.expires_at) }}</span>
        <button v-if="i.state !== 'used'" type="button" @click="cancel(i)" class="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer">{{ t('staff.invite.cancel') }}</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import QRCode from 'qrcode'
import apiClient from '@/api/axios'

const emit = defineEmits(['changed'])
const { t } = useI18n()

const label = 'block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1'
const input = 'w-full h-10 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 text-sm outline-none focus:border-emerald-600'
const stateClass = {
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  used: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  expired: 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300',
}

/* global __DEV_LAN_IP__ */
// The link must open on the new librarian's phone or laptop, so not "localhost" when possible
const isLocalhost = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname)
const devLanIp = typeof __DEV_LAN_IP__ !== 'undefined' ? __DEV_LAN_IP__ : ''
const base = (import.meta.env.VITE_PUBLIC_URL && !/localhost/.test(import.meta.env.VITE_PUBLIC_URL)
  ? import.meta.env.VITE_PUBLIC_URL
  : isLocalhost && devLanIp ? `${window.location.protocol}//${devLanIp}${window.location.port ? ':' + window.location.port : ''}` : window.location.origin
).replace(/\/$/, '')

const form = reactive({ name: '', position: '' })
const invites = ref([])
const fresh = ref(null)
const busy = ref(false)
const error = ref('')
const copied = ref(false)

const when = (d) => (d ? new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '')

async function load() {
  try {
    const { data } = await apiClient.get('/staff-invites')
    invites.value = data
  } catch {
    invites.value = []
  }
}

async function create() {
  busy.value = true
  error.value = ''
  try {
    const { data } = await apiClient.post('/staff-invites', { ...form })
    const url = base + data.path
    fresh.value = { name: data.invite.name, url, qr: await QRCode.toDataURL(url, { width: 300, margin: 1 }) }
    form.name = ''
    form.position = ''
    copied.value = false
    load()
  } catch (e) {
    const d = e.response?.data
    error.value = (d?.errors && Object.values(d.errors)[0]?.[0]) || d?.message || 'Error'
  } finally {
    busy.value = false
  }
}

async function copy() {
  try {
    await navigator.clipboard.writeText(fresh.value.url)
    copied.value = true
  } catch {
    // the link is visible: copy it by hand
  }
}

async function cancel(i) {
  try {
    await apiClient.delete(`/staff-invites/${i.id}`)
    load()
    emit('changed')
  } catch (e) {
    error.value = e.response?.data?.message || 'Error'
  }
}

onMounted(load)
</script>
