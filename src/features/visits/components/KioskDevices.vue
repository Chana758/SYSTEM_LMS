<template>
  <!-- Admin: tablets at the door and the door controller next to each -->
  <div>
    <div class="flex items-start justify-between gap-3 mb-4">
      <div>
        <h2 class="text-lg font-bold text-gray-800 dark:text-white mb-1">{{ t('visits.devices.title') }}</h2>
        <p class="text-sm text-gray-400 dark:text-slate-400">{{ t('visits.devices.subtitle') }}</p>
      </div>
      <button type="button" @click="startCreate" class="shrink-0 px-4 py-2 rounded-xl bg-green-700 hover:bg-green-800 text-white text-sm font-semibold cursor-pointer">+ {{ t('visits.devices.add') }}</button>
    </div>

    <!-- Pair a tablet: 6-digit code + QR, 10 minutes, one use -->
    <div v-if="pairing" data-pair-panel class="mb-4 scroll-mt-24 rounded-2xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-900/20 dark:border-emerald-700 p-4 text-emerald-900 dark:text-emerald-100">
      <div class="flex flex-wrap items-center gap-5">
        <div class="bg-white p-2 rounded-xl"><QrcodeVue :value="pairUrl" :size="140" level="M" /></div>
        <div class="space-y-1 min-w-0">
          <p class="font-bold">🖥 {{ pairing.name }}</p>
          <p class="text-4xl font-black tracking-[0.3em] tabular-nums">{{ pairing.code }}</p>
          <p class="text-sm">{{ t('visits.devices.pairHow') }}</p>
          <p class="text-xs break-all"><code>{{ setupUrl }}</code></p>
          <p class="text-xs" :class="pairLeft > 0 ? '' : 'text-rose-600 font-bold'">
            {{ pairLeft > 0 ? t('visits.devices.pairLeft', { m: Math.floor(pairLeft / 60), s: String(pairLeft % 60).padStart(2, '0') }) : t('visits.devices.pairExpired') }}
          </p>
        </div>
      </div>
      <button type="button" @click="pairing = null" class="mt-3 text-xs underline cursor-pointer">{{ t('visits.devices.pairDone') }}</button>
    </div>

    <!-- One-time secret -->
    <div v-if="secret" class="mb-4 rounded-2xl border border-amber-300 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-700 p-4 text-sm text-amber-900 dark:text-amber-100 space-y-1">
      <p class="font-bold">{{ t('visits.devices.onceOnly') }}</p>
      <p v-if="secretFor" class="font-bold text-base">🖥 {{ secretFor }}</p>
      <p v-for="(v, k) in secret" :key="k" class="break-all flex items-center gap-2 flex-wrap">
        <span class="font-semibold">{{ t('visits.devices.secret.' + k) }}:</span>
        <code class="tabular-nums">{{ v }}</code>
        <button type="button" @click="copy(v)" class="px-2 py-0.5 rounded-md border border-amber-300 dark:border-amber-700 text-[11px] font-semibold cursor-pointer">{{ t('visits.devices.copy') }}</button>
      </p>
      <button type="button" @click="secret = null; secretFor = ''" class="mt-2 text-xs underline cursor-pointer">{{ t('visits.devices.saved') }}</button>
    </div>

    <!-- The list could not be loaded: show it, instead of pretending there are no kiosks -->
    <div v-if="loadError" class="mb-4 rounded-2xl border border-rose-300 bg-rose-50 dark:bg-rose-900/20 dark:border-rose-700 p-4 text-sm text-rose-800 dark:text-rose-200 flex flex-wrap items-center justify-between gap-3">
      <span>{{ loadError }}</span>
      <button type="button" @click="load" class="px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-700 text-xs font-semibold cursor-pointer">{{ t('visits.devices.retry') }}</button>
    </div>

    <p v-if="loading" class="text-sm text-gray-400 py-4">…</p>
    <p v-else-if="!loadError && !devices.length" class="text-sm text-gray-400 py-4">{{ t('visits.devices.none') }}</p>
    <div v-else-if="devices.length" class="space-y-3">
      <div v-for="d in devices" :key="d.id" class="rounded-2xl border border-gray-200 dark:border-white/10 p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p class="font-bold text-gray-800 dark:text-white">{{ d.name }} <span class="text-xs font-normal text-gray-400">· {{ t('visits.devices.mode.' + d.mode) }}</span></p>
            <p class="text-xs text-gray-400">{{ d.location }} · {{ d.user?.email }}</p>
          </div>
          <div class="flex gap-2 text-xs">
            <span class="px-2 py-1 rounded-lg" :class="d.online ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'">{{ d.online ? t('visits.devices.online') : t('visits.devices.offline') }}</span>
            <span v-if="d.door_enabled" class="px-2 py-1 rounded-lg" :class="d.door_online ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'">🚪 {{ d.door_online ? t('visits.devices.doorOnline') : t('visits.devices.doorOffline') }}</span>
          </div>
        </div>
        <div class="flex flex-wrap gap-2 mt-3">
          <button type="button" @click="startEdit(d)" class="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-white/10 text-xs font-semibold text-gray-700 dark:text-slate-200 cursor-pointer">{{ t('visits.devices.edit') }}</button>
          <button type="button" @click="pair(d)" class="px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 dark:bg-emerald-900/20 dark:border-emerald-700 text-xs font-semibold text-emerald-800 dark:text-emerald-200 cursor-pointer">🔗 {{ t('visits.devices.pair') }}</button>
          <button type="button" @click="unpair(d)" class="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-white/10 text-xs font-semibold text-gray-700 dark:text-slate-200 cursor-pointer">{{ t('visits.devices.unpair') }}</button>
          <button type="button" @click="doorKey(d)" class="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-white/10 text-xs font-semibold text-gray-700 dark:text-slate-200 cursor-pointer">{{ d.has_door_key ? t('visits.devices.newDoorKey') : t('visits.devices.doorKey') }}</button>
          <button v-if="d.door_enabled" type="button" @click="testDoor(d)" class="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-white/10 text-xs font-semibold text-gray-700 dark:text-slate-200 cursor-pointer">{{ t('visits.devices.testDoor') }}</button>
          <button type="button" @click="remove(d)" class="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-white/10 text-xs font-semibold text-gray-700 dark:text-slate-200 cursor-pointer text-rose-600!">{{ t('visits.devices.delete') }}</button>
        </div>
      </div>
    </div>

    <!-- Form -->
    <form v-if="form" @submit.prevent="save" class="mt-4 rounded-2xl border border-gray-200 dark:border-white/10 p-4 space-y-3">
      <div class="grid sm:grid-cols-2 gap-3">
        <label class="text-xs font-semibold text-gray-500">{{ t('visits.devices.name') }}
          <input v-model.trim="form.name" required maxlength="100" class="mt-1 block w-full h-10 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-slate-900 text-gray-900 dark:text-white px-3 text-sm outline-none focus:border-green-600" />
        </label>
        <label class="text-xs font-semibold text-gray-500">{{ t('visits.devices.location') }}
          <input v-model.trim="form.location" maxlength="150" class="mt-1 block w-full h-10 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-slate-900 text-gray-900 dark:text-white px-3 text-sm outline-none focus:border-green-600" />
        </label>
        <label class="text-xs font-semibold text-gray-500">{{ t('visits.devices.modeLabel') }}
          <select v-model="form.mode" class="mt-1 block w-full h-10 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-slate-900 text-gray-900 dark:text-white px-3 text-sm outline-none focus:border-green-600">
            <option v-for="m in ['both', 'entrance', 'exit', 'checkout']" :key="m" :value="m">{{ t('visits.devices.mode.' + m) }}</option>
          </select>
        </label>
        <label class="text-xs font-semibold text-gray-500">{{ t('visits.devices.pulse') }}
          <input v-model.number="form.door_pulse_ms" type="number" min="500" max="15000" step="500" class="mt-1 block w-full h-10 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-slate-900 text-gray-900 dark:text-white px-3 text-sm outline-none focus:border-green-600" />
        </label>
      </div>
      <label class="flex items-center gap-2 text-sm text-gray-700 dark:text-slate-200">
        <input v-model="form.door_enabled" type="checkbox" class="w-4 h-4" /> {{ t('visits.devices.doorEnabled') }}
      </label>
      <p class="text-xs text-gray-400">{{ t('visits.devices.doorHint') }}</p>
      <div class="flex gap-2 justify-end">
        <button type="button" @click="form = null" class="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-white/10 text-xs font-semibold text-gray-700 dark:text-slate-200 cursor-pointer">{{ t('visits.cancel') }}</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-green-700 text-white text-sm font-semibold cursor-pointer">{{ t('auth.settings.save') }}</button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import QrcodeVue from 'qrcode.vue'
import { publicUrl } from '@/utils/publicUrl'
import { useI18n } from 'vue-i18n'
import { useToast } from 'vue-toastification'
import { visitService } from '../services/visitService'

const { t } = useI18n()
const toast = useToast()
const devices = ref([])
const form = ref(null)
const secret = ref(null)
const secretFor = ref('') // which kiosk the one-time secret belongs to
const loading = ref(false)
const loadError = ref('')

const blank = () => ({ id: null, name: '', location: '', mode: 'both', door_enabled: false, door_pulse_ms: 3000 })

// A failed request must not look like "no kiosks": keep the old list and say what went wrong
async function load() {
  loading.value = true
  loadError.value = ''
  try {
    const { data } = await visitService.devices()
    devices.value = Array.isArray(data) ? data : (data?.data ?? [])
  } catch (e) {
    const status = e.response?.status
    loadError.value = (e.response?.data?.message || t('visits.error')) + (status ? ` (${status})` : '')
    toast.error(loadError.value)
  } finally {
    loading.value = false
  }
}
function startCreate() { form.value = blank() }
function startEdit(d) { form.value = { ...blank(), ...d } }

async function save() {
  const { id, name, location, mode, door_enabled, door_pulse_ms } = form.value
  const payload = { name, location, mode, door_enabled, door_pulse_ms }
  try {
    if (id) {
      await visitService.updateDevice(id, payload)
    } else {
      const { data } = await visitService.createDevice(payload)
      showPair(data.device?.name || payload.name, data)
    }
    form.value = null
    await load()
    toast.success(t('visits.devices.savedOk'))
  } catch (e) {
    toast.error(e.response?.data?.message || t('visits.error'))
  }
}

// Tablets join with a short-lived code; nobody types a kiosk password at the door
const pairing = ref(null)
const nowMs = ref(Date.now())
let tick = null
const setupUrl = publicUrl('/kiosk/setup') // the tablet must be able to open it
const pairUrl = computed(() => (pairing.value ? `${setupUrl}?code=${pairing.value.code}` : setupUrl))
const pairLeft = computed(() => (pairing.value ? Math.max(0, Math.round((pairing.value.expires - nowMs.value) / 1000)) : 0))

function showPair(name, data) {
  pairing.value = { name, code: data.pair_code, expires: new Date(data.pair_expires_at).getTime() }
  clearInterval(tick)
  tick = setInterval(() => (nowMs.value = Date.now()), 1000)
  // the code box sits above the list: bring it into view so it is not missed
  setTimeout(() => document.querySelector('[data-pair-panel]')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
}

async function pair(d) {
  if (d.online && !window.confirm(t('visits.devices.pairConfirm', { name: d.name }))) return
  try {
    const { data } = await visitService.pairCode(d.id)
    showPair(d.name, data)
  } catch (e) {
    toast.error(e.response?.data?.message || t('visits.error'))
  }
}

async function unpair(d) {
  if (!window.confirm(t('visits.devices.unpairConfirm', { name: d.name }))) return
  try {
    const { data } = await visitService.unpair(d.id)
    toast.success(data.message)
    await load()
  } catch (e) {
    toast.error(e.response?.data?.message || t('visits.error'))
  }
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(String(text))
    toast.success(t('visits.devices.copied'))
  } catch {
    toast.error(t('visits.error'))
  }
}

async function doorKey(d) {
  if (d.has_door_key && !window.confirm(t('visits.devices.doorKeyConfirm'))) return
  try {
    const { data } = await visitService.doorKey(d.id)
    secret.value = { device_id: data.device_id, door_key: data.door_key, poll_url: data.poll_url }
    secretFor.value = d.name
    await load()
  } catch (e) {
    toast.error(e.response?.data?.message || t('visits.error'))
  }
}

async function testDoor(d) {
  try {
    const { data } = await visitService.testDoor(d.id)
    data.queued ? toast.success(t('visits.devices.testSent')) : toast.warning(t('visits.devices.testNotSent'))
  } catch (e) {
    toast.error(e.response?.data?.message || t('visits.error'))
  }
}

async function remove(d) {
  if (!window.confirm(t('visits.devices.deleteConfirm', { name: d.name }))) return
  try {
    await visitService.deleteDevice(d.id)
    await load()
  } catch (e) {
    toast.error(e.response?.data?.message || t('visits.error'))
  }
}

onMounted(load)
onBeforeUnmount(() => clearInterval(tick))
</script>