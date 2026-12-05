<template>
  <!-- 05/12 (Sam): how much each problem costs. Used when a book comes back damaged/lost and
       when staff add a fine by hand. Overdue (per day) is set per membership type. -->
  <div>
    <h2 class="text-lg font-bold text-gray-800 dark:text-white mb-1">{{ t('fines.rules.title') }}</h2>
    <p class="text-sm text-gray-400 dark:text-slate-400 mb-5">{{ t('fines.rules.subtitle') }}</p>

    <div v-if="!form" class="py-8"><div class="w-7 h-7 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div></div>

    <form v-else @submit.prevent="save" class="space-y-4">
      <!-- Overdue: per day, one amount per membership type (same value as on Membership types) -->
      <div class="py-2 border-b border-gray-100 dark:border-white/5 space-y-2">
        <p class="text-sm font-medium text-gray-700 dark:text-slate-300">⏰ {{ t('fines.reasonOverdue') }} <span class="text-xs font-normal text-gray-400">· {{ t('fines.rules.perDay') }}</span></p>
        <div v-for="o in form.overdue" :key="o.code" class="flex items-center justify-between gap-4">
          <span class="text-xs text-gray-500">{{ o.label || o.code }}<span v-if="!o.is_active" class="ml-1 text-gray-400">({{ t('fines.rules.inactive') }})</span></span>
          <div class="flex items-center gap-2"><input v-model.number="o.fine_per_day" type="number" min="0" step="100" :class="num" /><span :class="unit">៛/{{ t('fines.rules.day') }}</span></div>
        </div>
      </div>

      <div class="flex items-center justify-between gap-4 py-2 border-b border-gray-100 dark:border-white/5">
        <p class="text-sm font-medium text-gray-700 dark:text-slate-300">📕 {{ t('fines.reasonDamaged') }}</p>
        <div class="flex items-center gap-2"><input v-model.number="form.damaged" type="number" min="100" step="100" :class="num" /><span :class="unit">៛</span></div>
      </div>

      <div class="py-2 border-b border-gray-100 dark:border-white/5 space-y-2">
        <p class="text-sm font-medium text-gray-700 dark:text-slate-300">❓ {{ t('fines.reasonLost') }}</p>
        <label class="flex items-center gap-2 text-xs text-gray-600 dark:text-slate-300 cursor-pointer">
          <input v-model="form.lost_use_price" type="checkbox" class="w-4 h-4 accent-emerald-600" /> {{ t('fines.rules.usePrice') }}
        </label>
        <div class="flex items-center justify-between gap-4">
          <span class="text-xs text-gray-500">{{ form.lost_use_price ? t('fines.rules.noPrice') : t('fines.rules.lostAmount') }}</span>
          <div class="flex items-center gap-2"><input v-model.number="form.lost_default" type="number" min="100" step="100" :class="num" /><span :class="unit">៛</span></div>
        </div>
        <div class="flex items-center justify-between gap-4">
          <span class="text-xs text-gray-500">{{ t('fines.rules.processing') }}</span>
          <div class="flex items-center gap-2"><input v-model.number="form.lost_fee" type="number" min="0" step="100" :class="num" /><span :class="unit">៛</span></div>
        </div>
      </div>

      <!-- The library's own list -->
      <div class="space-y-2">
        <p class="text-sm font-medium text-gray-700 dark:text-slate-300">📋 {{ t('fines.rules.others') }}</p>
        <div v-for="(o, i) in form.others" :key="i" class="flex items-center gap-2">
          <input v-model.trim="o.label" maxlength="120" :placeholder="t('fines.rules.labelPh')" required
            class="flex-1 min-w-0 h-10 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-slate-900 text-gray-900 dark:text-white px-3 text-sm outline-none focus:border-green-600" />
          <input v-model.number="o.amount" type="number" min="100" step="100" required :class="num" /><span :class="unit">៛</span>
          <button type="button" @click="form.others.splice(i, 1)" class="w-9 h-9 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer" :aria-label="t('fines.rules.remove')">✕</button>
        </div>
        <button type="button" @click="form.others.push({ label: '', amount: 1000 })" class="text-xs font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer">+ {{ t('fines.rules.add') }}</button>
      </div>

      <p v-if="error" class="text-xs font-semibold text-rose-600">{{ error }}</p>
      <button type="submit" :disabled="busy"
        class="w-full sm:w-auto px-5 py-3 sm:py-2.5 bg-green-700 hover:bg-green-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-semibold rounded-xl transition disabled:opacity-50 cursor-pointer">
        {{ t('auth.settings.save') }}
      </button>
    </form>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from 'vue-toastification'
import apiClient from '@/api/axios'

const { t } = useI18n()
const toast = useToast()
const form = ref(null)
const busy = ref(false)
const error = ref('')
const num = 'w-28 h-10 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-slate-900 text-gray-900 dark:text-white px-3 text-sm text-right outline-none focus:border-green-600'
const unit = 'text-sm font-bold text-gray-500'

async function load() {
  const { data } = await apiClient.get('/fine-rules')
  form.value = { ...data, others: (data.others || []).map((o) => ({ ...o })), overdue: (data.overdue || []).map((o) => ({ ...o })) }
}

async function save() {
  busy.value = true
  error.value = ''
  try {
    const { data } = await apiClient.put('/fine-rules', form.value)
    form.value = { ...data.rules, others: data.rules.others.map((o) => ({ ...o })), overdue: (data.rules.overdue || []).map((o) => ({ ...o })) }
    toast.success(data.message)
  } catch (e) {
    const d = e.response?.data
    error.value = (d?.errors && Object.values(d.errors)[0]?.[0]) || d?.message || 'Error'
  } finally {
    busy.value = false
  }
}

onMounted(load)
</script>
