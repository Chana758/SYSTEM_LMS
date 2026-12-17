<template>
  <!-- Public demo only (VITE_DEMO_PASSWORD is set): one tap logs in with a read-only sample account -->
  <div class="rounded-2xl border border-amber-300 bg-amber-50 p-4">
    <p class="text-[13px] font-black text-amber-900">{{ $t('auth.demoTitle') }}</p>
    <p class="mt-0.5 text-[11px] font-semibold text-amber-800">{{ $t('auth.demoHint') }}</p>
    <div class="mt-3 grid grid-cols-3 gap-2">
      <button
        v-for="account in accounts"
        :key="account.key"
        type="button"
        :disabled="loading"
        @click="$emit('login', { login: account.email, password })"
        class="h-10 rounded-xl border border-amber-300 bg-white text-[12px] font-bold text-slate-800 hover:bg-amber-100 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
      >
        {{ $t(`auth.demo.${account.key}`) }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { DEMO_PASSWORD as password } from '../demo'

defineProps({ loading: { type: Boolean, default: false } })
defineEmits(['login'])

// Created by the backend's DemoSeeder
const accounts = [
  { key: 'admin', email: 'admin@demo-lms.example' },
  { key: 'librarian', email: 'librarian@demo-lms.example' },
  { key: 'member', email: 'member@demo-lms.example' },
]
</script>
