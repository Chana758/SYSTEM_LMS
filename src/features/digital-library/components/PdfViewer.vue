<template>
  <div class="space-y-2 pdf-root" @contextmenu.prevent>
    <!-- scrollbar-gutter keeps the scrollbar's space reserved, so the page width never jumps -->
    <div
      ref="box"
      class="pdf-box bg-gray-900 dark:bg-slate-950 rounded-2xl border border-transparent dark:border-white/10 overflow-auto flex p-2 sm:p-4"
      style="height: 70dvh;"
    >
      <p v-if="error" class="m-auto text-rose-400 text-sm">{{ error }}</p>
      <p v-else-if="!pdf" class="m-auto text-gray-400 text-sm">{{ t('digitalLibrary.reader.loading') }}</p>

      <!-- m-auto centres the page but still lets every edge scroll into view when zoomed in -->
      <div
        v-show="pdf && !error"
        class="pdf-page relative m-auto shrink-0 bg-white select-none overflow-hidden"
        :style="{ width: cssWidth + 'px', height: cssHeight + 'px' }"
      >
        <canvas ref="canvas" class="block"></canvas>
        <!-- Clipped inside the page: the rotated layer never makes the reader scroll -->
        <div v-if="watermarkText" class="wm" aria-hidden="true">
          <div class="wm-layer">
            <span v-for="i in 90" :key="i">{{ watermarkText }}</span>
          </div>
        </div>
      </div>
    </div>

    <div v-if="pdf && !error" class="flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-sm font-black text-slate-700 dark:text-slate-200">
      <div class="flex items-center gap-2">
        <button type="button" class="px-4 py-2 rounded-xl bg-emerald-600 text-white disabled:opacity-40" :disabled="page <= 1" :aria-label="t('digitalLibrary.reader.previous')" @click="go(page - 1)">‹</button>
        <span class="tabular-nums">{{ page }} / {{ total }}</span>
        <button type="button" class="px-4 py-2 rounded-xl bg-emerald-600 text-white disabled:opacity-40" :disabled="page >= total" :aria-label="t('digitalLibrary.reader.next')" @click="go(page + 1)">›</button>
      </div>

      <div class="flex items-center gap-1">
        <button type="button" :class="toolClass(false)" :disabled="scale <= MIN_SCALE" :title="t('digitalLibrary.reader.zoomOut')" :aria-label="t('digitalLibrary.reader.zoomOut')" @click="zoom(1 / ZOOM_STEP)">−</button>
        <span class="w-14 text-center text-xs tabular-nums">{{ Math.round(scale * 100) }}%</span>
        <button type="button" :class="toolClass(false)" :disabled="scale >= MAX_SCALE" :title="t('digitalLibrary.reader.zoomIn')" :aria-label="t('digitalLibrary.reader.zoomIn')" @click="zoom(ZOOM_STEP)">+</button>
      </div>

      <div class="flex items-center gap-1">
        <button type="button" :class="toolClass(mode === 'page')" :aria-pressed="mode === 'page'" @click="setMode('page')">{{ t('digitalLibrary.reader.fitPage') }}</button>
        <button type="button" :class="toolClass(mode === 'width')" :aria-pressed="mode === 'width'" @click="setMode('width')">{{ t('digitalLibrary.reader.fitWidth') }}</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, shallowRef, watch, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import * as pdfjsLib from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import debounce from 'lodash/debounce'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

const props = defineProps({
  fileUrl: { type: String, default: '' },
  // Sent with every request for the file (the login token): there is no shareable link
  httpHeaders: { type: Object, default: () => ({}) },
  watermarkText: { type: String, default: '' },
  initialPage: { type: Number, default: 1 },
})
const emit = defineEmits(['page-change', 'error'])

const MIN_SCALE = 0.25
const MAX_SCALE = 5
const ZOOM_STEP = 1.25
// Browsers refuse very large canvases (iOS ~16.7M pixels): lower the sharpness, not the size
const MAX_CANVAS_PIXELS = 16_000_000

const { t } = useI18n()
const box = ref(null)
const canvas = ref(null)
const pdf = shallowRef(null)
const page = ref(1)
const total = ref(0)
const error = ref('')
const cssWidth = ref(0)
const cssHeight = ref(0)
const mode = ref('page') // page | width | custom; "fit page" by default
const scale = ref(1) // the scale shown now (CSS pixels per PDF point)
let customScale = 1
let renderTask = null
// pdfjs 6 removed PDFDocumentProxy.destroy(): free a document through its loading task.
let loadingTask = null
let resizeObserver = null

const toolClass = (active) => [
  'px-3 py-2 rounded-xl text-xs border-2 transition-colors disabled:opacity-40',
  active
    ? 'bg-emerald-600 border-emerald-600 text-white'
    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-white/15 hover:border-emerald-500',
]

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
  const task = pdfjsLib.getDocument({ url: props.fileUrl, httpHeaders: props.httpHeaders })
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
    emit('error', e)
  }
}

/** Room for the page inside the box: without its padding (the scrollbar space is already excluded). */
function availableSize() {
  const el = box.value
  if (!el) return { width: 600, height: 800 }
  const cs = getComputedStyle(el)
  const width = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
  const height = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
  return { width: Math.max(width, 50), height: Math.max(height, 50) }
}

function scaleFor(base) {
  if (mode.value === 'custom') return customScale
  const room = availableSize()
  const fitWidth = room.width / base.width
  return mode.value === 'width' ? fitWidth : Math.min(fitWidth, room.height / base.height)
}

async function render() {
  if (!pdf.value || !canvas.value) return
  if (renderTask) renderTask.cancel()
  const p = await pdf.value.getPage(page.value)
  const base = p.getViewport({ scale: 1 })
  const s = Math.min(Math.max(scaleFor(base), MIN_SCALE), MAX_SCALE)
  scale.value = s

  // Whole CSS pixels (rounded down) so the page never sticks out by a fraction and adds a scrollbar
  const w = Math.floor(base.width * s)
  const h = Math.floor(base.height * s)
  let dpr = window.devicePixelRatio || 1
  if (w * h * dpr * dpr > MAX_CANVAS_PIXELS) dpr = Math.sqrt(MAX_CANVAS_PIXELS / (w * h))
  const viewport = p.getViewport({ scale: s * dpr })

  const c = canvas.value
  c.width = Math.floor(viewport.width)
  c.height = Math.floor(viewport.height)
  cssWidth.value = w
  cssHeight.value = h
  c.style.width = w + 'px'
  c.style.height = h + 'px'

  renderTask = p.render({ canvasContext: c.getContext('2d'), viewport })
  try {
    await renderTask.promise
  } catch (e) {
    // a newer render replaced this one; ignore
  }
}

function toTop() {
  if (box.value) box.value.scrollTo({ top: 0, left: 0 })
}

function go(n) {
  if (n < 1 || n > total.value) return
  page.value = n
  toTop()
  render()
  emit('page-change', n, total.value)
}

function zoom(factor) {
  customScale = Math.min(Math.max(scale.value * factor, MIN_SCALE), MAX_SCALE)
  mode.value = 'custom'
  render()
}

function setMode(m) {
  mode.value = m
  toTop()
  render()
}

const rerender = debounce(() => render(), 150)

watch(() => props.fileUrl, load)
onMounted(() => {
  load()
  // The box also changes size without a window resize (sidebar, phone rotation)
  resizeObserver = new ResizeObserver(() => { if (mode.value !== 'custom') rerender() })
  if (box.value) resizeObserver.observe(box.value)
})
onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  rerender.cancel()
  closeDocument()
  pdf.value = null
})
</script>

<style scoped>
.pdf-box {
  scrollbar-gutter: stable;
}
.wm {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
/* Twice the page in each direction, so the -30° rotation still covers every corner */
.wm-layer {
  position: absolute;
  left: -50%;
  top: -50%;
  width: 200%;
  height: 200%;
  display: flex;
  flex-wrap: wrap;
  align-content: space-around;
  justify-content: space-around;
  transform: rotate(-30deg);
}
/*
 * Readable on light AND dark pages without hiding the text: a see-through slate colour
 * (shows on white) with a faint light outline (shows on black). Both stay light enough
 * that the book's text underneath is still easy to read.
 */
.wm-layer span {
  font-size: 14px;
  font-weight: 700;
  white-space: nowrap;
  padding: 22px 28px;
  color: rgba(71, 85, 105, 0.3);
  text-shadow:
    0 0 1px rgba(255, 255, 255, 0.45),
    0 0 3px rgba(255, 255, 255, 0.3);
}
@media print {
  .pdf-root { display: none !important; }
}
</style>
