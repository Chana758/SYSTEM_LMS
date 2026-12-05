<template>
  <!-- B6.5 Public catalogue: search books and see what is on the shelf, no login needed -->
  <div class="min-h-dvh bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <header class="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-white/10">
      <div class="max-w-6xl mx-auto px-4 h-14 flex items-center gap-3">
        <img v-if="brand.logoUrl" :src="logo" alt="" class="w-8 h-8 rounded-lg object-cover" />
        <p class="font-black tracking-tight truncate">{{ brand.siteName }} <span class="text-emerald-700 dark:text-emerald-400">{{ brand.siteNameAccent }}</span></p>
        <span class="hidden sm:inline text-xs text-slate-400">· {{ t('catalog.public.title') }}</span>
        <router-link v-if="!auth.isAuthenticated" :to="{ name: 'login', query: { next: '/books' } }"
          class="ml-auto px-3.5 h-9 inline-flex items-center rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold">
          {{ t('catalog.public.login') }}
        </router-link>
        <router-link v-else to="/books" class="ml-auto px-3.5 h-9 inline-flex items-center rounded-xl bg-emerald-700 text-white text-xs font-bold">
          {{ t('catalog.public.openApp') }}
        </router-link>
      </div>
    </header>

    <main class="max-w-6xl mx-auto px-4 py-5 space-y-4">
      <div class="space-y-1">
        <h1 class="text-xl sm:text-2xl font-black">{{ t('catalog.public.heading') }}</h1>
        <p class="text-xs text-slate-500 dark:text-slate-400">{{ t('catalog.public.sub') }}</p>
      </div>

      <div class="flex flex-col sm:flex-row gap-2">
        <input v-model.trim="search" type="search" :placeholder="t('catalog.public.search')"
          class="flex-1 h-11 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-4 text-sm outline-none focus:border-emerald-600" />
        <select v-model="sort" class="h-11 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 px-3 text-sm font-semibold cursor-pointer">
          <option value="new">{{ t('catalog.public.sortNew') }}</option>
          <option value="popular">{{ t('catalog.public.sortPopular') }}</option>
          <option value="title">{{ t('catalog.public.sortTitle') }}</option>
        </select>
        <label class="h-11 inline-flex items-center gap-2 px-3 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 text-xs font-bold cursor-pointer whitespace-nowrap">
          <input v-model="onlyAvailable" type="checkbox" class="w-4 h-4 accent-emerald-600" /> {{ t('catalog.public.onlyAvailable') }}
        </label>
      </div>

      <div class="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
        <button type="button" @click="categoryId = null"
          class="px-3 h-8 rounded-full text-xs font-bold whitespace-nowrap border cursor-pointer"
          :class="categoryId === null ? chipOn : chipOff">{{ t('catalog.public.all') }}</button>
        <button v-for="c in categories" :key="c.id" type="button" @click="categoryId = c.id"
          class="px-3 h-8 rounded-full text-xs font-bold whitespace-nowrap border cursor-pointer"
          :class="categoryId === c.id ? chipOn : chipOff">{{ c.name }} <span class="opacity-60">{{ c.books_count }}</span></button>
      </div>

      <p v-if="!loading" class="text-xs text-slate-500">{{ t('catalog.public.found', { n: total }) }}</p>

      <div v-if="loading && !books.length" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <div v-for="i in 12" :key="i" class="aspect-[2/3] rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse"></div>
      </div>
      <p v-else-if="!books.length" class="py-16 text-center text-sm text-slate-500">📭 {{ t('catalog.public.empty') }}</p>

      <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <button v-for="b in books" :key="b.id" type="button" @click="open(b)"
          class="text-left bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden hover:shadow-lg transition-shadow cursor-pointer">
          <div class="relative aspect-[2/3] bg-slate-100 dark:bg-slate-800">
            <img v-if="b.cover_image" :src="coverUrl(b.cover_image)" :alt="b.title" loading="lazy" class="w-full h-full object-cover" />
            <div v-else class="w-full h-full flex items-center justify-center text-4xl opacity-40">📖</div>
            <span class="absolute bottom-2 left-2 text-[10px] font-black px-2 py-0.5 rounded-md"
              :class="b.available_qty > 0 ? 'bg-emerald-600 text-white' : 'bg-slate-800/90 text-white'">
              {{ b.available_qty > 0 ? t('catalog.public.onShelf', { n: b.available_qty }) : t('catalog.public.out') }}
            </span>
          </div>
          <div class="p-2.5">
            <p class="text-xs font-bold leading-snug line-clamp-2">{{ b.title }}</p>
            <p class="text-[11px] text-slate-500 truncate mt-0.5">{{ b.author }}</p>
          </div>
        </button>
      </div>

      <div v-if="page < lastPage" class="text-center pt-2">
        <button type="button" :disabled="loading" @click="load(page + 1)"
          class="px-5 h-10 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 text-xs font-bold cursor-pointer disabled:opacity-50">
          {{ loading ? '…' : t('catalog.public.more') }}
        </button>
      </div>
    </main>

    <!-- Book detail -->
    <div v-if="current" class="fixed inset-0 z-40 bg-slate-900/60 flex items-end sm:items-center justify-center p-0 sm:p-4" @click.self="current = null">
      <div class="bg-white dark:bg-slate-900 w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[90dvh] overflow-y-auto p-5 space-y-4">
        <div class="flex gap-4">
          <div class="w-24 flex-shrink-0 aspect-[2/3] rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800">
            <img v-if="current.cover_image" :src="coverUrl(current.cover_image)" alt="" class="w-full h-full object-cover" />
            <div v-else class="w-full h-full flex items-center justify-center text-3xl opacity-40">📖</div>
          </div>
          <div class="min-w-0 flex-1">
            <p class="font-black leading-snug">{{ current.title }}</p>
            <p class="text-sm text-slate-500 mt-0.5">{{ current.author }}</p>
            <p v-if="current.category" class="text-[11px] mt-1 inline-block px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800">{{ current.category.name }}</p>
            <p v-if="Number(current.rating_count) > 0" class="text-xs mt-1.5">⭐ {{ Number(current.rating_avg).toFixed(1) }} ({{ current.rating_count }})</p>
          </div>
          <button type="button" @click="current = null" class="self-start text-slate-400 p-1 cursor-pointer">✕</button>
        </div>

        <div class="rounded-xl p-3 text-sm font-bold"
          :class="current.available_qty > 0 ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300' : 'bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300'">
          {{ current.available_qty > 0 ? t('catalog.public.availableLong', { n: current.available_qty, total: current.total_qty }) : t('catalog.public.outLong') }}
          <p v-if="current.shelf_location" class="text-xs font-semibold mt-1">📍 {{ t('catalog.public.shelf') }}: {{ current.shelf_location }}</p>
        </div>

        <dl class="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          <template v-for="row in detailRows" :key="row.k">
            <dt class="text-slate-500">{{ row.k }}</dt><dd class="font-semibold break-words">{{ row.v }}</dd>
          </template>
        </dl>
        <p v-if="current.description" class="text-xs leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">{{ current.description }}</p>

        <router-link :to="auth.isAuthenticated ? `/books/${current.id}` : { name: 'login', query: { next: `/books/${current.id}` } }"
          class="block text-center h-11 leading-[2.75rem] rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-bold">
          {{ current.available_qty > 0 ? t('catalog.public.loginToBorrow') : t('catalog.public.loginToReserve') }}
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import apiClient from '@/api/axios'
import { coverUrl } from '@/utils/coverUrl'
import { useBrandingStore } from '@/stores/brandingStore'
import { useAuthStore } from '@/features/auth/store/authStore'

const { t } = useI18n()
const brand = useBrandingStore()
const auth = useAuthStore()
const logo = computed(() => coverUrl(brand.logoUrl))

const chipOn = 'bg-emerald-700 text-white border-emerald-700'
const chipOff = 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-white/10'

const books = ref([])
const categories = ref([])
const loading = ref(false)
const page = ref(1)
const lastPage = ref(1)
const total = ref(0)
const search = ref('')
const sort = ref('new')
const onlyAvailable = ref(false)
const categoryId = ref(null)
const current = ref(null)

async function load(toPage = 1) {
  loading.value = true
  try {
    const { data } = await apiClient.get('/public/books', {
      params: {
        page: toPage,
        search: search.value || undefined,
        sort: sort.value,
        category_id: categoryId.value || undefined,
        available: onlyAvailable.value ? 1 : undefined,
      },
    })
    books.value = toPage === 1 ? data.data : [...books.value, ...data.data]
    page.value = data.current_page
    lastPage.value = data.last_page
    total.value = data.total
  } catch {
    if (toPage === 1) books.value = []
  } finally {
    loading.value = false
  }
}

let timer = null
watch(search, () => { clearTimeout(timer); timer = setTimeout(() => load(1), 350) })
watch([sort, onlyAvailable, categoryId], () => load(1))

async function open(b) {
  current.value = b
  try {
    const { data } = await apiClient.get(`/public/books/${b.id}`)
    if (current.value?.id === b.id) current.value = data.data
  } catch { /* keep the list data */ }
}

const detailRows = computed(() => {
  const b = current.value || {}
  return [
    [t('catalog.public.publisher'), b.publisher],
    [t('catalog.public.year'), b.publish_year],
    [t('catalog.public.language'), b.language],
    [t('catalog.public.pages'), b.pages],
    ['ISBN', b.isbn],
  ].filter(([, v]) => v).map(([k, v]) => ({ k, v }))
})

onMounted(async () => {
  if (!brand.loaded) brand.init?.()
  load(1)
  try { categories.value = (await apiClient.get('/public/categories')).data.filter((c) => c.books_count > 0) } catch { categories.value = [] }
})
</script>
