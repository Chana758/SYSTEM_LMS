<template>
  <!-- B4.3 (Sam): who is borrowing. Scan the member card first (or type the member / student number). -->
  <div class="rounded-2xl border shadow-2xs transition-colors"
    :class="member ? (refusal ? 'border-rose-300 dark:border-rose-400/40 bg-rose-50/60 dark:bg-rose-500/10' : 'border-emerald-300 dark:border-emerald-400/30 bg-emerald-50/60 dark:bg-emerald-500/10') : 'border-dashed border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-slate-800/50'">

    <!-- No member yet -->
    <div v-if="!member" class="p-4 sm:p-5 space-y-3">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 flex items-center justify-center">
          <IdentificationIcon class="w-5 h-5 text-emerald-700 dark:text-emerald-300" />
        </div>
        <div>
          <p class="text-sm font-black text-slate-900 dark:text-white">{{ t('scanner.desk.step1') }}</p>
          <p class="text-xs text-slate-500 dark:text-slate-400">{{ t('scanner.desk.step1Hint') }}</p>
        </div>
      </div>
      <div class="relative">
        <input v-model.trim="search" @input="onSearch" @keyup.enter="submitTyped" :placeholder="t('scanner.desk.searchPlaceholder')"
          class="w-full h-11 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 text-sm outline-none focus:border-emerald-600" />
        <ul v-if="options.length" class="absolute z-20 mt-1 w-full max-h-60 overflow-y-auto rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 shadow-lg">
          <li v-for="m in options" :key="m.id">
            <button type="button" @click="pick(m)" class="w-full text-left px-3 py-2 text-sm hover:bg-emerald-50 dark:hover:bg-emerald-500/10 cursor-pointer">
              <span class="font-semibold text-slate-900 dark:text-white">{{ m.user?.name }}</span>
              <span class="ml-2 text-xs text-slate-400">{{ m.membership_no }}</span>
            </button>
          </li>
        </ul>
      </div>
      <p v-if="error" class="text-xs font-bold text-rose-600 dark:text-rose-300">{{ error }}</p>
    </div>

    <!-- Member loaded -->
    <div v-else class="p-4 sm:p-5 space-y-3">
      <div class="flex items-start gap-3">
        <img v-if="member.avatar && !avatarBroken" :src="coverUrl(member.avatar)" @error="avatarBroken = true" alt="" class="w-12 h-12 rounded-xl object-cover bg-white" />
        <div v-else class="w-12 h-12 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center text-lg font-black text-emerald-700">{{ (member.name || '?').slice(0, 1) }}</div>
        <div class="flex-1 min-w-0">
          <p class="text-base font-black text-slate-900 dark:text-white truncate">{{ member.name }}<span v-if="member.name_en" class="ml-2 text-sm font-semibold text-slate-500">{{ member.name_en }}</span></p>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            {{ member.membership_no }}<span v-if="member.class_name"> · {{ member.class_name }}</span><span v-if="member.membership_type"> · {{ member.membership_type }}</span>
          </p>
          <!-- 05/12: who this is, so the desk never has to guess -->
          <div class="flex flex-wrap gap-1 mt-1">
            <span class="px-2 py-0.5 rounded-full text-[10px] font-black"
              :class="member.external ? 'bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'">
              {{ member.external ? '🟣 ' + t('scanner.desk.external') : '🟢 ' + t('scanner.desk.school') }}
            </span>
            <span v-if="member.has_school_card" class="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">{{ t('members.origin.schoolCard') }}</span>
            <span v-if="member.needs_check" class="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">{{ t('scanner.desk.notChecked') }}</span>
            <span v-if="member.external && member.deposit_status === 'paid'" class="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">✓ {{ t('scanner.desk.depositPaid') }}</span>
          </div>
        </div>
        <button type="button" @click="$emit('clear')" class="text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white underline cursor-pointer">{{ t('scanner.desk.change') }}</button>
      </div>

      <!-- 05/12: the school card just scanned is not switched on yet (new / updated card) -->
      <div v-if="member.card_not_linked && !cardLinked" class="flex items-center gap-3 rounded-xl border border-blue-300 dark:border-blue-400/30 bg-white dark:bg-slate-900 px-3 py-2.5">
        <span class="text-xl">🪪</span>
        <p class="flex-1 text-xs font-bold text-blue-800 dark:text-blue-200">{{ t('scanner.desk.cardNotLinked') }}</p>
        <button type="button" :disabled="linking" @click="linkCard"
          class="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-black disabled:opacity-50 cursor-pointer">{{ t('scanner.desk.linkCard') }}</button>
      </div>
      <p v-if="cardLinked" class="rounded-xl bg-blue-600 text-white text-xs font-black px-3 py-2">✓ {{ t('scanner.desk.cardLinked') }}</p>

      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 py-2">
          <p class="text-[11px] text-slate-500">{{ t('scanner.desk.loans') }}</p>
          <p class="text-lg font-black tabular-nums" :class="loans.active_loans >= loans.max_books ? 'text-rose-600' : 'text-slate-900 dark:text-white'">{{ loans.active_loans }}/{{ loans.max_books }}</p>
        </div>
        <div class="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 py-2">
          <p class="text-[11px] text-slate-500">{{ t('scanner.desk.overdue') }}</p>
          <p class="text-lg font-black tabular-nums" :class="loans.overdue ? 'text-amber-600' : 'text-slate-900 dark:text-white'">{{ loans.overdue }}</p>
        </div>
        <div class="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 py-2">
          <p class="text-[11px] text-slate-500">{{ t('scanner.desk.fines') }}</p>
          <p class="text-lg font-black tabular-nums" :class="loans.unpaid_fines_khr ? 'text-rose-600' : 'text-slate-900 dark:text-white'">{{ formatMoney(loans.unpaid_fines_khr || 0) }}</p>
          <!-- Still growing on late books (charged when the book comes back) -->
          <p v-if="loans.accruing_fines_khr" class="text-[10px] font-bold text-amber-600 dark:text-amber-300">+ {{ formatMoney(loans.accruing_fines_khr) }} {{ t('scanner.desk.accruing') }}</p>
        </div>
      </div>

      <!-- First borrow of a self sign-up: 1 check ID → 2 deposit (externals) → 3 scan books, all here -->
      <ol v-if="showSteps" class="flex items-stretch gap-1.5">
        <li v-for="(s, i) in steps" :key="s.key" class="flex-1 rounded-xl px-2 py-1.5 text-center text-[11px] font-black border"
          :class="s.state === 'done' ? 'bg-emerald-600 border-emerald-600 text-white'
            : s.state === 'now' ? 'bg-white dark:bg-slate-900 border-violet-500 text-violet-700 dark:text-violet-200 ring-2 ring-violet-500/30'
            : 'bg-white/60 dark:bg-slate-900/40 border-slate-200 dark:border-white/10 text-slate-400'">
          {{ s.state === 'done' ? '✓' : i + 1 }} {{ t('scanner.desk.flow.' + s.key) }}
        </li>
      </ol>
      <p v-if="showSteps && allDone" class="rounded-xl bg-emerald-600 text-white text-sm font-black px-3 py-2.5 text-center">
        🎉 {{ t('scanner.desk.flow.ready', { n: remaining }) }}
      </p>

      <p v-if="refusal && !(showSteps && member.deposit_status === 'unpaid')" class="text-sm font-bold text-rose-700 dark:text-rose-200 bg-white/70 dark:bg-rose-500/10 rounded-xl px-3 py-2">{{ refusal.message }}</p>

      <!-- 05/12: first borrow of someone who signed up themselves: check once, right here -->
      <div v-if="member.needs_check" class="rounded-xl border border-violet-300 dark:border-violet-400/30 bg-white dark:bg-slate-900 p-3 space-y-2.5">
        <p class="text-xs font-black text-violet-800 dark:text-violet-200">{{ t('scanner.desk.checkTitle') }}</p>
        <p class="text-[11px] text-slate-500 dark:text-slate-400">{{ member.email }}<span v-if="member.phone"> · {{ member.phone }}</span></p>
        <label class="block">
          <span class="block text-[11px] font-bold text-slate-500 mb-1">{{ t('auth.pending.type') }}</span>
          <select v-model="check.type" class="w-full h-10 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 text-sm">
            <option v-for="mt in types" :key="mt.code" :value="mt.code">{{ mt.label }}{{ mt.deposit_amount ? ' · ' + formatMoney(mt.deposit_amount) : '' }}</option>
          </select>
        </label>
        <label class="block">
          <span class="block text-[11px] font-bold text-slate-500 mb-1">{{ t('scanner.desk.idNumber') }}</span>
          <input v-model.trim="check.idNo" maxlength="30" :placeholder="t('scanner.desk.idNumberPlaceholder')"
            class="w-full h-10 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 text-sm" />
        </label>
        <label class="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
          <input v-model="check.id" type="checkbox" class="w-4 h-4 accent-emerald-600" />
          {{ t('auth.pending.idChecked') }}
        </label>
        <p v-if="depositOf(check.type) > 0 && member.deposit_status !== 'paid'" class="text-[11px] font-semibold text-amber-700 dark:text-amber-300">{{ t('scanner.desk.depositNext', { amount: formatMoney(depositOf(check.type)) }) }}</p>
        <button type="button" :disabled="!check.id || check.busy" @click="confirmCheck"
          class="w-full h-10 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black disabled:opacity-50 cursor-pointer">
          {{ check.busy ? '…' : t('scanner.desk.checkNow') }}
        </button>
        <p v-if="check.error" class="text-[11px] font-bold text-rose-600">{{ check.error }}</p>
      </div>
      <p v-else-if="!showSteps" class="text-sm font-semibold text-emerald-800 dark:text-emerald-200">{{ t('scanner.desk.step2', { n: remaining }) }}</p>

      <!-- Deposit still owed (externals): cash with change, or the member scans a KHQR -->
      <DepositAdminCard v-if="!member.needs_check && member.deposit_status === 'unpaid'" :key="'dep-' + member.id" :member-id="member.id" @changed="reload"
        :class="showSteps ? 'ring-2 ring-violet-500/40' : ''" />

      <!-- Unpaid fines: pay here, no need to open the Fines page -->
      <DeskFines :member-id="member.id" :total="Number(loans.unpaid_fines_khr || 0)" @changed="reload" />

      <details v-if="current.length" class="text-xs text-slate-600 dark:text-slate-300">
        <summary class="cursor-pointer font-bold">{{ t('scanner.desk.currentLoans', { n: current.length }) }}</summary>
        <ul class="mt-2 space-y-1">
          <li v-for="c in current" :key="c.id" class="flex justify-between gap-2">
            <span class="truncate">{{ c.book_copy?.book?.title }}</span>
            <span class="tabular-nums whitespace-nowrap" :class="isLate(c) ? 'text-rose-600 font-bold' : ''">{{ day(c.due_date) }}</span>
          </li>
        </ul>
      </details>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, reactive, watch } from 'vue'
import apiClient from '@/api/axios'
import { memberAccountService } from '@/features/members/services/memberAccountService'
import DepositAdminCard from '@/features/members/components/DepositAdminCard.vue'
import DeskFines from './DeskFines.vue'
import { coverUrl } from '@/utils/coverUrl'
import { useI18n } from 'vue-i18n'
import { IdentificationIcon } from '@heroicons/vue/24/outline'
import { scannerService } from '../services'
import { formatMoney } from '@/utils/currencyHelper'

const props = defineProps({
  data: { type: Object, default: null }, // response of POST /scan/member
  error: { type: String, default: '' },
})
const emit = defineEmits(['lookup', 'clear'])
const { t } = useI18n()

const member = computed(() => props.data?.member || null)
const loans = computed(() => props.data?.loans || {})
const current = computed(() => props.data?.current || [])
const refusal = computed(() => loans.value.refusal || null)
const remaining = computed(() => Math.max(0, (loans.value.max_books || 0) - (loans.value.active_loans || 0)))

const avatarBroken = ref(false)
watch(() => props.data?.member?.id, () => { avatarBroken.value = false })

// Reload the same member after a payment or a check (refusal disappears when all is paid)
function reload() {
  if (member.value) emit('lookup', member.value.membership_no)
}

// ---- School card not switched on yet: one click at the desk, the door takes it at once ----
const linking = ref(false)
const cardLinked = ref(false)
watch(() => member.value?.id, () => { cardLinked.value = false })
async function linkCard() {
  linking.value = true
  try {
    await apiClient.post(`/member-accounts/${member.value.id}/school-card`, { on: true })
    cardLinked.value = true
  } finally {
    linking.value = false
  }
}

// ---- First-borrow flow: the steps stay on screen from the check until the books are scanned ----
const flowFor = ref(null) // member id whose first-borrow flow is running
watch(member, (m) => {
  if (m && (m.needs_check || m.deposit_status === 'unpaid')) flowFor.value = m.id
  else if (!m || m.id !== flowFor.value) flowFor.value = null
}, { immediate: true })
const showSteps = computed(() => !!member.value && flowFor.value === member.value.id)
const needsDeposit = computed(() => member.value?.deposit_status === 'unpaid'
  || (member.value?.needs_check && depositOf(check.type) > 0 && member.value?.deposit_status !== 'paid')
  || (member.value?.external && member.value?.deposit_status === 'paid'))
const steps = computed(() => {
  const m = member.value
  if (!m) return []
  const list = [{ key: 'check', state: m.needs_check ? 'now' : 'done' }]
  if (needsDeposit.value) list.push({ key: 'deposit', state: m.needs_check ? 'todo' : m.deposit_status === 'unpaid' ? 'now' : 'done' })
  const before = list.every((s) => s.state === 'done')
  list.push({ key: 'books', state: before ? 'now' : 'todo' })
  return list
})
const allDone = computed(() => steps.value.length && steps.value.slice(0, -1).every((s) => s.state === 'done') && !refusal.value)

// ---- One-time desk check (self sign-ups) ----
const types = ref([])
const check = reactive({ type: 'external', id: false, idNo: '', cash: false, busy: false, error: '' })
const depositOf = (code) => Number(types.value.find((mt) => mt.code === code)?.deposit_amount || 0)

watch(member, async (m) => {
  Object.assign(check, { id: false, idNo: '', cash: false, busy: false, error: '', type: m?.membership_type || 'external' })
  if (m?.needs_check && !types.value.length) {
    try {
      const { data } = await apiClient.get('/membership-types', { params: { per_page: 50 } })
      types.value = (data.data ?? data).filter((mt) => mt.is_active !== false)
    } catch {
      types.value = [{ code: m.membership_type, label: m.membership_type, deposit_amount: 0 }]
    }
  }
}, { immediate: true })

async function confirmCheck() {
  check.busy = true
  check.error = ''
  try {
    await memberAccountService.approve(member.value.id, {
      membership_type: check.type,
      id_checked: check.id,
      identity_card_no: check.idNo || undefined,
      deposit_paid_cash: false,
    })
    // Reload the member: the deposit box (externals) or "can borrow" appears
    reload()
  } catch (e) {
    const d = e.response?.data
    check.error = (d?.errors && Object.values(d.errors)[0]?.[0]) || d?.message || 'Error'
  } finally {
    check.busy = false
  }
}

const day = (d) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
const isLate = (c) => c.status === 'overdue' || new Date(c.due_date) < new Date()

// Typing a name: suggest members. Enter on a number: look it up as membership / student number.
const search = ref('')
const options = ref([])
let timer = null
function onSearch() {
  clearTimeout(timer)
  timer = setTimeout(async () => {
    if (search.value.length < 2) return (options.value = [])
    try {
      const { data } = await scannerService.searchMembers(search.value)
      options.value = (data.data ?? data).slice(0, 8)
    } catch {
      options.value = []
    }
  }, 300)
}
function pick(m) {
  options.value = []
  search.value = ''
  emit('lookup', m.membership_no)
}
function submitTyped() {
  if (!search.value) return
  options.value = []
  emit('lookup', search.value)
  search.value = ''
}
</script>
