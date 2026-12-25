<template>
  <!-- B8.3: e-book pass. One pass opens every paid e-book. Prices come from the server. -->
  <div class="space-y-4 sm:space-y-6 pb-12">
    <div class="inline-block">
      <router-link
        :to="backTo"
        class="inline-flex items-center gap-2 bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-white/15 hover:border-slate-400 dark:hover:border-white/30 text-slate-700 dark:text-slate-200 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md active:scale-95"
      >
        <span>←</span> {{ bookId ? t('digitalLibrary.pass.backToBook') : t('digitalLibrary.detail.backToLibrary') }}
      </router-link>
    </div>

    <div class="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-300 dark:border-white/10 p-4 sm:p-8 shadow-lg dark:shadow-black/30 space-y-6 transition-colors">
      <div class="flex items-center gap-3">
        <div class="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-500/15 border-2 border-amber-200 dark:border-amber-400/25 flex items-center justify-center text-2xl flex-shrink-0">🎫</div>
        <div class="min-w-0">
          <h1 class="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">{{ t('digitalLibrary.pass.title') }}</h1>
          <p class="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">{{ t('digitalLibrary.pass.subtitle') }}</p>
        </div>
      </div>

      <!-- Loading / error -->
      <div v-if="state === 'loading'" class="py-12">
        <div class="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
      </div>
      <div v-else-if="state === 'error'" class="py-10 text-center space-y-3" role="alert">
        <p class="text-sm font-bold text-slate-700 dark:text-slate-200">{{ t('digitalLibrary.pass.loadFailed') }}</p>
        <button type="button" @click="load" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider cursor-pointer">
          {{ t('digitalLibrary.reader.tryAgain') }}
        </button>
      </div>

      <template v-else>
        <!-- Already reads free: staff, or verified students/teachers while the setting is on -->
        <div v-if="mine.free_for_me" class="rounded-2xl border-2 border-emerald-200 dark:border-emerald-400/25 bg-emerald-50 dark:bg-emerald-500/10 p-4 text-sm font-bold text-emerald-800 dark:text-emerald-200">
          ✅ {{ t('digitalLibrary.pass.freeForYou') }}
        </div>

        <!-- My pass -->
        <div v-else class="rounded-2xl border-2 p-4 sm:p-5 space-y-2"
          :class="mine.current ? 'border-emerald-200 dark:border-emerald-400/25 bg-emerald-50/70 dark:bg-emerald-500/10' : 'border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-slate-800/50'">
          <p class="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">{{ t('digitalLibrary.pass.myPass') }}</p>
          <p v-if="mine.current" class="text-base font-black text-emerald-800 dark:text-emerald-200">
            {{ t('digitalLibrary.pass.activeUntil', { date: formatDate(mine.current.ends_at) }) }}
          </p>
          <p v-else class="text-sm font-bold text-slate-600 dark:text-slate-300">{{ t('digitalLibrary.pass.noPass') }}</p>
          <ul v-if="mine.upcoming?.length" class="text-xs font-bold text-slate-600 dark:text-slate-300 space-y-1">
            <li v-for="p in mine.upcoming" :key="p.id">
              ⏭️ {{ t('digitalLibrary.pass.upcoming', { months: p.months, start: formatDate(p.starts_at), end: formatDate(p.ends_at) }) }}
            </li>
          </ul>
          <p v-if="mine.upcoming?.length && mine.paid_until" class="text-xs font-black text-slate-700 dark:text-slate-200">
            {{ t('digitalLibrary.pass.paidUntil', { date: formatDate(mine.paid_until) }) }}
          </p>
        </div>

        <!-- QR closed before the bank confirmed -->
        <div v-if="waiting && !mine.free_for_me" class="rounded-2xl border-2 border-amber-300 dark:border-amber-400/30 bg-amber-50 dark:bg-amber-500/10 p-4 space-y-2" role="status">
          <p class="text-sm font-black text-amber-900 dark:text-amber-200">⏳ {{ t('digitalLibrary.pass.waitingTitle') }}</p>
          <p class="text-xs font-semibold text-amber-900/90 dark:text-amber-200/90">{{ t('digitalLibrary.pass.waitingHint') }}</p>
          <button type="button" @click="load" class="text-xs font-black text-amber-800 dark:text-amber-200 underline cursor-pointer">{{ t('digitalLibrary.pass.checkAgain') }}</button>
        </div>

        <!-- Back to the book the user wanted to read -->
        <router-link
          v-if="bookId && (mine.current || mine.free_for_me)"
          :to="{ name: 'book-reader-page', params: { id: bookId } }"
          class="flex items-center justify-center gap-2 w-full sm:w-auto sm:inline-flex bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 text-white px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md active:scale-95"
        >
          <BookOpenIcon class="w-4 h-4" /> {{ t('digitalLibrary.pass.readNow') }}
        </router-link>

        <!-- Plans, at this user's price -->
        <div v-if="!mine.free_for_me" class="space-y-3">
          <h2 class="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
            {{ mine.current || mine.upcoming?.length ? t('digitalLibrary.pass.renew') : t('digitalLibrary.pass.choosePlan') }}
          </h2>
          <p v-if="!plans.length" class="text-sm font-bold text-slate-500 dark:text-slate-400">{{ t('digitalLibrary.pass.noPlans') }}</p>
          <div v-else class="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div v-for="plan in plans" :key="plan.id" class="rounded-2xl border-2 border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800/60 p-4 flex flex-col gap-3 shadow-2xs">
              <p class="text-2xl font-black text-slate-900 dark:text-white">{{ monthsLabel(plan.months) }}</p>
              <div>
                <p class="text-lg font-black text-emerald-700 dark:text-emerald-300">{{ formatMoney(plan.price_khr) }}</p>
                <p v-if="saving(plan) > 0" class="text-[11px] font-black text-rose-600 dark:text-rose-400">
                  {{ t('digitalLibrary.pass.save', { amount: formatMoney(saving(plan)) }) }}
                </p>
                <span v-if="plan.tier === 'school'" class="inline-flex mt-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/30">
                  {{ t('digitalLibrary.pass.schoolPrice') }}
                </span>
              </div>
              <button type="button" @click="buy(plan)"
                class="mt-auto h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider cursor-pointer active:scale-95 transition-all">
                {{ t('digitalLibrary.pass.buy') }}
              </button>
            </div>
          </div>
          <p class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{{ t('digitalLibrary.pass.onlineOnly') }}</p>
        </div>
      </template>
    </div>

    <PayKhqrModal
      v-if="buyingPlan"
      :ebook-plan-id="buyingPlan.id"
      :title="t('digitalLibrary.pass.payTitle', { n: buyingPlan.months })"
      @paid="onPaid"
      @close="onModalClose"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { BookOpenIcon } from '@heroicons/vue/24/outline'
import { ebookService } from '../services/ebookService'
import PayKhqrModal from '@/features/fines/components/PayKhqrModal.vue'
import { formatMoney } from '@/utils/currencyHelper'

const { t } = useI18n()
const route = useRoute()

// The book the user wanted to read (from the detail or reader page): only a plain id
const bookId = computed(() => (/^\d+$/.test(String(route.query.book || '')) ? String(route.query.book) : null))
const backTo = computed(() => (bookId.value
  ? { name: 'library-detail-page', params: { id: bookId.value } }
  : { name: 'library-home-page' }))

const state = ref('loading') // loading | ready | error
const plans = ref([])
const mine = ref({ free_for_me: false, current: null, upcoming: [], paid_until: null })
const buyingPlan = ref(null)
const paidInWindow = ref(false)
const waiting = ref(false) // QR closed before the bank confirmed

// "1 month" / "3 months" (Khmer has one form)
const monthsLabel = (n) => t(n === 1 ? 'digitalLibrary.pass.monthOne' : 'digitalLibrary.pass.monthMany', { n })

// What a longer pass saves against buying the 1-month pass every month, from the server's prices
const monthlyPrice = computed(() => plans.value.find((p) => p.months === 1)?.price_khr ?? null)
function saving(plan) {
  if (plan.months <= 1 || monthlyPrice.value == null) return 0
  return Math.max(0, monthlyPrice.value * plan.months - plan.price_khr)
}

function formatDate(v) {
  return v ? new Date(v).toLocaleDateString('en-GB') : ''
}

let loadSeq = 0
async function load({ quiet = false } = {}) {
  const seq = ++loadSeq
  if (!quiet) state.value = 'loading'
  try {
    const [plansRes, mineRes] = await Promise.all([ebookService.getPassPlans(), ebookService.getMyPass()])
    if (seq !== loadSeq) return // an older answer arriving late
    plans.value = plansRes.data.plans || []
    mine.value = { ...mine.value, ...mineRes.data, free_for_me: mineRes.data.free_for_me || plansRes.data.free_for_me }
    if (mine.value.current) waiting.value = false
    state.value = 'ready'
  } catch {
    if (seq !== loadSeq) return
    if (!quiet) state.value = 'error'
  }
}

function buy(plan) {
  paidInWindow.value = false
  buyingPlan.value = plan
}

function onPaid() {
  paidInWindow.value = true
  waiting.value = false
  load({ quiet: true })
}

// Closed before the bank answered: the payment may still arrive, so look again
function onModalClose() {
  buyingPlan.value = null
  if (!paidInWindow.value) waiting.value = true
  load({ quiet: true })
}

// Back from the bank app (or another tab): the pass may be active now
function onVisible() {
  if (document.visibilityState === 'visible' && !buyingPlan.value && state.value !== 'loading') {
    load({ quiet: true })
  }
}

onMounted(() => {
  load()
  document.addEventListener('visibilitychange', onVisible)
})
onBeforeUnmount(() => document.removeEventListener('visibilitychange', onVisible))
</script>
