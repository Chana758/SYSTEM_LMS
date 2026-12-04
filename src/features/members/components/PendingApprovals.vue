<template>
  <!-- B2.3 (Sam): new registrations waiting for staff approval -->
  <div class="bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-300 dark:border-white/10 p-4 sm:p-6 shadow-sm space-y-4">
    <div>
      <h2 class="font-serif text-lg font-black text-slate-900 dark:text-white">{{ t('auth.pending.tab') }}</h2>
      <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{{ t('auth.pending.hint') }}</p>
    </div>

    <div v-if="loading" class="py-10 text-center">
      <div class="w-7 h-7 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
    </div>

    <p v-else-if="!rows.length" class="py-10 text-center text-sm text-slate-400">{{ t('auth.pending.empty') }}</p>

    <div v-else class="divide-y divide-slate-200 dark:divide-white/10">
      <div v-for="m in rows" :key="m.id" class="py-4 grid gap-3 lg:grid-cols-[1.4fr_1fr_1fr_auto] lg:items-end">
        <div class="min-w-0">
          <p class="font-bold text-slate-900 dark:text-white truncate">{{ m.user?.name }}</p>
          <p class="text-xs text-slate-500 dark:text-slate-400 truncate">{{ m.user?.email }} · {{ m.user?.phone || '—' }}</p>
          <p class="text-[11px] text-slate-400 mt-0.5">{{ t('auth.pending.registered') }}: {{ formatDate(m.created_at) }}</p>
          <!-- #7: what is already done, so staff can approve the ready ones first -->
          <div class="flex flex-wrap gap-1.5 mt-1.5">
            <span v-if="m.membership_type === 'external'" class="px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300">{{ t('auth.pending.saysExternal') }}</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-black"
              :class="m.user?.email_verified_at ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'">
              ✉️ {{ m.user?.email_verified_at ? t('auth.pending.emailOk') : t('auth.pending.emailNotYet') }}
            </span>
            <span v-if="m.deposit_status === 'paid'" class="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">✓ {{ t('auth.pending.depositPaid') }}</span>
            <button v-if="m.has_id_document" type="button" @click="viewId(m)"
              class="px-2 py-0.5 rounded-full text-[10px] font-black bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300 cursor-pointer hover:underline">🪪 {{ t('auth.pending.viewId') }}</button>
          </div>
        </div>

        <label class="block">
          <span class="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">{{ t('auth.pending.type') }}</span>
          <select v-model="form[m.id].membership_type" :class="inputCls">
            <option v-for="mt in membershipTypes" :key="mt.code" :value="mt.code">{{ mt.label }}</option>
          </select>
        </label>

        <label class="block">
          <span class="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">{{ t('auth.pending.studentId') }}</span>
          <input v-model="form[m.id].student_id" type="text" :class="inputCls" />
        </label>

        <div class="flex gap-2">
          <button type="button" :disabled="busyId === m.id || !form[m.id].id_checked" @click="approve(m)"
            class="flex-1 lg:flex-none px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-50 cursor-pointer">
            {{ t('auth.pending.approve') }}
          </button>
          <button type="button" :disabled="busyId === m.id" @click="reject(m)"
            class="flex-1 lg:flex-none px-4 py-2.5 rounded-xl border border-red-300 text-red-700 hover:bg-red-50 dark:border-red-400/30 dark:text-red-300 dark:hover:bg-red-500/10 text-xs font-bold disabled:opacity-50 cursor-pointer">
            {{ t('auth.pending.reject') }}
          </button>
        </div>

        <!-- B6.2: this type needs a deposit before borrowing -->
        <div v-if="depositFor(form[m.id].membership_type)" class="lg:col-span-4 flex flex-wrap items-center gap-3 text-xs rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-400/20 px-3 py-2">
          <span v-if="m.deposit_status === 'paid'" class="font-semibold text-emerald-700 dark:text-emerald-300">✓ {{ t('auth.pending.depositPaidKhqr', { amount: formatMoney(m.deposit_amount) }) }}</span>
          <span v-else class="font-semibold text-amber-800 dark:text-amber-200">{{ t('fines.deposit.approveNotice', { amount: formatMoney(depositFor(form[m.id].membership_type)) }) }}</span>
          <label v-if="m.deposit_status !== 'paid'" class="inline-flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
            <input v-model="form[m.id].deposit_paid_cash" type="checkbox" class="w-4 h-4 accent-emerald-600" />
            {{ t('fines.deposit.paidCashNow') }}
          </label>
        </div>

        <!-- The desk confirms it really saw the ID card / letter (saved with the staff name) -->
        <label class="lg:col-span-4 inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
          <input v-model="form[m.id].id_checked" type="checkbox" class="w-4 h-4 accent-emerald-600" />
          {{ t('auth.pending.idChecked') }}
        </label>

        <p v-if="rowErrors[m.id]" class="lg:col-span-4 text-xs font-semibold text-red-600">{{ rowErrors[m.id] }}</p>
      </div>
    </div>

    <!-- ID photo (private: fetched with the staff token, never a public link) -->
    <div v-if="idView.url" class="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" @click="closeId">
      <div class="max-w-3xl w-full" @click.stop>
        <div class="flex items-center justify-between text-white mb-2">
          <p class="font-bold">{{ idView.name }}</p>
          <button type="button" class="px-3 py-1 rounded-lg bg-white/15 cursor-pointer" @click="closeId">{{ t('auth.pending.close') }}</button>
        </div>
        <img :src="idView.url" alt="" class="w-full max-h-[80vh] object-contain rounded-xl bg-white" />
        <p class="text-xs text-white/70 mt-2">{{ t('auth.pending.idDeleted') }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from 'vue-toastification'
import { memberAccountService } from '../services/memberAccountService'
import apiClient from '@/api/axios'
import { formatMoney } from '@/utils/currencyHelper'

const props = defineProps({
  membershipTypes: { type: Array, default: () => [] },
})
const emit = defineEmits(['changed'])

const { t } = useI18n()
const toast = useToast()

const rows = ref([])
const form = reactive({})
const rowErrors = reactive({})
const loading = ref(false)
const busyId = ref(null)

const inputCls =
  'w-full h-10 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 text-base sm:text-sm outline-none focus:border-emerald-600'

// Deposit (Riel) of a membership type, 0 when none
function depositFor(code) {
  return Number(props.membershipTypes.find((mt) => mt.code === code)?.deposit_amount || 0)
}

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString('en-GB') : '—'
}

function firstError(error) {
  const data = error.response?.data
  const fieldErrors = data?.errors ? Object.values(data.errors)[0]?.[0] : null
  return fieldErrors || data?.message || 'Error'
}

async function load() {
  loading.value = true
  try {
    const { data } = await memberAccountService.pending({ per_page: 50 })
    rows.value = data.data || []
    rows.value.forEach((m) => {
      form[m.id] = {
        membership_type: m.membership_type || props.membershipTypes[0]?.code || 'student',
        student_id: m.student_id || '',
        deposit_paid_cash: false,
        id_checked: false,
      }
    })
  } finally {
    loading.value = false
  }
}

async function approve(m) {
  busyId.value = m.id
  rowErrors[m.id] = ''
  try {
    const payload = { membership_type: form[m.id].membership_type, deposit_paid_cash: form[m.id].deposit_paid_cash, id_checked: form[m.id].id_checked }
    if (form[m.id].student_id.trim()) payload.student_id = form[m.id].student_id.trim()
    const { data } = await memberAccountService.approve(m.id, payload)
    toast.success(data.message)
    rows.value = rows.value.filter((r) => r.id !== m.id)
    emit('changed')
  } catch (error) {
    rowErrors[m.id] = firstError(error)
  } finally {
    busyId.value = null
  }
}

const idView = reactive({ url: '', name: '' })

async function viewId(m) {
  try {
    const { data } = await apiClient.get(`/member-accounts/${m.id}/id-document`, { responseType: 'blob' })
    closeId()
    idView.url = URL.createObjectURL(data)
    idView.name = m.user?.name || ''
  } catch {
    toast.error(t('auth.pending.idMissing'))
  }
}

function closeId() {
  if (idView.url) URL.revokeObjectURL(idView.url)
  idView.url = ''
}

async function reject(m) {
  if (!window.confirm(t('auth.pending.rejectConfirm'))) return
  const reason = window.prompt(t('auth.pending.rejectReason')) || ''
  busyId.value = m.id
  try {
    const { data } = await memberAccountService.reject(m.id, reason)
    toast.success(data.message)
    rows.value = rows.value.filter((r) => r.id !== m.id)
    emit('changed')
  } catch (error) {
    rowErrors[m.id] = firstError(error)
  } finally {
    busyId.value = null
  }
}

onMounted(load)
</script>
