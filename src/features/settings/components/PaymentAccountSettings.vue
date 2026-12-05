<template>
  <!-- 05/12 (Sam): where KHQR money goes (៛ account / $ account). Change it here by scanning or
       pasting the bank app's "My KHQR" — no .env edit, no restart. Admin only. -->
  <div>
    <h2 class="text-lg font-bold text-gray-800 dark:text-white mb-1">{{ t('fines.accounts.title') }}</h2>
    <p class="text-sm text-gray-400 dark:text-slate-400 mb-5">{{ t('fines.accounts.subtitle') }}</p>

    <div v-if="!info" class="py-8"><div class="w-7 h-7 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div></div>

    <template v-else>
      <!-- Status line -->
      <div class="flex flex-wrap gap-2 mb-4 text-[11px] font-bold">
        <span class="px-2.5 py-1 rounded-full" :class="info.driver === 'bakong' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200' : 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200'">
          {{ info.driver === 'bakong' ? t('fines.accounts.live') : t('fines.accounts.test', { d: info.driver }) }}
        </span>
        <span class="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200">{{ t('fines.accounts.offers') }}: {{ info.offers.join(' + ') }}</span>
        <span v-if="info.token_days_left !== null" class="px-2.5 py-1 rounded-full"
          :class="info.token_days_left <= 15 ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-200' : 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200'">
          {{ t('fines.accounts.token', { n: info.token_days_left }) }}
        </span>
      </div>

      <!-- One card per currency -->
      <div class="grid sm:grid-cols-2 gap-3">
        <div v-for="cur in ['KHR', 'USD']" :key="cur" class="rounded-2xl border p-4 space-y-2"
          :class="acc(cur).set ? 'border-emerald-200 dark:border-emerald-400/25' : 'border-dashed border-slate-300 dark:border-white/15'">
          <div class="flex items-center justify-between gap-2">
            <p class="text-sm font-black text-slate-900 dark:text-white">{{ cur === 'KHR' ? '៛ ' + t('fines.accounts.khr') : '$ ' + t('fines.accounts.usd') }}</p>
            <span v-if="acc(cur).set" class="px-2 py-0.5 rounded-full text-[10px] font-black"
              :class="acc(cur).source === 'settings' ? 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-200' : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'">
              {{ acc(cur).source === 'settings' ? t('fines.accounts.fromSettings') : '.env' }}
            </span>
          </div>

          <div v-if="acc(cur).set" class="text-xs space-y-0.5">
            <p class="font-bold text-slate-800 dark:text-slate-100">{{ acc(cur).name }}</p>
            <p class="text-slate-500 dark:text-slate-400">{{ acc(cur).bank || acc(cur).bakong }} · {{ acc(cur).account }}</p>
            <p v-if="acc(cur).mobile" class="text-slate-500 dark:text-slate-400">📱 {{ acc(cur).mobile }}</p>
          </div>
          <p v-else class="text-xs text-slate-400">{{ cur === 'USD' ? t('fines.accounts.noneUsd') : t('fines.accounts.noneKhr') }}</p>

          <div class="flex gap-2 pt-1">
            <button type="button" @click="openEdit(cur)" class="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer">
              {{ acc(cur).set ? t('fines.accounts.change') : t('fines.accounts.add') }}
            </button>
            <button v-if="acc(cur).source === 'settings'" type="button" @click="remove(cur)"
              class="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
              {{ t('fines.accounts.useEnv') }}
            </button>
          </div>
        </div>
      </div>

      <!-- Change panel: scan a screenshot of "My KHQR", or paste its text -->
      <form v-if="edit.cur" @submit.prevent="save" class="mt-4 rounded-2xl border border-violet-300 dark:border-violet-400/30 p-4 space-y-3">
        <p class="text-sm font-black text-slate-900 dark:text-white">{{ edit.cur === 'KHR' ? '៛' : '$' }} {{ t('fines.accounts.changeTitle') }}</p>
        <ol class="text-xs text-slate-500 dark:text-slate-400 list-decimal list-inside space-y-0.5">
          <li>{{ t('fines.accounts.step1', { cur: edit.cur === 'KHR' ? t('fines.accounts.khr') : t('fines.accounts.usd') }) }}</li>
          <li>{{ t('fines.accounts.step2') }}</li>
          <li>{{ t('fines.accounts.step3') }}</li>
        </ol>
        <label class="flex items-center justify-center gap-2 h-11 rounded-xl border-2 border-dashed border-slate-300 dark:border-white/15 text-sm font-bold text-slate-700 dark:text-slate-200 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
          📷 {{ t('fines.accounts.upload') }}
          <input type="file" accept="image/*" class="hidden" @change="readImage" />
        </label>
        <textarea v-model.trim="edit.text" rows="3" :placeholder="t('fines.accounts.paste')"
          class="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2 text-[11px] font-mono outline-none focus:border-emerald-600"></textarea>
        <p v-if="edit.error" class="text-xs font-semibold text-rose-600">{{ edit.error }}</p>
        <p class="text-[11px] text-amber-700 dark:text-amber-300">⚠️ {{ t('fines.accounts.warn') }}</p>
        <div class="flex gap-2 justify-end">
          <button type="button" @click="edit.cur = ''" class="px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-bold cursor-pointer">{{ t('fines.accounts.cancel') }}</button>
          <button type="submit" :disabled="edit.busy || !edit.text" class="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer">{{ t('auth.settings.save') }}</button>
        </div>
      </form>

      <!-- Other money rules, and where to change them -->
      <div class="mt-5 pt-4 border-t border-gray-100 dark:border-white/5 space-y-3">
        <div class="flex items-center justify-between gap-3">
          <span class="text-sm font-medium text-gray-700 dark:text-slate-300">{{ t('fines.accounts.waive') }}</span>
          <div class="flex items-center gap-2">
            <input v-model.number="waive" type="number" min="0" step="500" class="w-28 h-10 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-slate-900 text-gray-900 dark:text-white px-3 text-sm text-right outline-none focus:border-green-600" />
            <span class="text-sm font-bold text-gray-500">៛</span>
            <button type="button" @click="saveWaive" class="px-3 h-10 rounded-xl bg-green-700 text-white text-xs font-bold cursor-pointer">{{ t('auth.settings.save') }}</button>
          </div>
        </div>
        <p class="text-xs text-gray-400 dark:text-slate-500">
          {{ t('fines.accounts.moreRules') }}
          <router-link :to="{ name: 'settings.membership-types' }" class="font-bold text-emerald-700 dark:text-emerald-300 underline">{{ t('fines.accounts.typesLink') }}</router-link>
        </p>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from 'vue-toastification'
import { BrowserQRCodeReader } from '@zxing/browser'
import apiClient from '@/api/axios'
import { useCurrencyStore } from '@/stores/currencyStore'

const { t } = useI18n()
const toast = useToast()
const currencyStore = useCurrencyStore()

const info = ref(null)
const waive = ref(5000)
const edit = reactive({ cur: '', text: '', error: '', busy: false })
const acc = (cur) => info.value?.[cur.toLowerCase()] || { set: false }

async function load() {
  const { data } = await apiClient.get('/payment-accounts')
  info.value = data
  waive.value = data.waive_limit
}

function openEdit(cur) {
  Object.assign(edit, { cur, text: '', error: '', busy: false })
}

// A screenshot of "My KHQR": read the QR in the browser (the picture is never uploaded)
async function readImage(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  const url = URL.createObjectURL(file)
  try {
    const result = await new BrowserQRCodeReader().decodeFromImageUrl(url)
    edit.text = result.getText()
    edit.error = ''
  } catch {
    edit.error = t('fines.accounts.noQrInImage')
  } finally {
    URL.revokeObjectURL(url)
  }
}

async function save() {
  edit.busy = true
  edit.error = ''
  try {
    const { data } = await apiClient.put('/payment-accounts', { currency: edit.cur, qr_text: edit.text })
    info.value = data
    edit.cur = ''
    toast.success(data.message)
    currencyStore.loadConfig() // the pay screen's ៛ / $ choices follow at once
  } catch (err) {
    const d = err.response?.data
    edit.error = (d?.errors && Object.values(d.errors)[0]?.[0]) || d?.message || t('fines.accounts.error')
  } finally {
    edit.busy = false
  }
}

async function remove(cur) {
  if (!window.confirm(t('fines.accounts.removeConfirm'))) return
  const { data } = await apiClient.delete(`/payment-accounts/${cur}`)
  info.value = data
  toast.success(data.message)
  currencyStore.loadConfig()
}

async function saveWaive() {
  try {
    const { data } = await apiClient.put('/payment-accounts/waive-limit', { amount: Number(waive.value) || 0 })
    waive.value = data.waive_limit
    toast.success(data.message)
  } catch (err) {
    toast.error(err.response?.data?.message || t('fines.accounts.error'))
  }
}

onMounted(load)
</script>
