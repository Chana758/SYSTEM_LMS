<template>
  <!-- 05/12: the same password standard the server checks (8+ chars, A-Z, a-z, 0-9, symbol) -->
  <ul v-if="password" class="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] font-semibold -mt-1">
    <li v-for="r in rules" :key="r.key" :class="r.ok ? 'text-emerald-700' : 'text-slate-400'">
      {{ r.ok ? '✓' : '○' }} {{ $t('auth.passwordRules.' + r.key) }}
    </li>
    <li v-if="confirm !== null && confirm !== ''" :class="confirm === password ? 'text-emerald-700' : 'text-rose-600'">
      {{ confirm === password ? '✓' : '✗' }} {{ $t('auth.passwordRules.match') }}
    </li>
  </ul>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  password: { type: String, default: '' },
  confirm: { type: String, default: null },
})

const rules = computed(() => [
  { key: 'length', ok: props.password.length >= 8 && props.password.length <= 64 },
  { key: 'upper', ok: /[A-Z]/.test(props.password) },
  { key: 'lower', ok: /[a-z]/.test(props.password) },
  { key: 'number', ok: /\d/.test(props.password) },
  { key: 'symbol', ok: /[^A-Za-z0-9]/.test(props.password) },
])
</script>

<script>
/** True when the password meets every rule (use it to block submit early). */
export function passwordIsStrong(p = '') {
  return p.length >= 8 && p.length <= 64 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p) && /[^A-Za-z0-9]/.test(p)
}
</script>
