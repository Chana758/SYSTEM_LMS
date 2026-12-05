<template>
  <Teleport to="body">
    <!-- Bottom sheet on phones, centered dialog from sm up -->
    <div
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 dark:bg-black/60 backdrop-blur-xs sm:p-4"
      @click.self="emit('cancel')"
    >
      <div class="w-full sm:max-w-sm max-h-[92dvh] overflow-y-auto overscroll-contain space-y-5 rounded-t-3xl sm:rounded-2xl border-2 border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 p-5 sm:p-6 md:p-8 pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] sm:pb-6 md:pb-8 shadow-xl dark:shadow-black/50">
        <!-- Header: who + what -->
        <div class="flex items-center gap-3">
          <div class="w-12 h-12 flex-shrink-0 bg-emerald-50 dark:bg-emerald-500/15 border-2 border-emerald-200 dark:border-emerald-400/25 rounded-xl flex items-center justify-center shadow-2xs">
            <BanknotesIcon class="w-6 h-6 text-emerald-600 dark:text-emerald-300" />
          </div>
          <div class="min-w-0">
            <h2 class="text-lg font-black text-slate-900 dark:text-white tracking-tight">{{ t('fines.confirmPayment') }}</h2>
            <p class="truncate text-xs font-bold text-slate-500 dark:text-slate-400">
              {{ memberName || '—' }}<span v-if="bookTitle"> · {{ bookTitle }}</span>
            </p>
          </div>
        </div>

        <!-- Big amount -->
        <div class="rounded-xl border-2 border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 p-4 text-center">
          <p class="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">{{ t('fines.amountDue') }}</p>
          <p class="mt-1 text-4xl font-black leading-none text-slate-900 dark:text-white">{{ amount }}</p>
          <p v-if="partial && partValid" class="mt-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            {{ t('fines.part.payNow', { amount: formatMoney(part) }) }} · {{ t('fines.part.left', { amount: formatMoney(owed - part) }) }}
          </p>
        </div>

        <!-- 05/12: pay part now (cash or KHQR); the rest stays an unpaid fine -->
        <div class="rounded-xl border border-slate-200 dark:border-white/10 p-3 space-y-2">
          <label class="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
            <input v-model="partial" type="checkbox" class="w-4 h-4 accent-emerald-600" />
            {{ t('fines.part.toggle') }}
          </label>
          <div v-if="partial" class="space-y-1.5">
            <div class="flex items-center gap-2">
              <input v-model.number="part" type="number" min="100" :max="owed - 100" step="100" inputmode="numeric"
                class="flex-1 min-w-0 h-11 rounded-xl border-2 border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 text-lg font-black text-right outline-none focus:border-emerald-600" />
              <span class="text-sm font-black text-slate-500">៛</span>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <button v-for="q in quick" :key="q" type="button" @click="part = q"
                class="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5">{{ formatMoney(q) }}</button>
            </div>
            <p v-if="!partValid" class="text-[11px] font-bold text-rose-600">{{ t('fines.part.rule', { max: formatMoney(owed - 100) }) }}</p>
          </div>
        </div>

        <!-- Payment method: tap to choose (Cash is preselected) -->
        <div class="space-y-1.5">
          <p class="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">{{ t('fines.paymentMethod') }}</p>
          <div class="grid grid-cols-2 gap-2">
            <button
              v-for="m in methods"
              :key="m.value"
              type="button"
              @click="method = m.value"
              class="rounded-xl border-2 px-3 py-3 sm:py-2.5 text-xs font-extrabold transition-colors cursor-pointer"
              :class="method === m.value
                ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-400 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-white/5'"
            >
              {{ t(m.key) }}
            </button>
          </div>
        </div>

        <!-- KHQR: which currency the QR will charge -->
        <div v-if="method === 'khqr'" class="space-y-1.5">
          <p class="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">{{ t('fines.khqr.chargeIn') }}</p>
          <div class="grid grid-cols-2 gap-2">
            <button v-for="c in ['KHR', 'USD']" :key="c" type="button" @click="khqrCurrency = c"
              class="rounded-xl border-2 px-3 py-3 sm:py-2.5 text-xs font-extrabold transition-colors cursor-pointer"
              :class="khqrCurrency === c
                ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-400 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'border-slate-300 bg-white text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300'">
              {{ c === 'KHR' ? t('fines.khqr.payInKhr') : t('fines.khqr.payInUsd') }}
            </button>
          </div>
        </div>

        <!-- Cash: how much ៛ / $ was handed over, change in ៛ -->
        <CashInput v-if="method === 'cash'" v-model="cash" :amount-khr="chargeNow" />

        <!-- Server error (e.g. already paid) -->
        <p v-if="error" class="text-xs font-bold text-rose-500 dark:text-rose-400">{{ error }}</p>

        <div class="flex gap-3 pt-1">
          <button
            type="button"
            :disabled="processing"
            @click="emit('cancel')"
            class="flex-1 border-2 border-slate-300 dark:border-white/15 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 py-3 sm:py-2.5 rounded-xl text-xs font-extrabold transition-colors shadow-2xs disabled:opacity-50"
          >
            {{ t('fines.cancel') }}
          </button>
          <button
            type="button"
            :disabled="processing || (method === 'cash' && !cash.valid) || (partial && !partValid)"
            @click="method === 'khqr' ? emit('khqr', khqrCurrency, partAmount) : emit('confirm', method, { ...cash, amount: partAmount })"
            class="flex-1 bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 text-white py-3 sm:py-2.5 rounded-xl text-xs font-extrabold disabled:opacity-50 transition-colors shadow-sm"
          >
            {{ processing ? t('fines.processing') : t('fines.confirmPaymentBtn') }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import { BanknotesIcon } from '@heroicons/vue/24/outline'
import { formatMoney } from '@/utils/currencyHelper'
import CashInput from './CashInput.vue'
import { useCurrencyStore } from '@/stores/currencyStore'

const { t } = useI18n()

const props = defineProps({
  fine: { type: Object, required: true },
  processing: { type: Boolean, default: false },
  error: { type: String, default: '' },
})
const emit = defineEmits(['confirm', 'cancel', 'khqr'])

// FIN2: in Cambodia the desk takes cash, or the member scans a KHQR
const methods = [
  { value: 'cash', key: 'fines.methodCash' },
  { value: 'khqr', key: 'fines.methodKhqr' },
]

const method = ref('cash')
const cash = ref({ received_khr: 0, received_usd: 0, change_in: 'KHR', valid: true })
const khqrCurrency = ref(useCurrencyStore().currency)

const amount = computed(() => formatMoney(props.fine.amount))

// Part payment: whole Riel, at least 100៛, and something must be left (else it is a full payment)
const owed = computed(() => Number(props.fine.amount) || 0)
const partial = ref(false)
const part = ref(Math.max(100, Math.round(owed.value / 2 / 100) * 100))
const partValid = computed(() => Number.isInteger(part.value) && part.value >= 100 && part.value <= owed.value - 100)
const partAmount = computed(() => (partial.value && partValid.value ? part.value : null))
const chargeNow = computed(() => partAmount.value ?? owed.value)
const quick = computed(() => [1000, 2000, 5000, 10000].filter((q) => q <= owed.value - 100))
const memberName = computed(() => props.fine.borrow?.member?.user?.name || '')
const bookTitle = computed(() => props.fine.borrow?.book_copy?.book?.title || '')

// Esc closes the dialog.
function onKey(e) {
  if (e.key === 'Escape' && !props.processing) emit('cancel')
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>