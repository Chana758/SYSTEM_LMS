<template>
  <!-- 05/12 (Sam): cashier, like a café till. Staff taps an amount, the customer scans the KHQR.
       Good for photocopies / printing / a lost card, and to test real payments with 100៛. -->
  <div class="max-w-md mx-auto px-4 py-4 sm:py-6 space-y-4">
    <div>
      <h1 class="text-xl font-black text-slate-900 dark:text-white">{{ t('fines.counter.title') }}</h1>
      <p class="text-xs text-slate-500 dark:text-slate-400">{{ t('fines.counter.subtitle') }}</p>
    </div>

    <!-- Display -->
    <div class="rounded-3xl bg-slate-900 dark:bg-black/40 text-white p-5">
      <div class="flex items-center justify-between">
        <div class="flex p-1 rounded-xl bg-white/10">
          <button v-for="c in offers" :key="c" type="button" @click="setCur(c)"
            class="px-3 py-1 rounded-lg text-xs font-black cursor-pointer"
            :class="cur === c ? 'bg-amber-400 text-slate-900' : 'text-white/70'">{{ c === 'KHR' ? '៛ KHR' : '$ USD' }}</button>
        </div>
        <button type="button" @click="clear" class="text-xs font-bold text-white/60 hover:text-white cursor-pointer">C</button>
      </div>
      <p class="mt-4 text-right text-5xl font-black tabular-nums tracking-tight break-all">{{ shown }}</p>
      <p class="text-right text-xs text-white/50 mt-1">≈ {{ other }}</p>
    </div>

    <!-- Quick amounts (small ones for testing) -->
    <div class="flex flex-wrap gap-2">
      <button v-for="q in quick" :key="q.label" type="button" @click="setQuick(q)"
        class="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 text-xs font-black text-slate-700 dark:text-slate-200 cursor-pointer active:scale-95">{{ q.label }}</button>
    </div>

    <!-- Keypad -->
    <div class="grid grid-cols-3 gap-2">
      <button v-for="k in keys" :key="k" type="button" @click="press(k)"
        class="h-14 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xl font-black text-slate-900 dark:text-white active:scale-95 cursor-pointer disabled:opacity-30"
        :disabled="k === '.' && cur === 'KHR'">{{ k === 'back' ? '⌫' : k }}</button>
    </div>

    <input v-model.trim="note" maxlength="25" :placeholder="t('fines.counter.note')"
      class="w-full h-11 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 text-sm outline-none focus:border-emerald-600" />

    <p v-if="hint" class="text-xs font-bold text-rose-600">{{ hint }}</p>
    <button type="button" :disabled="!!hint || !amountKhr" @click="open = true"
      class="w-full h-14 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-base font-black disabled:opacity-40 cursor-pointer">
      {{ t('fines.counter.charge', { amount: shown }) }}
    </button>

    <!-- Today at this till -->
    <div v-if="recent.length" class="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800/50 p-4">
      <p class="text-xs font-black text-slate-500 mb-2">{{ t('fines.counter.recent') }}</p>
      <div v-for="p in recent" :key="p.id" class="flex justify-between text-xs py-1">
        <span class="font-mono text-slate-500">{{ time(p.paid_at || p.created_at) }}</span>
        <span class="font-black" :class="p.status === 'paid' ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-400'">{{ formatIn(p.amount, p.currency) }} · {{ p.status }}</span>
      </div>
    </div>

    <PayKhqrModal v-if="open" :counter="{ amountKhr, note }" :currency="cur" :title="t('fines.counter.title')"
      @close="open = false; loadRecent()" @paid="onPaid" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import apiClient from '@/api/axios'
import PayKhqrModal from '../components/PayKhqrModal.vue'
import { useCurrencyStore } from '@/stores/currencyStore'
import { formatIn } from '@/utils/currencyHelper'
import { soundService } from '@/features/scanner/services/soundService'

const { t } = useI18n()
const currencyStore = useCurrencyStore()
const offers = computed(() => currencyStore.khqrCurrencies)
const cur = ref('KHR')
const typed = ref('') // what the staff typed, in the chosen currency
const note = ref('')
const open = ref(false)
const recent = ref([])

const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back']
const quick = [
  { label: '100៛', cur: 'KHR', v: '100' },
  { label: '500៛', cur: 'KHR', v: '500' },
  { label: '1,000៛', cur: 'KHR', v: '1000' },
  { label: '5,000៛', cur: 'KHR', v: '5000' },
  { label: '$0.10', cur: 'USD', v: '0.10' },
  { label: '$1', cur: 'USD', v: '1' },
]

const value = computed(() => Number(typed.value) || 0)
// The server works in Riel; a $ amount becomes Riel at today's rate and is charged back in $
const amountKhr = computed(() => Math.round(cur.value === 'USD' ? value.value * currencyStore.rate : value.value))
const shown = computed(() => formatIn(value.value, cur.value))
const other = computed(() => cur.value === 'USD' ? formatIn(amountKhr.value, 'KHR') : formatIn(value.value / currencyStore.rate, 'USD'))
const hint = computed(() => (typed.value && amountKhr.value < 100 ? t('fines.counter.min') : ''))

function press(k) {
  if (k === 'back') return (typed.value = typed.value.slice(0, -1))
  if (k === '.' && (cur.value === 'KHR' || typed.value.includes('.'))) return
  const next = (typed.value === '0' && k !== '.' ? '' : typed.value) + k
  const dec = next.split('.')[1]
  if (dec && dec.length > 2) return
  if (Number(next) > (cur.value === 'USD' ? 2000 : 8000000)) return
  typed.value = next
}
function clear() { typed.value = '' }
function setCur(c) { cur.value = c; typed.value = '' }
function setQuick(q) {
  if (!offers.value.includes(q.cur)) return
  cur.value = q.cur
  typed.value = q.v
}
function onPaid() {
  soundService.success()
  typed.value = ''
  note.value = ''
  loadRecent()
}
const time = (v) => (v ? new Date(v).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '')

async function loadRecent() {
  try {
    const today = new Date().toLocaleDateString('en-CA') // local YYYY-MM-DD
    const { data } = await apiClient.get('/payments', { params: { purpose: 'counter', from: today, per_page: 8 } })
    recent.value = data.data || []
  } catch {
    recent.value = []
  }
}

onMounted(async () => {
  if (!currencyStore.loaded) await currencyStore.loadConfig()
  loadRecent()
})
</script>
