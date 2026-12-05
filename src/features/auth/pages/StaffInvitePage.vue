<template>
  <!-- 05/12: a new librarian opens the admin's invite link and sets their own e-mail and password -->
  <div class="min-h-[100dvh] bg-slate-900 flex items-center justify-center p-4">
    <div class="w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 sm:p-8 space-y-5">
      <div class="text-center">
        <div class="w-14 h-14 rounded-2xl bg-emerald-100 flex items-center justify-center mx-auto mb-3 text-2xl">🪪</div>
        <h1 class="text-2xl font-black text-slate-900">{{ $t('auth.staffInvite.title') }}</h1>
        <p v-if="invite" class="text-xs text-slate-500 mt-1">{{ $t('auth.staffInvite.subtitle', { name: invite.name }) }}<span v-if="invite.position"> · {{ invite.position }}</span></p>
      </div>

      <div v-if="loading" class="py-8 text-center"><div class="w-7 h-7 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div></div>

      <p v-else-if="invalid" class="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-semibold text-rose-700">{{ invalid }}</p>

      <form v-else @submit.prevent="accept" class="space-y-3.5">
        <AuthField v-model="form.name" :label="$t('auth.name')" :icon="UserIcon" autocomplete="name" :error="errors.name" />
        <AuthField v-model="form.email" :label="$t('auth.email')" type="email" placeholder="name@example.com" autocomplete="email" :icon="EnvelopeIcon" :error="errors.email" />
        <AuthField v-model="form.phone" :label="$t('auth.phone')" type="tel" :icon="PhoneIcon" autocomplete="tel" :error="errors.phone" />
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <AuthField v-model="form.password" :label="$t('auth.password')" type="password" autocomplete="new-password" :icon="LockClosedIcon" :error="errors.password" />
          <AuthField v-model="form.password_confirmation" :label="$t('auth.confirmPassword')" type="password" autocomplete="new-password" :icon="LockClosedIcon" :error="errors.password_confirmation" />
        </div>
        <PasswordRules :password="form.password" :confirm="form.password_confirmation" />
        <p v-if="errors.general" class="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">{{ errors.general }}</p>
        <button type="submit" :disabled="busy" class="w-full h-12 rounded-xl bg-[#17664b] hover:bg-[#0f5139] text-white text-sm font-bold disabled:opacity-60 cursor-pointer">
          {{ busy ? '…' : $t('auth.staffInvite.submit') }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { UserIcon, EnvelopeIcon, PhoneIcon, LockClosedIcon } from '@heroicons/vue/24/outline'
import apiClient from '@/api/axios'
import AuthField from '../components/AuthField.vue'
import PasswordRules from '../components/PasswordRules.vue'
import { useAuthStore } from '../store/authStore'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const token = String(route.params.token || '')
const invite = ref(null)
const invalid = ref('')
const loading = ref(true)
const busy = ref(false)
const errors = ref({})
const form = reactive({ name: '', email: '', phone: '', password: '', password_confirmation: '' })

onMounted(async () => {
  try {
    const { data } = await apiClient.get(`/staff-invites/${token}/check`)
    invite.value = data
    form.name = data.name
  } catch (e) {
    invalid.value = e.response?.data?.message || t('auth.staffInvite.invalid')
  } finally {
    loading.value = false
  }
})

async function accept() {
  busy.value = true
  errors.value = {}
  try {
    const { data } = await apiClient.post(`/staff-invites/${token}/accept`, { ...form })
    authStore._setSession(data.user, data.access_token, null)
    router.push({ name: 'dashboard' })
  } catch (e) {
    const d = e.response?.data
    const flat = {}
    for (const [k, v] of Object.entries(d?.errors || {})) flat[k] = Array.isArray(v) ? v[0] : v
    if (!Object.keys(flat).length) flat.general = d?.message || 'Error'
    errors.value = flat
  } finally {
    busy.value = false
  }
}
</script>
