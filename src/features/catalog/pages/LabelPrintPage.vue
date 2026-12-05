<template>
  <!-- 05/12: print barcode stickers for book copies (only the ones not printed yet, by default) -->
  <div class="space-y-5 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] lg:pb-12">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
      <!-- Back: to the book it came from, else the previous page / book list -->
      <button type="button" @click="goBack" :aria-label="t('catalog.labels.back')"
        class="w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center flex-shrink-0 rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/10 hover:text-slate-800 dark:hover:text-white shadow-2xs cursor-pointer">
        ←
      </button>
      <div class="min-w-0">
        <h1 class="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{{ t('catalog.labels.title') }}</h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{{ t('catalog.labels.subtitle') }}</p>
      </div>
      </div>
      <span class="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-200 text-xs font-black">
        {{ t('catalog.labels.unprintedCount', { n: unprintedTotal }) }}
      </span>
    </div>

    <!-- Filters + sheet settings -->
    <div :class="card + ' grid gap-3 md:grid-cols-[1.4fr_auto_1fr_auto_auto] md:items-end'">
      <label class="block">
        <span :class="label">{{ t('catalog.labels.search') }}</span>
        <input v-model.trim="search" @keyup.enter="load" :placeholder="t('catalog.labels.searchPlaceholder')" :class="input" />
      </label>
      <label class="inline-flex items-center gap-2 h-10 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
        <input v-model="onlyUnprinted" type="checkbox" class="w-4 h-4 accent-emerald-600" @change="load" />
        {{ t('catalog.labels.onlyUnprinted') }}
      </label>
      <label class="block">
        <span :class="label">{{ t('catalog.labels.sheet') }}</span>
        <select v-model="sheet" :class="input">
          <option v-for="(s, key) in LABEL_SHEETS" :key="key" :value="key">{{ s.name }}</option>
        </select>
      </label>
      <label class="block">
        <span :class="label">{{ t('catalog.labels.startAt') }}</span>
        <input v-model.number="startAt" type="number" min="1" :max="perSheet" :class="input + ' w-24'" />
      </label>
      <label class="inline-flex items-center gap-2 h-10 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
        <input v-model="withQr" type="checkbox" class="w-4 h-4 accent-emerald-600" />
        {{ t('catalog.labels.withQr') }}
      </label>
    </div>

    <p v-if="bookTitle" class="text-xs font-bold text-slate-600 dark:text-slate-300">
      📘 {{ bookTitle }} · <router-link :to="{ name: 'book-labels' }" class="text-emerald-700 dark:text-emerald-300 underline">{{ t('catalog.labels.allBooks') }}</router-link>
    </p>

    <!-- After printing: confirm the stickers came out right, then they leave the "not printed" list -->
    <div v-if="justPrinted.length" class="rounded-2xl border border-emerald-300 dark:border-emerald-400/30 bg-emerald-50 dark:bg-emerald-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
      <p class="text-sm font-bold text-emerald-900 dark:text-emerald-100">{{ t('catalog.labels.confirmPrinted', { n: justPrinted.length }) }}</p>
      <div class="flex gap-2">
        <button type="button" @click="markPrinted" :disabled="busy" class="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50">{{ t('catalog.labels.yesPrinted') }}</button>
        <button type="button" @click="justPrinted = []" class="px-4 py-2 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">{{ t('catalog.labels.notYet') }}</button>
      </div>
    </div>

    <!-- Copies -->
    <div class="bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden shadow-2xs">
      <div class="p-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-white/10">
        <label class="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
          <input type="checkbox" class="w-4 h-4 accent-emerald-600" :checked="allSelected" :indeterminate.prop="someSelected" @change="toggleAll" />
          {{ t('catalog.labels.selected', { n: selected.size, total: rows.length }) }}
        </label>
        <button type="button" :disabled="!selected.size || busy" @click="print"
          class="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black disabled:opacity-50 cursor-pointer">
          🖨️ {{ t('catalog.labels.print', { n: selected.size, pages: pages }) }}
        </button>
      </div>

      <div v-if="loading" class="py-12 text-center">
        <div class="w-7 h-7 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
      </div>
      <p v-else-if="!rows.length" class="py-12 text-center text-sm text-slate-400">{{ onlyUnprinted ? t('catalog.labels.emptyUnprinted') : t('catalog.labels.empty') }}</p>
      <div v-else class="divide-y divide-slate-100 dark:divide-white/10 max-h-[60vh] overflow-y-auto">
        <label v-for="c in rows" :key="c.id" class="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer">
          <input type="checkbox" class="w-4 h-4 accent-emerald-600" :checked="selected.has(c.id)" @change="toggle(c.id)" />
          <span class="font-mono text-xs font-bold text-slate-900 dark:text-white w-36 shrink-0">{{ c.barcode }}</span>
          <span class="flex-1 min-w-0 truncate text-sm text-slate-700 dark:text-slate-200">{{ c.book?.title }}</span>
          <span class="text-xs text-slate-500 w-16 shrink-0">{{ c.shelf_location || c.book?.shelf_location || '—' }}</span>
          <span class="text-[10px] font-bold w-24 shrink-0 text-right" :class="c.label_printed_at ? 'text-emerald-600' : 'text-amber-600'">
            {{ c.label_printed_at ? '✓ ' + day(c.label_printed_at) : t('catalog.labels.notPrinted') }}
          </span>
        </label>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useToast } from 'vue-toastification'
import apiClient from '@/api/axios'
import { printLabels, LABEL_SHEETS } from '@/utils/printLabels'
import { useBrandingStore } from '@/stores/brandingStore'

const { t } = useI18n()
const toast = useToast()
const route = useRoute()
const router = useRouter()

function goBack() {
  if (route.query.book_id) return router.push({ name: 'book-detail', params: { id: route.query.book_id } })
  if (window.history.state?.back) return router.back()
  router.push({ name: 'book-list' })
}
const branding = useBrandingStore()

const card = 'bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-white/10 p-4 shadow-2xs'
const label = 'block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1'
const input = 'w-full h-10 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 text-sm outline-none focus:border-emerald-600'

const rows = ref([])
const unprintedTotal = ref(0)
const loading = ref(false)
const busy = ref(false)
const search = ref('')
const onlyUnprinted = ref(true)
const sheet = ref(localStorage.getItem('labels.sheet') || '3x8')
const startAt = ref(1)
const withQr = ref(true)
const selected = ref(new Set())
const justPrinted = ref([])

const bookId = computed(() => route.query.book_id || '')
const bookTitle = computed(() => (bookId.value && rows.value[0]?.book?.title) || '')
const perSheet = computed(() => LABEL_SHEETS[sheet.value].cols * LABEL_SHEETS[sheet.value].rows)
const pages = computed(() => Math.ceil(((startAt.value || 1) - 1 + selected.value.size) / perSheet.value) || 0)
const allSelected = computed(() => rows.value.length > 0 && selected.value.size === rows.value.length)
const someSelected = computed(() => selected.value.size > 0 && !allSelected.value)

const day = (d) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })

watch(sheet, (v) => localStorage.setItem('labels.sheet', v))

async function load() {
  loading.value = true
  try {
    const { data } = await apiClient.get('/book-copies/labels', {
      params: { book_id: bookId.value || undefined, unprinted: onlyUnprinted.value ? 1 : undefined, search: search.value || undefined },
    })
    rows.value = data.data || []
    unprintedTotal.value = data.unprinted || 0
    selected.value = new Set(rows.value.map((c) => c.id)) // everything shown is selected by default
  } catch (e) {
    toast.error(e.response?.data?.message || 'Error')
  } finally {
    loading.value = false
  }
}

function toggle(id) {
  const s = new Set(selected.value)
  s.has(id) ? s.delete(id) : s.add(id)
  selected.value = s
}
function toggleAll() {
  selected.value = allSelected.value ? new Set() : new Set(rows.value.map((c) => c.id))
}

async function print() {
  const chosen = rows.value.filter((c) => selected.value.has(c.id))
  const ok = await printLabels(
    chosen.map((c) => ({ barcode: c.barcode, title: c.book?.title, shelf: c.shelf_location || c.book?.shelf_location })),
    { sheet: sheet.value, startAt: startAt.value, withQr: withQr.value, library: [branding.siteName, branding.siteNameAccent].filter(Boolean).join(' ') },
  )
  if (!ok) return toast.error(t('catalog.labels.popupBlocked'))
  justPrinted.value = chosen.map((c) => c.id)
}

async function markPrinted() {
  busy.value = true
  try {
    await apiClient.post('/book-copies/labels/printed', { ids: justPrinted.value })
    toast.success(t('catalog.labels.marked', { n: justPrinted.value.length }))
    justPrinted.value = []
    startAt.value = 1
    await load()
  } catch (e) {
    toast.error(e.response?.data?.message || 'Error')
  } finally {
    busy.value = false
  }
}

watch(bookId, load)
onMounted(load)
</script>
