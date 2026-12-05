<template>
  <!-- 05/12: QR that students / outside readers scan with their phone to sign up by themselves.
       Print it for the door / desk, or download a picture for Facebook / Telegram. -->
  <div class="space-y-5 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] lg:pb-12">
    <div class="flex items-center gap-3">
      <button type="button" @click="goBack" :aria-label="t('visits.registerQr.back')"
        class="w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/10 shadow-2xs cursor-pointer">←</button>
      <div>
        <h1 class="text-2xl font-black text-slate-900 dark:text-white">{{ t('visits.registerQr.title') }}</h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{{ t('visits.registerQr.subtitle') }}</p>
      </div>
    </div>

    <!-- The address phones will open -->
    <div class="bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-white/10 p-4 shadow-2xs space-y-2">
      <label class="block text-[11px] font-bold text-slate-500 dark:text-slate-400">{{ t('visits.registerQr.address') }}</label>
      <input v-model.trim="baseUrl" class="w-full h-10 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 text-sm font-mono outline-none focus:border-emerald-600" />
      <p v-if="isLocal" class="text-[11px] font-semibold text-amber-700 dark:text-amber-300">⚠️ {{ t('visits.registerQr.localWarning') }}</p>
      <p v-else-if="lanOnly" class="text-[11px] text-slate-500 dark:text-slate-400">ℹ️ {{ t('visits.registerQr.lanHint') }}</p>
    </div>

    <div class="grid gap-4 md:grid-cols-2">
      <div v-for="p in posters" :key="p.key" class="bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 shadow-2xs flex flex-col items-center text-center gap-3">
        <span class="px-3 py-1 rounded-full text-xs font-black" :class="p.badge">{{ p.label }}</span>
        <img v-if="qr[p.key]" :src="qr[p.key]" alt="" class="w-52 h-52 rounded-xl bg-white p-2 border border-slate-200" />
        <p class="text-[11px] font-mono text-slate-500 break-all">{{ urlOf(p) }}</p>
        <p class="text-xs text-slate-600 dark:text-slate-300">{{ p.hint }}</p>
        <div class="grid grid-cols-2 gap-2 w-full">
          <button type="button" @click="printPoster(p)" class="px-3 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer">🖨️ {{ t('visits.registerQr.print') }}</button>
          <button type="button" @click="downloadPng(p)" class="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 cursor-pointer">⬇️ {{ t('visits.registerQr.download') }}</button>
        </div>
        <button type="button" @click="copy(p)" class="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer">{{ copied === p.key ? '✓ ' + t('visits.registerQr.copied') : t('visits.registerQr.copyLink') }}</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import QRCode from 'qrcode'
import { useBrandingStore } from '@/stores/brandingStore'

const { t } = useI18n()
const router = useRouter()
const branding = useBrandingStore()

/* global __DEV_LAN_IP__ */
// Phones cannot open "localhost": use VITE_PUBLIC_URL, else this laptop's Wi-Fi IP (dev), else this address.
const isLocalhost = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname)
const devLanIp = typeof __DEV_LAN_IP__ !== 'undefined' ? __DEV_LAN_IP__ : ''
const defaultUrl = (
  import.meta.env.VITE_PUBLIC_URL && !/localhost/.test(import.meta.env.VITE_PUBLIC_URL)
    ? import.meta.env.VITE_PUBLIC_URL
    : isLocalhost && devLanIp
      ? `${window.location.protocol}//${devLanIp}${window.location.port ? `:${window.location.port}` : ''}`
      : window.location.origin
).replace(/\/$/, '')

const baseUrl = ref(localStorage.getItem('registerQr.base') || defaultUrl)
const isLocal = computed(() => /localhost|127\.0\.0\.1/.test(baseUrl.value))
const lanOnly = computed(() => /\/\/(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))/.test(baseUrl.value))

const libraryName = computed(() => [branding.siteName, branding.siteNameAccent].filter(Boolean).join(' '))

const posters = computed(() => [
  { key: 'all', path: '/register', label: t('visits.registerQr.everyone'), hint: t('visits.registerQr.everyoneHint'),
    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300', color: '#14532d' },
  { key: 'external', path: '/register?origin=external', label: t('visits.registerQr.external'), hint: t('visits.registerQr.externalHint'),
    badge: 'bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300', color: '#6b21a8' },
])

const urlOf = (p) => `${baseUrl.value.replace(/\/$/, '')}${p.path}`
const qr = reactive({})
const copied = ref('')

async function makeQrs() {
  localStorage.setItem('registerQr.base', baseUrl.value)
  for (const p of posters.value) {
    qr[p.key] = await QRCode.toDataURL(urlOf(p), { width: 600, margin: 1, errorCorrectionLevel: 'M' })
  }
}
watch(baseUrl, makeQrs, { immediate: true })

function goBack() {
  if (window.history.state?.back) return router.back()
  router.push({ name: 'member-list' })
}

async function copy(p) {
  try {
    await navigator.clipboard.writeText(urlOf(p))
    copied.value = p.key
    setTimeout(() => (copied.value = ''), 1500)
  } catch {
    // clipboard blocked: the link is shown under the QR anyway
  }
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

// A4 poster for the door / desk
function printPoster(p) {
  const steps = [t('visits.registerQr.step1'), t('visits.registerQr.step2'), t('visits.registerQr.step3')]
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>QR</title><style>
    @page{size:A4;margin:0}*{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'Kantumruy Pro','Noto Sans Khmer',Arial,sans-serif;width:210mm;height:297mm;display:flex;flex-direction:column;align-items:center;text-align:center;padding:18mm 16mm;color:#0f172a}
    .lib{font-size:14pt;font-weight:800;letter-spacing:1px;color:${p.color}}
    h1{font-size:30pt;margin:6mm 0 2mm;line-height:1.3}.sub{font-size:14pt;color:#475569}
    .tag{display:inline-block;margin-top:5mm;padding:2mm 6mm;border-radius:20mm;background:${p.color};color:#fff;font-weight:800;font-size:13pt}
    img{width:120mm;height:120mm;margin:8mm 0 4mm;border:2mm solid ${p.color};border-radius:6mm;padding:3mm}
    ol{text-align:left;font-size:13pt;line-height:1.9;margin-top:4mm}.url{font-family:monospace;font-size:10pt;color:#64748b;margin-top:3mm;word-break:break-all}
  </style></head><body>
    <div class="lib">${esc(libraryName.value)}</div>
    <h1>${esc(t('visits.registerQr.posterTitle'))}</h1><div class="sub">${esc(t('visits.registerQr.posterSub'))}</div>
    <div class="tag">${esc(p.label)}</div>
    <img src="${qr[p.key]}" alt="">
    <ol>${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
    <div class="url">${esc(urlOf(p))}</div>
    <script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`
  const win = window.open('', '_blank')
  if (!win) return
  win.document.open(); win.document.write(html); win.document.close()
}

// 1080×1350 picture for Facebook / Telegram posts
async function downloadPng(p) {
  const W = 1080, H = 1350
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const g = c.getContext('2d')
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H)
  g.fillStyle = p.color; g.fillRect(0, 0, W, 230)
  g.fillStyle = '#ffffff'; g.textAlign = 'center'
  g.font = '800 40px "Kantumruy Pro", "Noto Sans Khmer", Arial'; g.fillText(libraryName.value, W / 2, 95)
  g.font = '700 56px "Kantumruy Pro", "Noto Sans Khmer", Arial'; g.fillText(t('visits.registerQr.posterTitle'), W / 2, 175)
  const img = new Image()
  img.src = qr[p.key]
  await img.decode()
  g.drawImage(img, (W - 640) / 2, 300, 640, 640)
  g.fillStyle = p.color; g.font = '800 44px "Kantumruy Pro", "Noto Sans Khmer", Arial'; g.fillText(p.label, W / 2, 1020)
  g.fillStyle = '#334155'; g.font = '500 32px "Kantumruy Pro", "Noto Sans Khmer", Arial'
  g.fillText(t('visits.registerQr.posterSub'), W / 2, 1090)
  g.fillStyle = '#64748b'; g.font = '500 26px monospace'; g.fillText(urlOf(p), W / 2, 1180)
  const a = document.createElement('a')
  a.href = c.toDataURL('image/png')
  a.download = `register-qr-${p.key}.png`
  a.click()
}
</script>
