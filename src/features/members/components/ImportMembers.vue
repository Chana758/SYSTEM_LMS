<template>
  <!-- B2.1 (Sam): import students/teachers from Excel; check first, then import -->
  <div class="bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-300 dark:border-white/10 p-4 sm:p-6 shadow-sm space-y-5">
    <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
      <div>
        <h2 class="font-serif text-lg font-black text-slate-900 dark:text-white">{{ t('auth.import.title') }}</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">{{ t('auth.import.subtitle') }}</p>
      </div>
      <button type="button" @click="downloadTemplate"
        class="shrink-0 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer">
        {{ t('auth.import.template') }}
      </button>
    </div>

    <!-- 05/12: new school year — same students, same cards, new class / type / expiry -->
    <label v-if="isAdmin" class="flex items-start gap-2 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-2.5 text-xs cursor-pointer">
      <input v-model="updateExisting" type="checkbox" @change="checked = false; result = null" class="w-4 h-4 mt-0.5 accent-emerald-600" />
      <span>
        <b class="text-slate-800 dark:text-slate-100">{{ t('auth.import.updateExisting') }}</b>
        <span class="block text-slate-500 dark:text-slate-400 mt-0.5">{{ t('auth.import.updateHint') }}</span>
      </span>
    </label>

    <div class="flex flex-col sm:flex-row gap-3 sm:items-center">
      <input ref="fileInput" type="file" accept=".xlsx,.xls,.csv" @change="onFile"
        class="text-sm text-slate-700 dark:text-slate-200 file:mr-3 file:px-4 file:py-2 file:rounded-xl file:border-0 file:bg-slate-100 dark:file:bg-slate-700 file:font-bold file:text-xs cursor-pointer" />
      <button type="button" :disabled="!file || busy" @click="check"
        class="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 dark:bg-slate-600 text-white text-xs font-bold disabled:opacity-40 cursor-pointer">
        {{ t('auth.import.check') }}
      </button>
      <button type="button" :disabled="!canImport || busy" @click="run"
        class="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-40 cursor-pointer">
        {{ busy ? t('auth.import.working') : t('auth.import.run') }}
      </button>
    </div>

    <p v-if="busy" class="text-xs font-semibold text-amber-700 dark:text-amber-300">{{ t('auth.import.wait') }}</p>

    <div v-if="done" class="rounded-xl border border-emerald-300 dark:border-emerald-400/30 bg-emerald-50 dark:bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-800 dark:text-emerald-200">
      ✓ {{ done }}
    </div>

    <div v-if="result && !done" class="space-y-3">
      <div class="flex flex-wrap gap-2 text-xs font-bold">
        <span class="px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">{{ t('auth.import.total') }}: {{ result.total }}</span>
        <span class="px-3 py-1.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300">{{ t('auth.import.valid') }}: {{ result.valid }}</span>
        <span class="px-3 py-1.5 rounded-full bg-red-100 dark:bg-red-500/15 text-red-700 dark:text-red-300">{{ t('auth.import.invalid') }}: {{ result.invalid.length }}</span>
        <span v-if="result.will_create !== undefined" class="px-3 py-1.5 rounded-full bg-sky-100 dark:bg-sky-500/15 text-sky-800 dark:text-sky-300">{{ t('auth.import.willCreate') }}: {{ result.will_create }}</span>
        <span v-if="result.will_update" class="px-3 py-1.5 rounded-full bg-violet-100 dark:bg-violet-500/15 text-violet-800 dark:text-violet-300">{{ t('auth.import.willUpdate') }}: {{ result.will_update }}</span>
      </div>

      <p v-if="result.invalid.length" class="text-xs font-semibold text-red-700 dark:text-red-300">{{ t('auth.import.fixFirst') }}</p>
      <p v-else-if="canImport" class="text-xs font-semibold text-emerald-700 dark:text-emerald-300">{{ t('auth.import.ready') }}</p>

      <div v-if="result.invalid.length" class="overflow-x-auto rounded-xl border border-red-200 dark:border-red-400/20">
        <table class="w-full text-xs">
          <thead class="bg-red-50 dark:bg-red-500/10 text-left">
            <tr>
              <th class="px-3 py-2">{{ t('auth.import.line') }}</th>
              <th class="px-3 py-2">student_id</th>
              <th class="px-3 py-2">name</th>
              <th class="px-3 py-2">{{ t('auth.import.errors') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in result.invalid" :key="row.line" class="border-t border-red-100 dark:border-red-400/10">
              <td class="px-3 py-2 font-bold">{{ row.line }}</td>
              <td class="px-3 py-2">{{ row.data.student_id }}</td>
              <td class="px-3 py-2">{{ row.data.name }}</td>
              <td class="px-3 py-2 text-red-700 dark:text-red-300">{{ row.errors.join(', ') }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useAuthStore } from '@/features/auth/store/authStore'
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from 'vue-toastification'
import * as XLSX from 'xlsx'
import { memberAccountService } from '../services/memberAccountService'

defineProps({
  membershipTypes: { type: Array, default: () => [] },
})
const emit = defineEmits(['imported'])

const { t } = useI18n()
const toast = useToast()

const fileInput = ref(null)
const file = ref(null)
const result = ref(null)
const checked = ref(false)
const busy = ref(false)
const done = ref('') // success message, stays on screen after a real import
const updateExisting = ref(false)
// Updating existing students (new school year) is admin-only; librarians add new members
const isAdmin = useAuthStore().role === 'admin'

const canImport = computed(() => checked.value && result.value && !result.value.invalid.length && result.value.valid > 0)

function onFile(event) {
  file.value = event.target.files?.[0] || null
  result.value = null
  checked.value = false
}

function downloadTemplate() {
  const rows = [
    ['student_id', 'name', 'name_en', 'gender', 'class_name', 'date_of_birth', 'membership_type', 'phone', 'email', 'school_card', 'expiry_date'],
    ['2024001', 'សុខ ដារា', 'Sok Dara', 'ប្រុស', 'CS Y2', '15/03/2005', 'student', '012345678', '', 'yes', '31/10/2027'],
    ['2025117', 'កែវ ពិសី', 'Keo Pisey', 'ស្រី', 'ENG Y1', '04/09/2007', 'student', '', '', 'no', '31/10/2027'],
    ['T-0001', 'ចាន់ សុភា', 'Chan Sophea', 'ស្រី', '', '02/11/1990', 'teacher', '', 'sophea@example.com', '', ''],
  ]
  const sheet = XLSX.utils.aoa_to_sheet(rows)
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, 'members')
  XLSX.writeFile(book, 'members-import-template.xlsx')
}

async function send(dryRun) {
  busy.value = true
  done.value = ''
  try {
    const { data } = await memberAccountService.import(file.value, dryRun, updateExisting.value)
    result.value = data
    return data
  } catch (error) {
    // 422 with row errors still has a result body
    if (error.response?.data?.invalid) {
      result.value = error.response.data
    } else {
      const status = error.response?.status
      const reason = error.response?.data?.message
        || (error.code === 'ECONNABORTED' ? 'Timeout' : error.message)
        || 'Error'
      toast.error(status ? `${reason} (HTTP ${status})` : reason)
    }
    return null
  } finally {
    busy.value = false
  }
}

async function check() {
  const data = await send(true)
  checked.value = !!data
}

async function run() {
  const data = await send(false)
  if (data?.imported) {
    toast.success(data.message)
    done.value = data.message
    checked.value = false
    file.value = null
    if (fileInput.value) fileInput.value.value = ''
    emit('imported')
  }
}
</script>
