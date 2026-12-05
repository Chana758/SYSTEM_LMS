<template>
  <form @submit.prevent="handleSubmit" class="space-y-4">
    <!-- Name & Email -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label :for="id('name')" :class="labelCls">{{ t('members.form.name') }}</label>
        <input
          :id="id('name')"
          v-model="form.name"
          type="text"
          :class="[inputCls, errs.name ? errBorder : '']"
        />
        <p v-if="errs.name" class="text-rose-500 text-xs font-semibold mt-1">{{ errs.name }}</p>
      </div>

      <div>
        <label :for="id('email')" :class="labelCls">{{ t('members.form.email') }}</label>
        <input
          :id="id('email')"
          v-model="form.email"
          type="email"
          inputmode="email"
          autocapitalize="none"
          :disabled="isEdit"
          :class="[inputCls, 'disabled:bg-slate-100 dark:disabled:bg-slate-800/60 disabled:text-slate-500 dark:disabled:text-slate-500', errs.email ? errBorder : '']"
        />
        <p v-if="errs.email" class="text-rose-500 text-xs font-semibold mt-1">{{ errs.email }}</p>
      </div>
    </div>

    <!-- Password / Confirm Password (Create mode only) -->
    <div v-if="!isEdit" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label :for="id('password')" :class="labelCls">{{ t('members.form.password') }}</label>
        <div class="relative">
        <input
          :id="id('password')"
          v-model="form.password"
          :type="showPw ? 'text' : 'password'"
          autocomplete="new-password"
          :class="[inputCls, 'pr-11', errs.password ? errBorder : '']"
        />
          <button type="button" @click="showPw = !showPw" :aria-label="showPw ? t('members.form.hidePassword') : t('members.form.showPassword')"
            class="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
            <EyeSlashIcon v-if="showPw" class="w-5 h-5" /><EyeIcon v-else class="w-5 h-5" />
          </button>
        </div>
        <p v-if="errs.password" class="text-rose-500 text-xs font-semibold mt-1">{{ errs.password }}</p>
      </div>

      <div>
        <label :for="id('password_confirmation')" :class="labelCls">{{ t('members.form.confirmPassword') }}</label>
        <div class="relative">
        <input
          :id="id('password_confirmation')"
          v-model="form.password_confirmation"
          :type="showPw ? 'text' : 'password'"
          autocomplete="new-password"
          :class="[inputCls, 'pr-11', errs.password_confirmation ? errBorder : '']"
        />
          <button type="button" @click="showPw = !showPw" :aria-label="showPw ? t('members.form.hidePassword') : t('members.form.showPassword')"
            class="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
            <EyeSlashIcon v-if="showPw" class="w-5 h-5" /><EyeIcon v-else class="w-5 h-5" />
          </button>
        </div>
        <p v-if="errs.password_confirmation" class="text-rose-500 text-xs font-semibold mt-1">{{ errs.password_confirmation }}</p>
      </div>
      <div class="sm:col-span-2 mt-1">
        <PasswordRules :password="form.password" :confirm="form.password_confirmation" />
      </div>
    </div>

    <!-- English name & gender -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label :for="id('name_en')" :class="labelCls">{{ t('members.form.nameEn') }}</label>
        <input :id="id('name_en')" v-model="form.name_en" type="text" placeholder="Sok Dara" :class="[inputCls, errs.name_en ? errBorder : '']" />
        <p v-if="errs.name_en" class="text-rose-500 text-xs font-semibold mt-1">{{ errs.name_en }}</p>
      </div>
      <div>
        <label :for="id('gender')" :class="labelCls">{{ t('members.form.gender') }}</label>
        <select :id="id('gender')" v-model="form.gender" :class="inputCls">
          <option value="">—</option>
          <option value="male">{{ t('members.gender.male') }}</option>
          <option value="female">{{ t('members.gender.female') }}</option>
        </select>
      </div>
    </div>

    <!-- MEM1: student ID, class, date of birth (used to activate the account) -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div>
        <label :for="id('student_id')" :class="labelCls">{{ t('members.form.studentId') }}</label>
        <input :id="id('student_id')" v-model.trim="form.student_id" type="text" :class="[inputCls, errs.student_id ? errBorder : '']" />
        <p v-if="errs.student_id" class="text-rose-500 text-xs font-semibold mt-1">{{ errs.student_id }}</p>
      </div>
      <div>
        <label :for="id('class_name')" :class="labelCls">{{ t('members.form.className') }}</label>
        <input :id="id('class_name')" v-model.trim="form.class_name" type="text" placeholder="12A" :class="inputCls" />
      </div>
      <div>
        <label :for="id('dob')" :class="labelCls">{{ t('members.form.dateOfBirth') }}</label>
        <input :id="id('dob')" v-model="form.date_of_birth" type="date" :class="[inputCls, errs.date_of_birth ? errBorder : '']" />
        <p v-if="errs.date_of_birth" class="text-rose-500 text-xs font-semibold mt-1">{{ errs.date_of_birth }}</p>
      </div>
      <label class="sm:col-span-3 flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
        <input v-model="form.has_school_card" type="checkbox" :disabled="!form.student_id" class="mt-0.5 w-4 h-4 accent-emerald-700" />
        <span>
          <span class="font-semibold">{{ t('members.form.hasSchoolCard') }}</span>
          <span class="block text-xs text-slate-500 dark:text-slate-400">{{ t('members.form.hasSchoolCardHint') }}</span>
        </span>
      </label>
    </div>

    <!-- Phone & Identity Card -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label :for="id('phone')" :class="labelCls">{{ t('members.form.phoneNumber') }}</label>
        <input :id="id('phone')" v-model="form.phone" type="tel" inputmode="tel" maxlength="20" :class="[inputCls, errs.phone ? errBorder : '']" />
        <p v-if="errs.phone" class="text-rose-500 text-xs font-semibold mt-1">{{ errs.phone }}</p>
      </div>

      <div>
        <label :for="id('identity')" :class="labelCls">{{ t('members.form.identityCardNo') }}</label>
        <input :id="id('identity')" v-model="form.identity_card_no" type="text" maxlength="30" :class="[inputCls, errs.identity_card_no ? errBorder : '']" />
        <p v-if="errs.identity_card_no" class="text-rose-500 text-xs font-semibold mt-1">{{ errs.identity_card_no }}</p>
      </div>
    </div>

    <!-- Membership Type & Max Borrow Limit -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label :for="id('type')" :class="labelCls">{{ t('members.form.membershipType') }}</label>
        <select
          :id="id('type')"
          v-model="form.membership_type"
          :class="[inputCls, 'disabled:opacity-50', errs.membership_type ? errBorder : '']"
          :disabled="loadingTypes"
        >
          <option v-for="t2 in membershipTypes" :key="t2.code" :value="t2.code" class="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
            {{ t2.label }}
          </option>
        </select>
        <p v-if="errs.membership_type" class="text-rose-500 text-xs font-semibold mt-1">{{ errs.membership_type }}</p>
      </div>

      <div>
        <label :for="id('limit')" :class="labelCls">{{ t('members.form.maxBorrowLimit') }}</label>
        <!-- 05/12: follows the membership type (set in Settings → Membership types), not typed by hand -->
        <input
          :id="id('limit')"
          :value="typeLimit"
          type="number"
          readonly
          tabindex="-1"
          :class="[inputCls, 'bg-slate-100 dark:bg-slate-800 cursor-not-allowed']"
        />
        <p class="text-[11px] text-slate-400 mt-1">{{ t('members.form.limitFromType', { n: typeLimit }) }}</p>
        <p v-if="errs.max_borrow_limit" class="text-rose-500 text-xs font-semibold mt-1">{{ errs.max_borrow_limit }}</p>
      </div>
    </div>

    <!-- Emergency Contact & Status -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label :for="id('emergency')" :class="labelCls">{{ t('members.form.emergencyContact') }}</label>
        <!-- A phone number (the database keeps 20 characters) -->
        <input :id="id('emergency')" v-model="form.emergency_contact" type="tel" inputmode="tel" maxlength="20" :placeholder="t('members.form.emergencyPlaceholder')" :class="[inputCls, errs.emergency_contact ? errBorder : '']" />
        <p v-if="errs.emergency_contact" class="text-rose-500 text-xs font-semibold mt-1">{{ errs.emergency_contact }}</p>
      </div>

      <div v-if="isEdit">
        <label :for="id('status')" :class="labelCls">{{ t('members.form.status') }}</label>
        <select :id="id('status')" v-model="form.status" :class="inputCls">
          <option value="active" class="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">{{ t('members.statusActive') }}</option>
          <option value="inactive" class="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">{{ t('members.statusInactive') }}</option>
          <option value="expired" class="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">{{ t('members.statusExpired') }}</option>
        </select>
      </div>
    </div>

    <!-- Address -->
    <div>
      <label :for="id('address')" :class="labelCls">{{ t('members.form.address') }}</label>
      <textarea :id="id('address')" v-model="form.address" rows="2" maxlength="255" :class="[inputCls, errs.address ? errBorder : '']"></textarea>
      <p v-if="errs.address" class="text-rose-500 text-xs font-semibold mt-1">{{ errs.address }}</p>
    </div>

    <p v-if="errs.general" class="text-rose-500 text-xs font-semibold">{{ errs.general }}</p>
    <!-- Any other server message, so pressing the button never looks like it "did nothing" -->
    <ul v-if="otherErrors.length" class="rounded-xl border border-rose-200 dark:border-rose-400/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 space-y-0.5">
      <li v-for="e in otherErrors" :key="e">• {{ e }}</li>
    </ul>

    <!-- Action Buttons: stacked + full width on phones, inline on larger screens -->
    <div class="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-4 border-t border-slate-200 dark:border-white/10">
      <button
        type="button"
        @click="$emit('cancel')"
        class="w-full sm:w-auto px-4 py-3 sm:py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-sm sm:text-xs font-bold transition cursor-pointer"
      >
        {{ t('common.actions.cancel') }}
      </button>
      <button
        type="submit"
        :disabled="loading"
        class="w-full sm:w-auto px-5 py-3 sm:py-2.5 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white rounded-xl text-sm sm:text-xs font-bold transition shadow-md active:scale-95 disabled:opacity-50 cursor-pointer"
      >
        {{ submitLabel }}
      </button>
    </div>
  </form>
</template>

<script setup>
import { reactive, watch, ref, computed, onMounted } from 'vue'
import { EyeIcon, EyeSlashIcon } from '@heroicons/vue/24/outline'
import PasswordRules from '@/features/auth/components/PasswordRules.vue'
import { useI18n } from 'vue-i18n'
import { membershipTypeService } from '../services/membershipTypeService'

const { t } = useI18n()

const props = defineProps({
  initialData: { type: Object, default: () => ({}) },
  isEdit: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  errors: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['submit', 'cancel'])

// Unique prefix so label[for] <-> input[id] work even if two forms exist on one page.
const uid = 'mf-' + Math.random().toString(36).slice(2, 8)
const id = (name) => `${uid}-${name}`

// Shared field styles.
// Phones: text-base (16px) so iOS Safari does not zoom in on focus, taller fields for thumbs.
// sm and up: compact text-xs look.
const labelCls = 'block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5'
const inputCls =
  'w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-white/15 rounded-xl px-3.5 py-3 sm:py-2.5 text-base sm:text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition'
const errBorder = 'border-rose-500 dark:border-rose-500'

const form = reactive({
  name: '',
  email: '',
  password: '',
  password_confirmation: '',
  phone: '',
  identity_card_no: '',
  emergency_contact: '',
  name_en: '',
  gender: '',
  student_id: '',
  class_name: '',
  date_of_birth: '',
  has_school_card: false,
  membership_type: 'student',
  max_borrow_limit: 3,
  address: '',
  status: 'active',
})

// Client-side errors merged with server errors
const localErrors = reactive({})
const errs = computed(() => {
  // Laravel sends arrays (["message"]); the template wants one string per field
  const flat = {}
  for (const [k, v] of Object.entries({ ...props.errors, ...localErrors })) flat[k] = Array.isArray(v) ? v[0] : v
  return flat
})
const SHOWN = ['name', 'email', 'password', 'password_confirmation', 'name_en', 'student_id', 'date_of_birth', 'membership_type',
  'max_borrow_limit', 'general', 'phone', 'identity_card_no', 'emergency_contact', 'address']
const otherErrors = computed(() => Object.entries(errs.value).filter(([k, v]) => v && !SHOWN.includes(k)).map(([, v]) => v))

const submitLabel = computed(() => {
  if (props.loading) return t('members.form.saving')
  return props.isEdit ? t('members.form.saveChanges') : t('members.form.createMember')
})

const membershipTypes = ref([
  { code: 'student', label: t('members.typeStudent') },
  { code: 'teacher', label: t('members.typeTeacher') },
  { code: 'external', label: t('members.typeExternal') },
])
const loadingTypes = ref(false)
const showPw = ref(false)

// Loan limit of the chosen membership type (teacher 3, student 2, external 1 by default)
const FALLBACK_LIMIT = { teacher: 3, student: 2, external: 1 }
const typeLimit = computed(() => {
  const type = membershipTypes.value.find((mt) => mt.code === form.membership_type)
  return Number(type?.max_books ?? FALLBACK_LIMIT[form.membership_type] ?? 2)
})
watch(typeLimit, (n) => { form.max_borrow_limit = n }, { immediate: true })

async function loadMembershipTypes() {
  loadingTypes.value = true
  try {
    const { data } = await membershipTypeService.getAll(true) // active_only=1
    if (data && data.length) membershipTypes.value = data
  } catch (e) {
    // Keep fallback list if API call fails
  } finally {
    loadingTypes.value = false
  }
}

onMounted(loadMembershipTypes)

watch(
  () => props.initialData,
  (data) => {
    if (data && Object.keys(data).length) {
      Object.assign(form, {
        name: data.user?.name || '',
        email: data.user?.email || '',
        phone: data.user?.phone || '',
        identity_card_no: data.identity_card_no || '',
        emergency_contact: data.emergency_contact || '',
        name_en: data.name_en || '',
        gender: data.gender || '',
        student_id: data.student_id || '',
        class_name: data.class_name || '',
        date_of_birth: (data.date_of_birth || '').slice(0, 10),
        has_school_card: !!data.has_school_card,
        membership_type: data.membership_type || 'student',
        max_borrow_limit: data.max_borrow_limit || 3,
        address: data.address || '',
        status: data.status || 'active',
      })
    }
  },
  { immediate: true }
)

function validate() {
  delete localErrors.max_borrow_limit
  const n = Number(form.max_borrow_limit)
  if (!Number.isInteger(n) || n < 1 || n > 20) {
    localErrors.max_borrow_limit = t('members.form.maxBorrowLimitInvalid', 'Enter a number between 1 and 20')
    return false
  }
  return true
}

// Clear the local error as soon as the user edits the field again
watch(
  () => form.max_borrow_limit,
  () => {
    delete localErrors.max_borrow_limit
  }
)

function handleSubmit() {
  if (!validate()) return
  emit('submit', { ...form })
}
</script>