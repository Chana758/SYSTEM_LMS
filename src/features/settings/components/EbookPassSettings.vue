<template>
  <!-- B8.3 (admin): e-book pass prices and "verified students and teachers read free" -->
  <div>
    <h2 class="text-lg font-bold text-gray-800 dark:text-white mb-1">🎫 {{ t('digitalLibrary.passSettings.title') }}</h2>
    <p class="text-sm text-gray-400 dark:text-slate-400 mb-5">{{ t('digitalLibrary.passSettings.subtitle') }}</p>

    <div v-if="state === 'loading'" class="py-8"><div class="w-7 h-7 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div></div>
    <p v-else-if="state === 'error'" class="text-sm font-semibold text-rose-600">{{ t('digitalLibrary.pass.loadFailed') }}</p>

    <div v-else class="space-y-5">
      <div class="py-2 border-b border-gray-100 dark:border-white/5">
        <ToggleSwitch
          :model-value="schoolFree"
          :label="t('digitalLibrary.passSettings.schoolFree')"
          :hint="t('digitalLibrary.passSettings.schoolFreeHint')"
          @update:model-value="saveSchoolFree"
        />
      </div>

      <form @submit.prevent="savePlans" class="space-y-3">
        <div class="grid grid-cols-[1fr_auto_auto_auto] items-center gap-x-3 gap-y-2 text-xs">
          <span class="font-black uppercase tracking-wider text-gray-400">{{ t('digitalLibrary.passSettings.plan') }}</span>
          <span class="font-black uppercase tracking-wider text-gray-400 text-right">{{ t('digitalLibrary.passSettings.publicPrice') }}</span>
          <span class="font-black uppercase tracking-wider text-gray-400 text-right">{{ t('digitalLibrary.passSettings.schoolPrice') }}</span>
          <span class="font-black uppercase tracking-wider text-gray-400 text-center">{{ t('digitalLibrary.passSettings.onSale') }}</span>

          <template v-for="p in plans" :key="p.id">
            <span class="text-sm font-medium text-gray-700 dark:text-slate-300">{{ t('digitalLibrary.pass.months', { n: p.months }) }}</span>
            <div class="flex items-center gap-1 justify-end"><input v-model.number="p.price_public_khr" type="number" min="100" step="100" required :class="num" /><span :class="unit">៛</span></div>
            <div class="flex items-center gap-1 justify-end"><input v-model.number="p.price_school_khr" type="number" min="100" step="100" required :class="num" /><span :class="unit">៛</span></div>
            <input v-model="p.is_active" type="checkbox" class="w-4 h-4 accent-emerald-600 justify-self-center" :aria-label="t('digitalLibrary.passSettings.onSale')" />
          </template>
        </div>

        <p class="text-xs text-gray-400 dark:text-slate-500">{{ t('digitalLibrary.passSettings.priceRule') }}</p>
        <p v-if="error" class="text-xs font-semibold text-rose-600">{{ error }}</p>
        <button type="submit" :disabled="busy"
          class="w-full sm:w-auto px-5 py-3 sm:py-2.5 bg-green-700 hover:bg-green-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-semibold rounded-xl transition disabled:opacity-50 cursor-pointer">
          {{ t('auth.settings.save') }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from 'vue-toastification'
import ToggleSwitch from './ToggleSwitch.vue'
import { ebookService } from '@/features/digital-library/services/ebookService'

const { t } = useI18n()
const toast = useToast()

const state = ref('loading') // loading | ready | error
const plans = ref([])
const schoolFree = ref(true)
const busy = ref(false)
const error = ref('')
const num = 'w-24 h-10 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-slate-900 text-gray-900 dark:text-white px-3 text-sm text-right outline-none focus:border-green-600'
const unit = 'text-sm font-bold text-gray-500'

const firstError = (e) => {
  const d = e.response?.data
  return (d?.errors && Object.values(d.errors)[0]?.[0]) || d?.message || t('digitalLibrary.pass.loadFailed')
}

async function load() {
  state.value = 'loading'
  try {
    const { data } = await ebookService.getPassPlans() // admin: every plan with both prices
    plans.value = (data.plans || []).map((p) => ({ ...p }))
    schoolFree.value = !!data.ebook_school_free
    state.value = 'ready'
  } catch {
    state.value = 'error'
  }
}

// Whole Riel, at least 100 (KHQR cannot charge less); the server checks again
const validPrice = (v) => Number.isInteger(v) && v >= 100 && v <= 10000000

async function savePlans() {
  error.value = ''
  if (plans.value.some((p) => !validPrice(p.price_public_khr) || !validPrice(p.price_school_khr))) {
    error.value = t('digitalLibrary.passSettings.priceRule')
    return
  }
  busy.value = true
  try {
    for (const p of plans.value) {
      await ebookService.updatePassPlan(p.id, {
        price_public_khr: p.price_public_khr,
        price_school_khr: p.price_school_khr,
        is_active: !!p.is_active,
      })
    }
    toast.success(t('digitalLibrary.passSettings.saved'))
    await load()
  } catch (e) {
    error.value = firstError(e)
  } finally {
    busy.value = false
  }
}

async function saveSchoolFree(value) {
  const before = schoolFree.value
  schoolFree.value = value
  try {
    const { data } = await ebookService.updatePassSettings({ ebook_school_free: value })
    schoolFree.value = !!data.ebook_school_free
    toast.success(data.message)
  } catch (e) {
    schoolFree.value = before
    toast.error(firstError(e))
  }
}

onMounted(load)
</script>
