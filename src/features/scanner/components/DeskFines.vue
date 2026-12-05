<template>
  <!-- 05/12: pay this member's unpaid fines right at the borrow desk (cash or KHQR) -->
  <div v-if="fines.length" class="rounded-xl border border-rose-200 dark:border-rose-400/25 bg-white dark:bg-slate-900 p-3 space-y-2">
    <p class="text-xs font-black text-rose-700 dark:text-rose-300">{{ t('scanner.desk.finesTitle') }}</p>
    <div v-for="f in fines" :key="f.id" class="flex items-center justify-between gap-2 text-xs">
      <span class="min-w-0 truncate text-slate-600 dark:text-slate-300">{{ f.borrow?.book_copy?.book?.title || f.reason }}</span>
      <span class="font-black tabular-nums text-slate-900 dark:text-white">{{ formatMoney(f.amount) }}</span>
      <button type="button" @click="openPay(f)" class="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold cursor-pointer">{{ t('scanner.desk.pay') }}</button>
    </div>

    <PayFineModal v-if="payTarget" :fine="payTarget" :processing="paymentStore.processing" :error="paymentStore.errors.general || ''"
      @confirm="confirmPay" @khqr="openKhqr" @cancel="payTarget = null" />
    <PayKhqrModal v-if="khqrTarget" :fine="khqrTarget" :currency="khqrCurrency" :amount="khqrAmount" @close="khqrTarget = null; done()" @paid="done" />
    <ReceiptModal v-if="receiptId" :payment-id="receiptId" @close="receiptId = null; done()" />
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import apiClient from '@/api/axios'
import { useFinePaymentStore } from '@/features/fines/store/finePaymentStore'
import PayFineModal from '@/features/fines/components/PayFineModal.vue'
import PayKhqrModal from '@/features/fines/components/PayKhqrModal.vue'
import ReceiptModal from '@/features/fines/components/ReceiptModal.vue'
import { formatMoney } from '@/utils/currencyHelper'

const props = defineProps({
  memberId: { type: [Number, String], required: true },
  total: { type: Number, default: 0 }, // unpaid total from the member lookup; 0 = nothing to load
})
const emit = defineEmits(['changed'])
const { t } = useI18n()
const paymentStore = useFinePaymentStore()

const fines = ref([])
const payTarget = ref(null)
const khqrTarget = ref(null)
const khqrCurrency = ref('KHR')
const khqrAmount = ref(null) // part payment (Riel) or null
const receiptId = ref(null)

async function load() {
  if (!props.total) return (fines.value = [])
  try {
    const { data } = await apiClient.get('/fines', { params: { member_id: props.memberId, status: 'unpaid', per_page: 20 } })
    fines.value = data.data || []
  } catch {
    fines.value = []
  }
}

function openPay(f) {
  paymentStore.errors = {}
  payTarget.value = f
}
function openKhqr(currency = 'KHR', amount = null) {
  khqrCurrency.value = currency
  khqrAmount.value = amount
  khqrTarget.value = payTarget.value
  payTarget.value = null
}
async function confirmPay(method, cash = {}) {
  const result = await paymentStore.payFine(payTarget.value.id, method, cash)
  if (result.success) {
    payTarget.value = null
    receiptId.value = result.paymentId || null
    if (!receiptId.value) done()
  }
}
function done() {
  load()
  emit('changed')
}

watch(() => [props.memberId, props.total], load, { immediate: true })
</script>
