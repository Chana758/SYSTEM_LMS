<template>
  <div class="bg-white dark:bg-slate-800/50 rounded-2xl border border-gray-200 dark:border-white/10 overflow-hidden">
    <!-- EPUB pages render on a white sheet, so keep the reading area light for contrast -->
    <p v-if="failed" class="p-6 text-center text-sm text-red-600 dark:text-red-400" role="alert">{{ t('digitalLibrary.reader.loadFailed') }}</p>
    <div v-show="!failed" ref="viewerEl" class="bg-white" style="height: 70dvh;"></div>
    <div class="flex items-center justify-between px-2 sm:px-4 py-1 border-t border-gray-100 dark:border-white/10">
      <button @click="prev" class="px-3 py-3 text-sm text-gray-500 dark:text-slate-300 hover:text-green-700 dark:hover:text-emerald-300 transition-colors cursor-pointer">‹ {{ t('digitalLibrary.reader.previous') }}</button>
      <span class="text-xs text-gray-400 dark:text-slate-500">{{ Math.round(percentage) }}% {{ t('digitalLibrary.reader.read') }}</span>
      <button @click="next" class="px-3 py-3 text-sm text-gray-500 dark:text-slate-300 hover:text-green-700 dark:hover:text-emerald-300 transition-colors cursor-pointer">{{ t('digitalLibrary.reader.next') }} ›</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import ePub from 'epubjs'
import debounce from 'lodash/debounce'
import { useLibraryStore } from '../store/libraryStore'
import { ebookService } from '../services/ebookService'

const { t } = useI18n()

const props = defineProps({
  ebookId: { type: [Number, String], required: true },
  // last saved chapter, 1-based (saved as last_page, which must be >= 1)
  initialChapter: { type: Number, default: null },
})

const store = useLibraryStore()
const emit = defineEmits(['error'])
const viewerEl = ref(null)
const percentage = ref(0)
const failed = ref(false)

let book = null
let rendition = null

const saveProgress = debounce((location, pct) => {
  // last_page stores the chapter (spine index + 1, since the first chapter is index 0)
  store.saveProgress(props.ebookId, (location?.start?.index ?? 0) + 1, pct)
}, 1500)

let unmounted = false

function fail(e) {
  console.error('EPUB load failed', e)
  failed.value = true
  emit('error', e)
}

onMounted(async () => {
  // Load the file as data with the login token first (no shareable link). Given data,
  // epub.js opens it as a zipped EPUB; given an address without ".epub" it would guess
  // an unzipped folder and ask for .../META-INF/container.xml instead.
  let data
  try {
    ({ data } = await ebookService.fileData(props.ebookId))
  } catch (e) {
    if (!unmounted) fail(e)
    return
  }
  if (unmounted) return

  book = ePub(data)
  book.opened.catch(fail)
  rendition = book.renderTo(viewerEl.value, { width: '100%', height: '100%' })
  // epub.js accepts a spine index here, so reopen at the saved chapter
  rendition.display(props.initialChapter ? props.initialChapter - 1 : undefined)

  book.locations.generate(1000).then(() => {
    rendition.on('relocated', (location) => {
      const pct = book.locations.percentageFromCfi(location.start.cfi) * 100
      percentage.value = pct
      saveProgress(location, pct)
    })
  })
})

onBeforeUnmount(() => {
  unmounted = true
  saveProgress.cancel()
  rendition?.destroy()
  book?.destroy()
})

function next() { rendition?.next() }
function prev() { rendition?.prev() }
</script>