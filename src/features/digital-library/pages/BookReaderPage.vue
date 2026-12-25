<template>
  <div v-if="status === 'ready'" class="space-y-4 sm:space-y-6 pb-12">
    <div class="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-300 dark:border-white/10 p-3 sm:p-6 shadow-lg dark:shadow-black/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 transition-colors">
      <router-link
        :to="{ name: 'library-detail-page', params: { id: store.currentEbook.id } }"
        class="inline-flex items-center gap-2 bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-white/15 hover:border-slate-300 dark:hover:border-white/30 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-2xs w-fit"
      >
        <span>←</span> {{ t('digitalLibrary.reader.backToDetails') }}
      </router-link>

      <h1 class="text-sm font-black text-slate-900 dark:text-white tracking-tight sm:text-left line-clamp-1">
        {{ store.currentEbook.book?.title }}
      </h1>

      <div class="flex sm:justify-end">
        <DownloadButton :ebook="store.currentEbook" class="w-full sm:w-auto" />
      </div>
    </div>

    <div class="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-300 dark:border-white/10 p-2 sm:p-6 md:p-8 shadow-lg dark:shadow-black/30 space-y-6 border-dashed transition-colors">
      <div class="bg-slate-50/70 dark:bg-slate-800/50 rounded-2xl border-2 border-slate-200 dark:border-white/10 p-2 sm:p-6 shadow-2xs overflow-hidden">
        <EbookReader :ebook="store.currentEbook" @error="onReaderError" />
      </div>
    </div>
  </div>

  <!-- B8.3: paid e-book, no pass: our own words and the way to a pass -->
  <div v-else-if="status === 'pass'" class="flex flex-col items-center text-center py-20 px-4 gap-3" role="alert">
    <p class="text-4xl">🎫</p>
    <p class="text-base font-black text-slate-800 dark:text-white">{{ t('digitalLibrary.pass.needPassTitle') }}</p>
    <p class="text-xs text-slate-500 dark:text-slate-400 max-w-md">{{ t('digitalLibrary.pass.needPass') }}</p>
    <div class="flex flex-wrap justify-center gap-2 mt-2">
      <router-link
        :to="{ name: 'ebook-pass-page', query: { book: route.params.id } }"
        class="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-colors"
      >
        {{ t('digitalLibrary.pass.buyToRead') }}
      </router-link>
      <router-link
        :to="{ name: 'library-home-page' }"
        class="inline-flex items-center gap-2 bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-white/15 hover:border-slate-300 dark:hover:border-white/30 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all"
      >
        <span>←</span> {{ t('digitalLibrary.reader.backToLibrary') }}
      </router-link>
    </div>
  </div>

  <!-- Loading failed: say so instead of "Loading" forever -->
  <div v-else-if="status === 'error'" class="flex flex-col items-center text-center py-20 px-4 gap-3" role="alert">
    <p class="text-4xl">📕</p>
    <p class="text-base font-black text-slate-800 dark:text-white">{{ t('digitalLibrary.reader.loadFailed') }}</p>
    <p v-if="errorDetail" class="text-xs text-slate-500 dark:text-slate-400 max-w-md">{{ errorDetail }}</p>
    <div class="flex flex-wrap justify-center gap-2 mt-2">
      <button
        type="button"
        @click="load"
        class="bg-green-700 hover:bg-green-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-colors"
      >
        {{ t('digitalLibrary.reader.tryAgain') }}
      </button>
      <router-link
        :to="{ name: 'library-home-page' }"
        class="inline-flex items-center gap-2 bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-white/15 hover:border-slate-300 dark:hover:border-white/30 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all"
      >
        <span>←</span> {{ t('digitalLibrary.reader.backToLibrary') }}
      </router-link>
    </div>
  </div>

  <div v-else class="text-center py-24 text-slate-400 dark:text-slate-500 font-bold text-xs uppercase tracking-widest">
    {{ t('digitalLibrary.reader.loading') }}
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useLibraryStore } from '../store/libraryStore'
import EbookReader from '../components/EbookReader.vue'
import DownloadButton from '../components/DownloadButton.vue'

const { t } = useI18n()
const route = useRoute()
const store = useLibraryStore()
const status = ref('loading') // loading | ready | pass | error
const errorDetail = ref('')

async function load() {
  status.value = 'loading'
  errorDetail.value = ''

  const id = route.params.id
  const ebook = await store.fetchEbook(id)
  // Also guards against showing the e-book opened before this one
  if (!ebook.success || String(store.currentEbook?.id) !== String(id)) {
    // 404: our own words, not the server's "No query results for model ..."
    errorDetail.value = ebook.status === 404 ? t('digitalLibrary.reader.notFound') : ebook.message || ''
    status.value = 'error'
    return
  }

  // Paid e-book without a pass: do not even try the file (it would answer 402)
  if (store.currentEbook.can_read === false) {
    status.value = 'pass'
    return
  }

  // The viewer then loads the file itself with the login token (/file, inline only;
  // reading works even when downloading is off). The server re-checks access each time.
  status.value = 'ready'
}

// The file itself failed (missing, no access, damaged): same message, Try again, way back
function onReaderError(e) {
  // pdf.js puts the HTTP status on the error, axios (EPUB) on e.response
  const httpStatus = e?.response?.status ?? e?.status
  if (httpStatus === 402) {
    // EBOOK_PASS_REQUIRED (e.g. the pass ended while reading): never the server's text
    status.value = 'pass'
    return
  }
  if (httpStatus === 404) {
    // The e-book itself was found just before, so its file is what is missing
    errorDetail.value = t('digitalLibrary.reader.fileMissing')
  } else {
    const data = e?.response?.data
    let message = ''
    if (data instanceof ArrayBuffer) {
      try { message = JSON.parse(new TextDecoder().decode(data))?.message || '' } catch { /* not JSON */ }
    } else {
      message = data?.message || ''
    }
    errorDetail.value = message
  }
  status.value = 'error'
}

onMounted(load)
</script>