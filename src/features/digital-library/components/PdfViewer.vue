<template>
  <div class="space-y-2 pdf-root" @contextmenu.prevent>
    <div
      ref="box"
      class="bg-gray-900 dark:bg-slate-950 rounded-2xl border border-transparent dark:border-white/10 overflow-auto flex justify-center p-2 sm:p-4"
      style="height: 70dvh;"
    >
      <p v-if="error" class="self-center text-rose-400 text-sm">{{ error }}</p>
      <p v-else-if="!pdf" class="self-center text-gray-400 text-sm">{{ t('digitalLibrary.reader.loading') }}</p>

      <div
        v-show="pdf && !error"
        class="relative bg-white select-none"
        :style="{ width: cssWidth + 'px', height: cssHeight + 'px' }"
      >
        <canvas ref="canvas" class="block"></canvas>
        <div v-if="watermarkText" class="wm" aria-hidden="true">
          <span v-for="i in 24" :key="i">{{ watermarkText }}</span>
        </div>
      </div>
    </div>

    <div v-if="pdf && !error" class="flex items-center justify-center gap-4 text-sm font-black text-slate-700 dark:text-slate-200">
      <button type="button" class="px-4 py-2 rounded-xl bg-emerald-600 text-white disabled:opacity-40" :disabled="page <= 1" @click="go(page - 1)">‹</button>
      <span>{{ page }} / {{ total }}</span>
      <button type="button" class="px-4 py-2 rounded-xl bg-emerald-600 text-white disabled:opacity-40" :disabled="page >= total" @click="go(page + 1)">›</button>
    </div>
  </div>
</template>

<script setup>
import { ref, shallowRef, watch, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import * as pdfjsLib from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

const props = defineProps({
  fileUrl: { type: String, default: '' },
  watermarkText: { type: String, default: '' },
  initialPage: { type: Number, default: 1 },
})
const emit = defineEmits(['page-change'])

const { t } = useI18n()
const box = ref(null)
const canvas = ref(null)
const pdf = shallowRef(null)
const page = ref(1)
const total = ref(0)
const error = ref('')
const cssWidth = ref(0)
const cssHeight = ref(0)
let renderTask = null
// pdfjs 6 removed PDFDocumentProxy.destroy(): free a document through its loading task.
let loadingTask = null

function closeDocument() {
  if (renderTask) renderTask.cancel()
  renderTask = null
  if (loadingTask) loadingTask.destroy().catch(() => {})
  loadingTask = null
}

async function load() {
  error.value = ''
  closeDocument()
  pdf.value = null
  if (!props.fileUrl) return
  const task = pdfjsLib.getDocument({ url: props.fileUrl })
  loadingTask = task
  try {
    const doc = await task.promise
    if (task !== loadingTask) return // replaced or unmounted while loading
    pdf.value = doc
    total.value = doc.numPages
    page.value = Math.min(Math.max(props.initialPage, 1), doc.numPages)
    await render()
  } catch (e) {
    if (task !== loadingTask) return // destroyed on purpose, not a failure
    console.error('PDF load failed', e)
    error.value = t('digitalLibrary.reader.noFileToPreview')
  }
}

async function render() {
  if (!pdf.value || !canvas.value) return
  if (renderTask) renderTask.cancel()
  const p = await pdf.value.getPage(page.value)
  const available = (box.value?.clientWidth || 600) - 24
  const base = p.getViewport({ scale: 1 })
  const scale = available / base.width
  const dpr = window.devicePixelRatio || 1
  const viewport = p.getViewport({ scale: scale * dpr })

  const c = canvas.value
  c.width = viewport.width
  c.height = viewport.height
  cssWidth.value = viewport.width / dpr
  cssHeight.value = viewport.height / dpr
  c.style.width = cssWidth.value + 'px'
  c.style.height = cssHeight.value + 'px'

  renderTask = p.render({ canvasContext: c.getContext('2d'), viewport })
  try {
    await renderTask.promise
  } catch (e) {
    // a newer render replaced this one; ignore
  }
}

function go(n) {
  if (n < 1 || n > total.value) return
  page.value = n
  render()
  emit('page-change', n, total.value)
}

watch(() => props.fileUrl, load)
onMounted(() => {
  load()
  window.addEventListener('resize', render)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', render)
  closeDocument()
  pdf.value = null
})
</script>

<style scoped>
.wm {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  display: flex;
  flex-wrap: wrap;
  align-content: space-around;
  justify-content: space-around;
  transform: rotate(-30deg) scale(1.6);
  opacity: 0.18;
}
.wm span {
  font-size: 14px;
  font-weight: 700;
  color: #334155;
  white-space: nowrap;
  padding: 18px 24px;
}
@media print {
  .pdf-root { display: none !important; }
}
</style>