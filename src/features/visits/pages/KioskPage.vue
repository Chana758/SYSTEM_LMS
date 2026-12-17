<template>
  <!-- B4.5 (Sam): the tablet at the library door. Scan a card (USB scanner or camera) to come in / go out. -->
  <div class="min-h-screen bg-gradient-to-br from-emerald-950 via-slate-900 to-emerald-900 text-white flex flex-col select-none">
    <!-- Top bar -->
    <header class="flex flex-wrap items-center justify-between gap-4 px-6 sm:px-10 py-5">
      <div>
        <p class="text-xs uppercase tracking-widest text-emerald-300/80">{{ device?.location || t('visits.kiosk.library') }}</p>
        <h1 class="text-xl sm:text-2xl font-black">{{ device?.name || 'Smart Nexus' }}</h1>
      </div>

      <!-- Switch between entrance/exit scanning and self-checkout on a two-way kiosk -->
      <div v-if="device?.mode === 'both'" class="flex items-center gap-2 bg-white/10 p-1.5 rounded-2xl border border-white/15">
        <button
          type="button"
          @click="selfOpen = false"
          class="px-5 py-2.5 rounded-xl text-sm font-black transition cursor-pointer"
          :class="!selfOpen ? 'bg-emerald-500 text-slate-950 shadow-md' : 'text-white/80 hover:text-white'"
        >
          🚪 ស្កេនចូល / ចេញ
        </button>
        <button
          type="button"
          @click="openSelf"
          class="px-5 py-2.5 rounded-xl text-sm font-black transition cursor-pointer"
          :class="selfOpen ? 'bg-amber-400 text-amber-950 shadow-md' : 'text-white/80 hover:text-white'"
        >
          📚 ខ្ចីដោយខ្លួនឯង (PIN)
        </button>
      </div>

      <div class="text-right">
        <p class="text-3xl sm:text-4xl font-black tabular-nums">{{ clock }}</p>
        <p class="text-xs text-emerald-200/70">{{ today }}</p>
      </div>
    </header>

    <!-- Self-checkout kiosk (mode "checkout"), or opened from a two-way kiosk -->
    <SelfCheckout v-if="device?.mode === 'checkout' || selfOpen" :closable="device?.mode !== 'checkout'" @close="selfOpen = false" />

    <!-- Main -->
    <main v-else class="flex-1 grid lg:grid-cols-2 gap-6 px-6 sm:px-10 pb-6">
      <section class="flex flex-col items-center justify-center text-center gap-6">
        <div class="w-40 h-40 sm:w-48 sm:h-48 rounded-[2.5rem] bg-white/10 border border-white/15 flex items-center justify-center">
          <QrCodeIcon class="w-24 h-24 text-emerald-300" />
        </div>
        <div>
          <h2 class="text-3xl sm:text-4xl font-black leading-tight">{{ t('visits.kiosk.scanTitle') }}</h2>
          <p class="mt-3 text-emerald-100/80 text-lg">{{ t('visits.kiosk.scanHint') }}</p>
        </div>

        <div class="flex flex-wrap justify-center gap-3">
          <button v-if="device?.mode !== 'exit'" type="button" @click="guestOpen = true"
            class="px-6 py-4 rounded-2xl bg-white text-emerald-900 font-black text-lg cursor-pointer active:scale-95 transition">
            {{ t('visits.kiosk.imGuest') }}
          </button>
          <button v-if="device?.mode !== 'entrance'" type="button" @click="openGuestList"
            class="px-6 py-4 rounded-2xl bg-white/10 border border-white/20 font-bold text-lg cursor-pointer active:scale-95 transition">
            {{ t('visits.kiosk.guestLeaving') }}
          </button>
          <button type="button" @click="cameraOn = !cameraOn"
            class="px-6 py-4 rounded-2xl bg-white/10 border border-white/20 font-bold text-lg cursor-pointer active:scale-95 transition">
            {{ cameraOn ? t('visits.kiosk.cameraOff') : t('visits.kiosk.cameraOn') }}
          </button>
        </div>

        <!-- #8: people from outside can sign up on their phone while standing here -->
        <div v-if="device && device.mode !== 'exit'" class="flex items-center gap-4 rounded-3xl bg-white/10 border border-white/15 p-4 text-left max-w-md">
          <div class="bg-white p-2 rounded-xl shrink-0"><QrcodeVue :value="registerUrl" :size="128" level="M" /></div>
          <div>
            <p class="text-lg font-black">{{ t('visits.kiosk.joinTitle') }}</p>
            <p class="text-sm text-emerald-100/80 mt-1">{{ t('visits.kiosk.joinHint') }}</p>
            <p class="text-xs text-emerald-100/50 mt-1 font-mono break-all">{{ registerHost }}</p>
          </div>
        </div>
      </section>

      <section class="flex flex-col gap-5 justify-center">
        <div v-if="cameraOn" class="rounded-3xl overflow-hidden">
          <CameraScanner continuous auto-start :dedupe-ms="4000" @detected="submit" />
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div class="rounded-3xl bg-white/10 border border-white/15 p-6">
            <p class="text-sm text-emerald-200/80">{{ t('visits.kiosk.insideNow') }}</p>
            <p class="text-5xl font-black tabular-nums mt-1">{{ occupancy.inside ?? 0 }}</p>
          </div>
          <div class="rounded-3xl bg-white/10 border border-white/15 p-6">
            <p class="text-sm text-emerald-200/80">{{ t('visits.kiosk.seatsFree') }}</p>
            <p class="text-5xl font-black tabular-nums mt-1">
              {{ occupancy.free ?? '—' }}<span v-if="occupancy.capacity" class="text-xl text-emerald-200/60"> / {{ occupancy.capacity }}</span>
            </p>
          </div>
        </div>

        <p class="text-sm text-emerald-100/60 text-center lg:text-left">
          {{ t('visits.kiosk.hours', { open: settings.library_open_time || '—', close: settings.library_close_time || '—' }) }}
        </p>
      </section>
    </main>

    <footer class="px-6 sm:px-10 pb-4 flex items-center justify-between text-xs text-emerald-100/40">
      <span>{{ t('visits.kiosk.privacy') }}</span>
      <button type="button" @click="openStaffExit" class="underline cursor-pointer">{{ t('visits.kiosk.signOut') }}</button>
    </footer>

    <!-- Only a librarian or admin can take the tablet off the door -->
    <div v-if="exitOpen" class="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4">
      <form @submit.prevent="staffExit" class="w-full max-w-sm rounded-3xl bg-white text-slate-900 p-6 space-y-3">
        <h3 class="text-xl font-black">🔒 {{ t('visits.kiosk.staffExitTitle') }}</h3>
        <p class="text-sm text-slate-500">{{ t('visits.kiosk.staffExitHint') }}</p>
        <input v-model.trim="exitForm.login" type="email" autocomplete="off" :placeholder="t('visits.kiosk.staffEmail')"
          class="w-full h-11 rounded-xl border border-slate-300 px-3 outline-none focus:border-emerald-600" />
        <input v-model="exitForm.password" type="password" autocomplete="off" :placeholder="t('visits.kiosk.staffPassword')"
          class="w-full h-11 rounded-xl border border-slate-300 px-3 outline-none focus:border-emerald-600" />
        <p v-if="exitError" class="text-sm text-rose-600">{{ exitError }}</p>
        <div class="flex gap-2 justify-end pt-1">
          <button type="button" @click="exitOpen = false" class="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold cursor-pointer">{{ t('visits.cancel') }}</button>
          <button type="submit" :disabled="exitBusy || !exitForm.login || !exitForm.password" class="px-4 py-2 rounded-xl bg-rose-600 disabled:opacity-40 text-white text-sm font-bold cursor-pointer">{{ t('visits.kiosk.signOut') }}</button>
        </div>
      </form>
    </div>

    <!-- Result overlay -->
    <transition name="fade">
      <div v-if="result" class="fixed inset-0 z-50 flex items-center justify-center p-6" :class="overlayClass" @click="result = null">
        <div class="text-center max-w-2xl">
          <component :is="resultIcon" class="w-28 h-28 mx-auto mb-6" />
          <p v-if="result.person?.name" class="text-4xl sm:text-5xl font-black">{{ result.person.name }}</p>
          <p v-if="result.person?.name_en || result.person?.class_name" class="text-xl mt-2 opacity-80">{{ [result.person.name_en, result.person.class_name].filter(Boolean).join(' · ') }}</p>
          <div v-if="result.person?.is_external || result.person?.via === 'school_card'" class="mt-3 flex justify-center gap-2">
            <span v-if="result.person.is_external" class="px-4 py-1.5 rounded-full bg-purple-600 text-white text-lg font-black ring-2 ring-white/60">{{ t('visits.kiosk.external') }}</span>
            <span v-if="result.person.via === 'school_card'" class="px-4 py-1.5 rounded-full bg-white/20 text-lg font-bold">{{ t('visits.method.school_card') }}</span>
          </div>
          <p class="text-2xl sm:text-3xl font-bold mt-6 leading-snug">{{ result.message }}</p>
          <p v-if="result.notice?.message" class="mt-6 text-lg bg-black/20 rounded-2xl px-5 py-4">{{ result.notice.message }}</p>
          <!-- Idea 3: reminder at the door -->
          <div v-if="result.reminders" class="mt-6 text-left bg-black/25 rounded-2xl px-5 py-4 space-y-2">
            <p class="text-lg font-black">⏰ {{ t('visits.kiosk.reminderTitle') }}</p>
            <p v-for="(l, i) in result.reminders.loans" :key="i" class="text-lg flex justify-between gap-4">
              <span class="truncate">{{ l.title }}</span>
              <span class="whitespace-nowrap font-bold" :class="l.late ? 'text-amber-200' : ''">{{ l.late ? t('visits.kiosk.late') : t('visits.kiosk.dueOn', { date: dm(l.due_date) }) }}</span>
            </p>
            <p v-if="result.reminders.unpaid_fines_khr > 0" class="text-lg font-bold">{{ t('visits.kiosk.finesDue', { amount: formatMoney(result.reminders.unpaid_fines_khr) }) }}</p>
          </div>
          <!-- #3: leaving with books borrowed today: staff can match what they carry -->
          <div v-if="result.borrowed_today?.length" class="mt-6 text-left bg-white text-slate-900 rounded-2xl px-5 py-4">
            <p class="text-lg font-black mb-2">📚 {{ t('visits.kiosk.borrowedToday', { n: result.borrowed_today.length }) }}</p>
            <ul class="space-y-2">
              <li v-for="(b, i) in result.borrowed_today" :key="i" class="flex items-center gap-3">
                <img v-if="b.cover_image" :src="coverUrl(b.cover_image)" alt="" class="w-9 h-12 rounded object-cover" />
                <span class="flex-1 min-w-0 font-bold truncate">{{ b.title }}</span>
                <span class="text-sm text-slate-500 whitespace-nowrap">{{ t('visits.kiosk.dueOn', { date: dm(b.due_date) }) }}</span>
              </li>
            </ul>
          </div>
          <p v-if="result.door" class="mt-6 text-lg font-semibold opacity-90">🚪 {{ t('visits.kiosk.doorOpen') }}</p>
          <!-- 05/12: card not working (being updated, not linked yet, unknown): come in with the phone -->
          <div v-if="result.action === 'denied' && PHONE_FALLBACK.includes(result.code)" class="mt-6 flex items-center gap-5 bg-white text-slate-900 rounded-3xl p-5 text-left" @click.stop>
            <div class="shrink-0 bg-white p-1 rounded-xl"><QrcodeVue :value="myCardUrl" :size="150" level="M" /></div>
            <div>
              <p class="text-xl font-black">📱 {{ t('visits.kiosk.phoneTitle') }}</p>
              <ol class="mt-2 text-base space-y-1 list-decimal list-inside text-slate-700">
                <li>{{ t('visits.kiosk.phone1') }}</li>
                <li>{{ t('visits.kiosk.phone2') }}</li>
                <li>{{ t('visits.kiosk.phone3') }}</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- Guest form -->
    <div v-if="guestOpen" class="fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-4">
      <form @submit.prevent="submitGuest" class="w-full max-w-lg rounded-3xl bg-white text-slate-900 p-6 sm:p-8 space-y-4">
        <h3 class="text-2xl font-black">{{ t('visits.kiosk.guestTitle') }}</h3>
        <label class="block">
          <span class="text-sm font-semibold text-slate-600">{{ t('visits.kiosk.guestName') }} *</span>
          <input v-model.trim="guest.name" required maxlength="120"
            class="mt-1 w-full h-14 rounded-2xl border border-slate-300 px-4 text-lg outline-none focus:border-emerald-600" />
        </label>
        <label class="block">
          <span class="text-sm font-semibold text-slate-600">{{ t('visits.kiosk.guestPhone') }}</span>
          <input v-model.trim="guest.phone" inputmode="tel" maxlength="30"
            class="mt-1 w-full h-14 rounded-2xl border border-slate-300 px-4 text-lg outline-none focus:border-emerald-600" />
        </label>
        <div>
          <span class="text-sm font-semibold text-slate-600">{{ t('visits.kiosk.guestPurpose') }}</span>
          <div class="mt-2 grid grid-cols-2 gap-2">
            <button v-for="p in purposes" :key="p" type="button" @click="guest.purpose = p"
              class="h-12 rounded-xl border font-semibold cursor-pointer"
              :class="guest.purpose === p ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300'">
              {{ t('visits.purpose.' + p) }}
            </button>
          </div>
        </div>
        <div class="flex gap-3 pt-2">
          <button type="button" @click="closeGuest" class="flex-1 h-14 rounded-2xl border border-slate-300 font-bold cursor-pointer">{{ t('visits.cancel') }}</button>
          <button type="submit" :disabled="busy || !guest.name" class="flex-1 h-14 rounded-2xl bg-emerald-600 text-white font-black disabled:opacity-50 cursor-pointer">{{ t('visits.kiosk.guestSubmit') }}</button>
        </div>
      </form>
    </div>

    <!-- Guests leaving -->
    <div v-if="guestListOpen" class="fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-4">
      <div class="w-full max-w-lg rounded-3xl bg-white text-slate-900 p-6 sm:p-8">
        <h3 class="text-2xl font-black mb-4">{{ t('visits.kiosk.guestLeavingTitle') }}</h3>
        <p v-if="!guests.length" class="text-slate-500 py-6 text-center">{{ t('visits.kiosk.noGuests') }}</p>
        <ul v-else class="max-h-[50vh] overflow-y-auto divide-y divide-slate-100">
          <li v-for="g in guests" :key="g.id">
            <button type="button" @click="guestOut(g)" class="w-full flex items-center justify-between py-4 text-left cursor-pointer">
              <span class="text-lg font-bold">{{ g.guest_name }}</span>
              <span class="text-sm text-slate-500">{{ t('visits.kiosk.since', { time: hm(g.check_in_at) }) }}</span>
            </button>
          </li>
        </ul>
        <button type="button" @click="guestListOpen = false" class="mt-4 w-full h-14 rounded-2xl border border-slate-300 font-bold cursor-pointer">{{ t('visits.close') }}</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  QrCodeIcon, CheckCircleIcon, ArrowRightOnRectangleIcon, InformationCircleIcon, XCircleIcon,
} from '@heroicons/vue/24/outline'
import CameraScanner from '@/features/scanner/components/CameraScanner.vue'
import QrcodeVue from 'qrcode.vue'
import { publicUrl } from '@/utils/publicUrl'
import SelfCheckout from '../components/SelfCheckout.vue'
import { coverUrl } from '@/utils/coverUrl'
import { soundService } from '@/features/scanner/services/soundService'
import { useAuthStore } from '@/features/auth/store/authStore'
import { visitService } from '../services/visitService'
import { announce, configureVoice } from '../services/kioskVoice'
import { formatMoney } from '@/utils/currencyHelper'

const { t, locale } = useI18n()
const authStore = useAuthStore()

const device = ref(null)
const settings = ref({})
const occupancy = ref({})
const result = ref(null)
const busy = ref(false)
const cameraOn = ref(false)
const guestOpen = ref(false)
const guestListOpen = ref(false)
const selfOpen = ref(false)
// Must be an address the visitor's phone can open (not localhost)
const registerUrl = publicUrl('/register')
const registerHost = registerUrl.replace(/^https?:\/\//, '')
const guests = ref([])
const guest = ref({ name: '', phone: '', purpose: 'read' })
const purposes = ['read', 'research', 'meeting', 'other']

const now = ref(new Date())
const clock = computed(() => now.value.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }))
const today = computed(() => now.value.toLocaleDateString(locale.value === 'km' ? 'km-KH' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))
const hm = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '')
const dm = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : '')

const overlayClass = computed(() => ({
  in: 'bg-emerald-600',
  already_in: 'bg-teal-700',
  out: 'bg-sky-700',
  not_in: 'bg-amber-600',
  guest: 'bg-emerald-600',
  guest_out: 'bg-sky-700',
  denied: 'bg-rose-700',
}[result.value?.action] || 'bg-slate-800'))

const resultIcon = computed(() => ({
  in: CheckCircleIcon,
  guest: CheckCircleIcon,
  already_in: InformationCircleIcon,
  out: ArrowRightOnRectangleIcon,
  guest_out: ArrowRightOnRectangleIcon,
  not_in: InformationCircleIcon,
  denied: XCircleIcon,
}[result.value?.action] || InformationCircleIcon))

let resultTimer = null
const VOICE_KEY = { in: 'welcome', out: 'goodbye', already_in: 'already_in', not_in: 'not_in', guest: 'guest', guest_out: 'goodbye', denied: 'denied' }

// Card refusals where the phone QR is the quick way in
const PHONE_FALLBACK = ['CARD_UNKNOWN', 'SCHOOL_CARD_NOT_ISSUED', 'SCHOOL_CARD_OFF', 'CARD_EXPIRED']
const myCardUrl = publicUrl('/my-card')

function show(data, ms = 4000) {
  if (data.action === 'denied' && PHONE_FALLBACK.includes(data.code)) ms = Math.max(ms, 20000) // time to scan with the phone
  if (data.reminders) ms = Math.max(ms, 8000) // give time to read the reminder
  if (data.borrowed_today?.length) ms = Math.max(ms, 10000)
  announce(VOICE_KEY[data.action] || 'denied', {
    name: data.person?.name || '',
    lang: locale.value === 'en' ? 'en' : 'km',
    reminder: !!data.reminders?.loans?.length,
  })
  result.value = data
  clearTimeout(resultTimer)
  resultTimer = setTimeout(() => (result.value = null), ms)
}

async function submit(code) {
  if (busy.value || !code || guestOpen.value) return
  busy.value = true
  try {
    const { data } = await visitService.kioskScan(code)
    occupancy.value = data.occupancy || occupancy.value
    data.action === 'in' || data.action === 'out' ? soundService.success() : soundService.notFound()
    show(data)
  } catch (e) {
    soundService.error()
    show({ action: 'denied', code: e.response?.data?.code, message: e.response?.data?.message || t('visits.kiosk.offline') }, 5000)
  } finally {
    busy.value = false
  }
}

// USB / Bluetooth scanners type the code very fast and press Enter.
// Keys more than 80 ms apart are a person typing, so the buffer starts again.
let buffer = ''
let lastKey = 0
function onKey(e) {
  // The self-checkout screen reads the scanner itself
  if (exitOpen.value || guestOpen.value || guestListOpen.value || selfOpen.value || device.value?.mode === 'checkout') return
  const t0 = Date.now()
  if (t0 - lastKey > 80) buffer = ''
  lastKey = t0
  if (e.key === 'Enter') {
    if (buffer.length >= 6) submit(buffer)
    buffer = ''
    return
  }
  if (e.key.length === 1) buffer += e.key
}

async function submitGuest() {
  busy.value = true
  try {
    const { data } = await visitService.kioskGuest(guest.value)
    occupancy.value = data.occupancy || occupancy.value
    soundService.success()
    closeGuest()
    show({ action: 'guest', message: data.message })
  } catch (e) {
    show({ action: 'denied', message: e.response?.data?.message || t('visits.kiosk.offline') })
  } finally {
    busy.value = false
  }
}

function closeGuest() {
  guestOpen.value = false
  guest.value = { name: '', phone: '', purpose: 'read' }
}

async function openGuestList() {
  guestListOpen.value = true
  try {
    guests.value = (await visitService.kioskGuests()).data
  } catch {
    guests.value = []
  }
}

async function guestOut(g) {
  try {
    const { data } = await visitService.kioskGuestOut(g.id)
    occupancy.value = data.occupancy || occupancy.value
    guestListOpen.value = false
    show({ action: 'guest_out', message: data.message })
  } catch (e) {
    show({ action: 'denied', message: e.response?.data?.message || t('visits.kiosk.offline') })
  }
}

async function refresh() {
  try {
    const { data } = await visitService.kioskMe()
    device.value = data.device
    settings.value = data.settings
    occupancy.value = data.occupancy
    configureVoice({
      enabled: data.settings.kiosk_voice_enabled !== false,
      name: data.settings.kiosk_voice_name !== false,
      volume: data.settings.kiosk_voice_volume ?? 80,
    })
  } catch {
    /* keep the last values; the next scan shows the error */
  }
}

function openSelf() {
  result.value = null
  cameraOn.value = false
  selfOpen.value = true
}

// Leaving the kiosk needs a staff login, so a visitor can't switch the door off
const exitOpen = ref(false)
const exitBusy = ref(false)
const exitError = ref('')
const exitForm = ref({ login: '', password: '' })

function openStaffExit() {
  exitForm.value = { login: '', password: '' }
  exitError.value = ''
  exitOpen.value = true
}

async function staffExit() {
  exitBusy.value = true
  exitError.value = ''
  try {
    await visitService.kioskSignOut(exitForm.value.login, exitForm.value.password)
    authStore._clearSession()
    window.location.assign('/kiosk/setup')
  } catch (e) {
    exitError.value = e.response?.data?.message || t('visits.error')
    exitForm.value.password = ''
  } finally {
    exitBusy.value = false
  }
}

let clockTimer = null
let refreshTimer = null
onMounted(() => {
  refresh()
  window.addEventListener('keydown', onKey)
  clockTimer = setInterval(() => (now.value = new Date()), 1000)
  refreshTimer = setInterval(refresh, 60000)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  clearInterval(clockTimer)
  clearInterval(refreshTimer)
  clearTimeout(resultTimer)
})
</script>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity .2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
