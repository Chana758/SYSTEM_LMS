<template>
  <!-- 05/12 (Sam): cashier pop-up, like a café till. Type an amount, then cash (with change) or KHQR.
       Opened from Fines, Scan and Payments; photocopies, printing, a lost card… or a 100៛ test. -->
  <Teleport to="body">
    <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4" @click.self="close">
      <div class="w-full sm:max-w-md max-h-[94dvh] overflow-y-auto bg-white dark:bg-slate-800 rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 space-y-3 pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] sm:pb-5">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2 class="text-base font-black text-slate-900 dark:text-white">🧮 {{ t('fines.counter.title') }}</h2>
            <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{{ t('fines.counter.what') }}</p>
          </div>
          <button type="button" @click="close" class="w-9 h-9 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center cursor-pointer"><XMarkIcon class="w-5 h-5 text-slate-500" /></button>
        </div>

        <!-- Done: cash taken -->
        <div v-if="step === 'done'" class="text-center space-y-3 py-2">
          <div class="w-14 h-14 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-500/15 flex items-center justify-center text-2xl">✓</div>
          <p class="text-lg font-black text-slate-900 dark:text-white">{{ t('fines.counter.paid', { amount: formatIn(amountKhr, 'KHR') }) }}</p>
          <p v-if="change.khr || change.usd" class="text-base font-black text-amber-700 dark:text-amber-300">
            {{ t('fines.counter.change') }}: <span v-if="change.usd">{{ formatIn(change.usd, 'USD') }}</span><span v-if="change.usd && change.khr"> + </span><span v-if="change.khr">{{ formatIn(change.khr, 'KHR') }}</span>
          </p>
          <div class="grid grid-cols-2 gap-2 pt-1">
            <button type="button" @click="receiptId = paymentId" class="h-11 rounded-xl border-2 border-slate-300 dark:border-white/15 text-sm font-bold text-slate-700 dark:text-slate-200 cursor-pointer">{{ t('fines.receipt.print') }}</button>
            <button type="button" @click="reset" class="h-11 rounded-xl bg-emerald-700 text-white text-sm font-bold cursor-pointer">{{ t('fines.counter.next') }}</button>
          </div>
        </div>

        <template v-else>
          <!-- Display -->
          <div class="rounded-2xl bg-slate-900 dark:bg-black/40 text-white p-4">
            <div class="flex items-center justify-between">
              <div class="flex p-1 rounded-xl bg-white/10">
                <button v-for="c in curOptions" :key="c" type="button" @click="setCur(c)"
                  class="px-3 py-1 rounded-lg text-xs font-black cursor-pointer"
                  :class="cur === c ? 'bg-amber-400 text-slate-900' : 'text-white/70'">{{ c === 'KHR' ? '៛ KHR' : '$ USD' }}</button>
              </div>
              <button type="button" @click="typed = ''" class="px-2 text-xs font-bold text-white/60 hover:text-white cursor-pointer">C</button>
            </div>
            <p class="mt-3 text-right text-sm font-bold text-white/60 tabular-nums break-all min-h-5">{{ exprShown }}</p>
            <p class="text-right text-4xl font-black tabular-nums tracking-tight break-all">{{ shown }}</p>
            <p class="text-right text-xs text-white/50 mt-1">≈ {{ other }}</p>
          </div>

          <template v-if="step === 'amount'">
            <div class="flex flex-wrap gap-1.5">
              <button v-for="q in quick" :key="q.label" type="button" @click="setQuick(q)"
                class="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs font-black text-slate-700 dark:text-slate-200 cursor-pointer active:scale-95">{{ q.label }}</button>
            </div>
            <div class="grid grid-cols-4 gap-2">
              <button v-for="k in keys" :key="k" type="button" @click="press(k)" :disabled="k === '.' && cur === 'KHR'"
                class="h-12 rounded-2xl border text-xl font-black active:scale-95 cursor-pointer disabled:opacity-30"
                :class="OPS.includes(k) ? 'bg-amber-400/90 border-amber-400 text-slate-900' : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white'">{{ k === 'back' ? '⌫' : k }}</button>
              <!-- C clears, = works out the sum -->
              <button type="button" @click="typed = ''"
                class="h-12 rounded-2xl border border-rose-200 dark:border-rose-400/30 bg-rose-50 dark:bg-rose-500/10 text-lg font-black text-rose-600 dark:text-rose-300 active:scale-95 cursor-pointer">C</button>
              <button type="button" @click="equals" :disabled="!isSum"
                class="col-span-3 h-12 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-2xl font-black active:scale-95 cursor-pointer disabled:opacity-40">=</button>
            </div>
            <p v-if="!typed" class="text-[11px] text-slate-400">{{ t('fines.counter.example') }}</p>
            <input v-model.trim="note" maxlength="25" :placeholder="t('fines.counter.note')"
              class="w-full h-10 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 text-sm outline-none focus:border-emerald-600" />
            <p v-if="hint" class="text-xs font-bold text-rose-600">{{ hint }}</p>
            <p v-else-if="!amountKhr" class="text-[11px] font-semibold text-slate-400 text-center">{{ t('fines.counter.typeFirst') }}</p>
            <div class="grid grid-cols-2 gap-2">
              <button type="button" :disabled="!!hint || !amountKhr" @click="step = 'cash'"
                class="h-12 rounded-2xl border-2 border-emerald-600 text-emerald-700 dark:text-emerald-300 text-sm font-black disabled:opacity-40 cursor-pointer">💵 {{ t('fines.methodCash') }}<span v-if="amountKhr && !hint" class="block text-[11px] font-bold opacity-80">{{ shown }}</span></button>
              <button type="button" :disabled="!!hint || !amountKhr" @click="khqrOpen = true"
                class="h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black disabled:opacity-40 cursor-pointer">📱 KHQR<span v-if="amountKhr && !hint" class="block text-[11px] font-bold opacity-80">{{ shown }}</span></button>
            </div>
          </template>

          <!-- Cash: how much was handed over, change -->
          <template v-else-if="step === 'cash'">
            <CashInput v-model="cash" :amount-khr="amountKhr" />
            <p v-if="error" class="text-xs font-bold text-rose-600">{{ error }}</p>
            <div class="grid grid-cols-2 gap-2">
              <button type="button" @click="step = 'amount'" class="h-11 rounded-xl border-2 border-slate-300 dark:border-white/15 text-sm font-bold text-slate-700 dark:text-slate-200 cursor-pointer">← {{ t('fines.counter.back') }}</button>
              <button type="button" :disabled="busy || !cash.valid" @click="takeCash" class="h-11 rounded-xl bg-emerald-700 text-white text-sm font-bold disabled:opacity-50 cursor-pointer">{{ t('fines.cash.confirm') }}</button>
            </div>
          </template>
        </template>
      </div>
    </div>

    <PayKhqrModal v-if="khqrOpen" :counter="{ amountKhr, note }" :currency="cur" :title="t('fines.counter.title')"
      @close="closeKhqr" @paid="onKhqrPaid" />
    <ReceiptModal v-if="receiptId" :payment-id="receiptId" @close="receiptId = null" />
  </Teleport>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { XMarkIcon } from '@heroicons/vue/24/outline'
import apiClient from '@/api/axios'
import PayKhqrModal from './PayKhqrModal.vue'
import ReceiptModal from './ReceiptModal.vue'
import CashInput from './CashInput.vue'
import { useCurrencyStore } from '@/stores/currencyStore'
import { useCashierStore } from '../store/cashierStore'
import { formatIn } from '@/utils/currencyHelper'
import { soundService } from '@/features/scanner/services/soundService'

const { t } = useI18n()
const currencyStore = useCurrencyStore()
const cashier = useCashierStore()

const step = ref('amount') // amount | cash | done
const cur = ref('KHR')
const typed = ref('')
const note = ref('')
const cash = ref({ received_khr: 0, received_usd: 0, change_in: 'KHR', valid: true })
const busy = ref(false)
const error = ref('')
const khqrOpen = ref(false)
const paymentId = ref(null)
const receiptId = ref(null)
const change = ref({ khr: 0, usd: 0 })

// Typing in $ is always possible (cash); KHQR then charges in a currency the bank account takes
const curOptions = ['KHR', 'USD']
// A real till: prices can be added and multiplied (e.g. 100 × 15 + 500)
const OPS = ['+', '−', '×', '÷']
const keys = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '.', '0', 'back', '+']
const quick = [
  { label: '100៛', cur: 'KHR', v: '100' },
  { label: '500៛', cur: 'KHR', v: '500' },
  { label: '1,000៛', cur: 'KHR', v: '1000' },
  { label: '5,000៛', cur: 'KHR', v: '5000' },
  { label: '$0.10', cur: 'USD', v: '0.10' },
  { label: '$1', cur: 'USD', v: '1' },
]

// Work out "100×15+500" with × ÷ before + − (no eval)
function calc(text) {
  const parts = text.match(/(\d+\.?\d*|[+−×÷])/g) || []
  if (!parts.length) return 0
  if (OPS.includes(parts[parts.length - 1])) parts.pop() // "100+" = 100 while typing
  const terms = []
  let op = '+'
  let cur = null
  for (const p of parts) {
    if (OPS.includes(p)) {
      if (p === '+' || p === '−') { terms.push(op === '−' ? -cur : cur); op = p; cur = null }
      else cur = { v: cur, op: p }
    } else {
      const n = Number(p)
      if (cur && typeof cur === 'object') cur = cur.op === '×' ? cur.v * n : (n ? cur.v / n : 0)
      else cur = n
    }
  }
  if (cur !== null && typeof cur !== 'object') terms.push(op === '−' ? -cur : cur)
  return Math.max(0, terms.reduce((a, b) => a + (Number(b) || 0), 0))
}
const isSum = computed(() => /[+−×÷]/.test(typed.value))
const exprShown = computed(() => (isSum.value ? typed.value.replace(/([+−×÷])/g, ' $1 ') + ' =' : ''))
const value = computed(() => {
  const v = calc(typed.value)
  return cur.value === 'USD' ? Math.round(v * 100) / 100 : Math.round(v)
})
const amountKhr = computed(() => Math.round(cur.value === 'USD' ? value.value * currencyStore.rate : value.value))
const shown = computed(() => formatIn(value.value, cur.value))
const other = computed(() => (cur.value === 'USD' ? formatIn(amountKhr.value, 'KHR') : formatIn(value.value / currencyStore.rate, 'USD')))
const hint = computed(() => (typed.value && amountKhr.value < 100 ? t('fines.counter.min') : ''))

function press(k) {
  if (k === 'back') return (typed.value = typed.value.slice(0, -1))
  const last = typed.value.slice(-1)
  const number = typed.value.split(/[+−×÷]/).pop() // the number being typed now
  if (OPS.includes(k)) {
    if (!typed.value) return
    typed.value = OPS.includes(last) ? typed.value.slice(0, -1) + k : typed.value + k
    return
  }
  if (k === '.' && (cur.value === 'KHR' || number.includes('.'))) return
  const nextNumber = (number === '0' && k !== '.' ? '' : number) + k
  const dec = nextNumber.split('.')[1]
  if (dec && dec.length > 2) return
  if (typed.value.length > 40) return
  typed.value = typed.value.slice(0, typed.value.length - number.length) + nextNumber
  if (calc(typed.value) > (cur.value === 'USD' ? 2000 : 8000000)) typed.value = typed.value.slice(0, -1)
}
// "=": the sum becomes one amount (e.g. 100×15+500 → 2000)
function equals() {
  if (!isSum.value) return
  typed.value = String(value.value)
}
function setCur(c) { cur.value = c; typed.value = '' }
// Quick amount: starts a new sum, or fills in after an operator (e.g. "×" then 100)
function setQuick(q) {
  if (q.cur !== cur.value) { cur.value = q.cur; typed.value = q.v; return }
  typed.value = OPS.includes(typed.value.slice(-1)) ? typed.value + q.v : q.v
}

async function takeCash() {
  busy.value = true
  error.value = ''
  try {
    const { data } = await apiClient.post('/payments/counter-cash', {
      amount_khr: amountKhr.value,
      received_khr: cash.value.received_khr,
      received_usd: cash.value.received_usd,
      change_in: cash.value.change_in,
    })
    paymentId.value = data.payment_id
    change.value = { khr: data.change_khr, usd: data.change_usd }
    step.value = 'done'
    soundService.success()
  } catch (e) {
    const d = e.response?.data
    error.value = (d?.errors && Object.values(d.errors)[0]?.[0]) || d?.message || 'Error'
  } finally {
    busy.value = false
  }
}

// KHQR paid: the QR window shows the receipt; when it closes, start a new sale
const khqrPaid = ref(false)
function onKhqrPaid() {
  khqrPaid.value = true
  soundService.success()
}
function closeKhqr() {
  khqrOpen.value = false
  if (khqrPaid.value) {
    khqrPaid.value = false
    reset()
  }
}

function reset() {
  step.value = 'amount'
  typed.value = ''
  note.value = ''
  error.value = ''
  change.value = { khr: 0, usd: 0 }
  cash.value = { received_khr: 0, received_usd: 0, change_in: 'KHR', valid: true }
}

function close() {
  if (busy.value) return
  cashier.close()
}

onMounted(() => {
  if (!currencyStore.loaded) currencyStore.loadConfig()
})
</script>
