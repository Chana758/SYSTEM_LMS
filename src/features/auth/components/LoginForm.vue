<template>
  <form @submit.prevent="handleSubmit" class="space-y-4">
    <AuthField
      v-model="form.login"
      :label="$t('auth.loginId')"
      type="text"
      :placeholder="$t('auth.loginIdPlaceholder')"
      autocomplete="username"
      :icon="UserIcon"
      :error="errors.login || errors.email"
    />

    <AuthField
      v-model="form.password"
      :label="$t('auth.password')"
      type="password"
      placeholder="••••••••"
      autocomplete="current-password"
      :icon="LockClosedIcon"
      :error="errors.password"
    />

    <p
      v-if="errors.general"
      class="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5"
    >
      {{ errors.general }}
    </p>

    <!-- Kiosk accounts no longer log in here: one tap to the 6-digit code page -->
    <router-link
      v-if="isKioskLogin"
      to="/kiosk/setup"
      class="w-full h-12 rounded-xl border-2 border-[#17664b] text-[#17664b] text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-emerald-50"
    >
      🔢 {{ $t('auth.kioskCodeLink') }}
    </router-link>

    <button
      type="submit"
      :disabled="loading"
      class="w-full h-12 rounded-xl bg-[#17664b] hover:bg-[#0f5139] text-white text-sm font-bold shadow-md shadow-emerald-900/20 transition-all active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer inline-flex items-center justify-center gap-2"
    >
      <span
        v-if="loading"
        class="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"
      ></span>
      {{ loading ? $t('auth.signingIn') : $t('auth.signIn') }}
    </button>
  </form>
</template>

<script setup>
import { reactive, computed } from 'vue'
import { UserIcon, LockClosedIcon } from '@heroicons/vue/24/outline'
import AuthField from './AuthField.vue'

defineProps({
  loading: { type: Boolean, default: false },
  errors: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['submit'])

// B2.4: one box for email, student ID or membership no.
const form = reactive({ login: '', password: '' })

const isKioskLogin = computed(() => /@kiosk\.local\s*$/i.test(form.login))

const handleSubmit = () => emit('submit', { ...form })
</script>