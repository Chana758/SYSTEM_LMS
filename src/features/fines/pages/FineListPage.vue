<template>
  <div class="space-y-5 sm:space-y-6 pb-12">
    <!-- Header Banner -->
    <div class="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-300 dark:border-white/10 p-4 sm:p-6 shadow-md dark:shadow-black/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 transition-colors">
      <div class="flex items-center gap-3 sm:gap-4 min-w-0">
        <div class="w-12 h-12 bg-emerald-50 dark:bg-emerald-500/15 border-2 border-emerald-200 dark:border-emerald-400/25 rounded-xl flex items-center justify-center text-xl shadow-2xs flex-shrink-0">
          💰
        </div>
        <div class="min-w-0">
          <h1 class="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">{{ t('fines.pageTitle') }}</h1>
          <p class="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">{{ t('fines.pageSubtitle') }}</p>
        </div>
      </div>
      <div class="grid grid-cols-2 sm:flex sm:items-center gap-2.5">
        <!-- 05/12: cashier pop-up -->
        <button type="button" @click="cashier.open()"
          class="border-2 border-emerald-600 bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 px-3 sm:px-4 py-2.5 rounded-xl text-xs font-extrabold transition-colors shadow-2xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
        ><span>🧮</span> {{ t('fines.counter.open') }}</button>
        <!-- Opens the Fine Report in the Reports module. -->
        <router-link
          to="/reports/fine"
          class="border-2 border-slate-300 dark:border-white/15 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 px-3 sm:px-4 py-2.5 rounded-xl text-xs font-extrabold transition-colors shadow-2xs inline-flex items-center justify-center gap-1.5"
        >
          <span>📊</span> {{ t('fines.viewReport') }}
        </router-link>
        <router-link
          to="/fines/create"
          class="bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 text-white px-3 sm:px-4 py-2.5 rounded-xl text-xs font-extrabold transition-colors shadow-sm inline-flex items-center justify-center gap-1.5"
        >
          <span>+</span> {{ t('fines.addFine') }}
        </router-link>
      </div>
    </div>

    <!-- Summary Cards -->
    <FineSummaryCard :summary="store.summary" />

    <!-- Filters & Main Table Container Unified -->
    <div class="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-300 dark:border-white/10 p-4 sm:p-6 shadow-md dark:shadow-black/30 space-y-4 sm:space-y-6 transition-colors">
      <FineFilter v-model="store.filters" @change="store.fetchFines(1)" />
      <FineTable :fines="store.fines" :loading="store.loading" @pay="openPay" @waive="openWaive" @view="goDetail" />
    </div>

    <!-- Pagination -->
    <div class="flex flex-wrap justify-center gap-2 pt-2" v-if="store.pagination.last_page > 1">
      <button
        v-for="p in store.pagination.last_page" :key="p"
        @click="store.fetchFines(p)"
        class="w-9 h-9 sm:w-8 sm:h-8 rounded-xl text-xs font-bold transition-colors shadow-2xs cursor-pointer"
        :class="p === store.pagination.current_page
          ? 'bg-emerald-600 text-white'
          : 'bg-white dark:bg-slate-800/50 border-2 border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-white/5'"
      >
        {{ p }}
      </button>
    </div>

    <!-- Pay Modal (simpler: big amount, tap a method, one confirm) -->
    <PayFineModal
      v-if="payTarget"
      :fine="payTarget"
      :processing="paymentStore.processing"
      :error="paymentStore.errors.general || ''"
      @confirm="confirmPay"
      @khqr="openKhqr"
      @cancel="payTarget = null"
    />

    <!-- B5.2: member scans the KHQR shown on the desk screen -->
    <ReceiptModal v-if="receiptId" :payment-id="receiptId" @close="receiptId = null" />
    <PayKhqrModal v-if="khqrTarget" :fine="khqrTarget" :currency="khqrCurrency" @close="khqrTarget = null" @paid="refresh" />

    <!-- Waive Modal: bottom sheet on phones, centered dialog from sm up -->
    <Teleport to="body">
      <div v-if="waiveTarget" class="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center z-50 sm:p-4">
        <div class="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl border-2 border-slate-300 dark:border-white/10 p-5 sm:p-6 md:p-8 pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] sm:pb-6 md:pb-8 w-full sm:max-w-sm max-h-[92dvh] overflow-y-auto overscroll-contain shadow-xl dark:shadow-black/50 space-y-5">
          <div class="w-12 h-12 bg-amber-50 dark:bg-amber-500/15 border-2 border-amber-200 dark:border-amber-400/25 rounded-xl flex items-center justify-center shadow-2xs">
            <HandRaisedIcon class="w-6 h-6 text-amber-600 dark:text-amber-300" />
          </div>
          <div>
            <h2 class="text-lg font-black text-slate-900 dark:text-white tracking-tight">{{ t('fines.waiveFineTitle') }}</h2>
            <p class="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">{{ t('fines.amount') }}: <span class="font-extrabold text-slate-900 dark:text-white">{{ formatMoney(waiveTarget.amount) }}</span></p>
          </div>

          <div class="space-y-1.5">
            <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">{{ t('fines.reasonLabel') }}</label>
            <textarea
              v-model="waiveNotes"
              rows="3"
              :placeholder="t('fines.waiveReasonPlaceholder')"
              class="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-300 dark:border-white/10 rounded-xl p-3 text-base sm:text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:border-amber-500 focus:outline-hidden transition-colors shadow-2xs resize-none"
            ></textarea>
          </div>

          <p v-if="paymentStore.errors.general" class="text-xs font-bold text-rose-500 dark:text-rose-400">{{ paymentStore.errors.general }}</p>

          <div class="flex gap-3 pt-2">
            <button
              @click="waiveTarget = null"
              class="flex-1 border-2 border-slate-300 dark:border-white/15 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 py-3 sm:py-2.5 rounded-xl text-xs font-extrabold transition-colors shadow-2xs"
            >
              {{ t('fines.cancel') }}
            </button>
            <button
              @click="confirmWaive"
              :disabled="paymentStore.processing"
              class="flex-1 bg-amber-600 hover:bg-amber-700 dark:hover:bg-amber-500 text-white py-3 sm:py-2.5 rounded-xl text-xs font-extrabold disabled:opacity-50 transition-colors shadow-sm"
            >
              {{ paymentStore.processing ? t('fines.processing') : t('fines.confirmWaive') }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { useCashierStore } from '../store/cashierStore'
import { useRoute as useRouteForCashier } from 'vue-router'
const cashier = useCashierStore()
// old /fines/counter links open the pop-up
if (useRouteForCashier().query.cashier) cashier.open()
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { HandRaisedIcon } from '@heroicons/vue/24/outline'
import { useFineStore } from '../store/fineStore'
import { useFinePaymentStore } from '../store/finePaymentStore'
import FineSummaryCard from '../components/FineSummaryCard.vue'
import FineFilter from '../components/FineFilter.vue'
import FineTable from '../components/FineTable.vue'
import PayFineModal from '../components/PayFineModal.vue'
import PayKhqrModal from '../components/PayKhqrModal.vue'
import ReceiptModal from '../components/ReceiptModal.vue'
import { formatMoney } from '@/utils/currencyHelper'

const { t } = useI18n()
const router = useRouter()
const store = useFineStore()
const paymentStore = useFinePaymentStore()

const payTarget = ref(null)
const khqrTarget = ref(null)
const receiptId = ref(null)
const khqrCurrency = ref('KHR')
const waiveTarget = ref(null)
const waiveNotes = ref('')

function openPay(fine) {
  paymentStore.errors = {}
  payTarget.value = fine
}
function openWaive(fine) {
  paymentStore.errors = {}
  waiveTarget.value = fine
  waiveNotes.value = ''
}
function openKhqr(currency = 'KHR') {
  khqrCurrency.value = currency
  khqrTarget.value = payTarget.value
  payTarget.value = null
}
function refresh() {
  store.fetchFines(store.pagination.current_page)
  store.fetchSummary()
}
function goDetail(fine) { router.push({ name: 'fine-detail', params: { id: fine.id } }) }

async function confirmPay(method, cash = {}) {
  const result = await paymentStore.payFine(payTarget.value.id, method, cash)
  if (result.success) {
    payTarget.value = null
    receiptId.value = result.paymentId || null
    store.fetchFines(store.pagination.current_page)
    store.fetchSummary()
  }
}

async function confirmWaive() {
  const result = await paymentStore.waiveFine(waiveTarget.value.id, waiveNotes.value)
  if (result.success) {
    waiveTarget.value = null
    store.fetchFines(store.pagination.current_page)
    store.fetchSummary()
  }
}

onMounted(() => {
  store.fetchFines()
  store.fetchSummary()
})
</script>