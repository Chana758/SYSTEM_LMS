<template>
  <div class="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center z-50 sm:p-4">
    <div
      class="bg-white dark:bg-slate-900 border border-transparent dark:border-white/10 rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 w-full max-w-lg max-h-[92dvh] overflow-y-auto shadow-xl dark:shadow-black/50"
      style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom));"
    >
      <h2 class="text-lg font-bold text-gray-800 dark:text-white mb-1">{{ isEdit ? t('digitalLibrary.formModal.editTitle') : t('digitalLibrary.formModal.addTitle') }}</h2>
      <p class="text-sm text-gray-500 dark:text-slate-400 mb-4">{{ t('digitalLibrary.formModal.subtitle') }}</p>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div v-if="!isEdit" class="relative">
          <label :class="labelClass">{{ t('digitalLibrary.formModal.bookLabel') }}</label>
          <input
            v-model="bookQuery"
            type="text"
            :placeholder="t('digitalLibrary.formModal.searchBookPlaceholder')"
            :class="inputClass"
            @input="debouncedSearch"
            @focus="showResults = true"
          />
          <p v-if="selectedBook" class="text-xs text-green-600 dark:text-emerald-400 mt-1">✓ {{ selectedBook.title }}</p>
          <div v-if="showResults && bookResults.length" class="absolute z-10 mt-1 w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg shadow-lg dark:shadow-black/40 max-h-40 overflow-y-auto">
            <button
              v-for="b in bookResults" :key="b.id" type="button"
              @click="selectBook(b)"
              class="block w-full text-left px-3 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-green-50 dark:hover:bg-white/5"
            >
              {{ b.title }} <span class="text-gray-400 dark:text-slate-500">— {{ b.author }}</span>
            </button>
          </div>
          <!-- Only once a search has finished: never while typing or loading -->
          <div
            v-else-if="showResults && (searchStatus === 'empty' || searchStatus === 'error')"
            class="absolute z-10 mt-1 w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg shadow-lg dark:shadow-black/40 px-3 py-2.5 text-sm"
            role="status"
          >
            <template v-if="searchStatus === 'empty'">
              <p class="font-medium text-slate-700 dark:text-slate-200">{{ t('digitalLibrary.formModal.noBooksFound', { query: searchedQuery }) }}</p>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">{{ t('digitalLibrary.formModal.noBooksFoundHint') }}</p>
            </template>
            <p v-else class="text-red-600 dark:text-red-400">{{ t('digitalLibrary.formModal.bookSearchFailed') }}</p>
          </div>
        </div>

        <div>
          <label :class="labelClass">
            {{ t('digitalLibrary.formModal.fileLabel') }} ({{ isEdit ? t('digitalLibrary.formModal.fileKeepHint') : t('digitalLibrary.formModal.fileNewHint') }})
          </label>
          <input
            ref="fileInput"
            type="file"
            accept=".pdf,.epub,.mobi,application/pdf,application/epub+zip,application/x-mobipocket-ebook"
            @change="handleFileChange"
            :class="[inputClass, 'file:mr-3 file:rounded-md file:border-0 file:bg-emerald-600 file:px-3 file:py-1 file:text-xs file:font-bold file:text-white']"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label :class="labelClass">{{ t('digitalLibrary.formModal.format') }}</label>
            <!-- Follows the chosen file; the server also refuses a file that does not match -->
            <select v-model="form.format" disabled :class="[inputClass, 'dark:[color-scheme:dark] disabled:opacity-70 disabled:cursor-not-allowed']">
              <option value="pdf">PDF</option>
              <option value="epub">EPUB</option>
              <option value="mobi">MOBI</option>
            </select>
            <p class="text-xs text-gray-500 dark:text-slate-400 mt-1">{{ t('digitalLibrary.formModal.formatFromFile') }}</p>
          </div>
          <div>
            <label :class="labelClass">{{ t('digitalLibrary.formModal.accessType') }}</label>
            <select v-model="form.access_type" :class="[inputClass, 'dark:[color-scheme:dark]']">
              <option value="member_only">{{ t('digitalLibrary.detail.accessMembersOnly') }}</option>
              <option value="public">{{ t('digitalLibrary.detail.accessPublic') }}</option>
            </select>
          </div>
        </div>

        <div>
          <label :class="labelClass">{{ t('digitalLibrary.formModal.licenseType') }}</label>
          <select v-model="form.license_type" :class="[inputClass, 'dark:[color-scheme:dark]']">
            <option v-for="l in LICENSES" :key="l" :value="l">{{ t(`digitalLibrary.license.${l}`) }}</option>
          </select>
          <p class="text-xs text-gray-500 dark:text-slate-400 mt-1">{{ t(`digitalLibrary.license.${form.license_type}Hint`) }}</p>
        </div>

        <!-- B8.3: read with an e-book pass; never for public-domain books -->
        <div>
          <label class="flex items-center gap-2 text-sm text-gray-600 dark:text-slate-300" :class="{ 'opacity-50': isPublicDomain }">
            <input type="checkbox" v-model="form.is_paid" :disabled="isPublicDomain" class="accent-amber-500 w-4 h-4" />
            🎫 {{ t('digitalLibrary.formModal.paidEbook') }}
          </label>
          <p class="text-xs text-gray-500 dark:text-slate-400 mt-1 ml-6">
            {{ isPublicDomain ? t('digitalLibrary.formModal.paidNotPublicDomain') : t('digitalLibrary.formModal.paidHint') }}
          </p>
        </div>

        <label class="flex items-center gap-2 text-sm text-gray-600 dark:text-slate-300" :class="{ 'opacity-50': downloadLocked }">
          <input type="checkbox" v-model="form.is_downloadable" :disabled="downloadLocked" class="accent-emerald-600 w-4 h-4" />
          {{ t('digitalLibrary.formModal.allowDownload') }}
        </label>

        <p v-if="errorMessage" class="text-red-500 dark:text-rose-400 text-sm">{{ errorMessage }}</p>

        <div class="flex gap-2 pt-2">
          <button type="button" @click="$emit('cancel')" class="flex-1 border border-gray-300 dark:border-white/15 text-gray-600 dark:text-slate-300 py-3 sm:py-2.5 rounded-lg font-medium hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
            {{ t('digitalLibrary.formModal.cancel') }}
          </button>
          <button type="submit" :disabled="loading" class="flex-1 bg-green-700 hover:bg-green-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white py-3 sm:py-2.5 rounded-lg font-medium disabled:opacity-50 transition-colors">
            {{ loading ? t('digitalLibrary.formModal.saving') : (isEdit ? t('digitalLibrary.formModal.saveChanges') : t('digitalLibrary.formModal.addEbook')) }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import apiClient from '@/api/axios'
import { useLibraryStore } from '../store/libraryStore'

const { t } = useI18n()

// Full class names so Tailwind can generate them.
const labelClass = 'block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1'
const inputClass = 'w-full border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-lg px-3 py-2 text-sm focus:outline-hidden focus:border-emerald-600 dark:focus:border-emerald-400 transition-colors'

const props = defineProps({
  ebook: { type: Object, default: null }, // pass for edit mode
})
const emit = defineEmits(['saved', 'cancel'])

const store = useLibraryStore()
const isEdit = computed(() => !!props.ebook)
const loading = ref(false)
const errorMessage = ref('')

const bookQuery = ref('')
const bookResults = ref([])
const selectedBook = ref(null)
const showResults = ref(false)
// idle | typing | loading | found | empty | error
const searchStatus = ref('idle')
const searchedQuery = ref('') // the text the last finished search used
let searchSeq = 0 // only the newest search may update the list

const form = ref({
  format: props.ebook?.format || 'pdf',
  access_type: props.ebook?.access_type || 'member_only',
  license_type: props.ebook?.license_type || 'school',
  // EB1: new e-books are read online only unless staff allow downloading
  is_downloadable: props.ebook?.is_downloadable ?? false,
  is_paid: props.ebook?.is_paid ?? false,
})

// B8.1: an author's licensed book can never be downloaded
const LICENSES = ['public_domain', 'school', 'licensed']
const isLicensed = computed(() => form.value.license_type === 'licensed')
watch(isLicensed, (on) => { if (on) form.value.is_downloadable = false }, { immediate: true })

// B8.3: a paid e-book is online only; a public-domain book can never be paid (the server checks too)
const isPublicDomain = computed(() => form.value.license_type === 'public_domain')
watch(isPublicDomain, (on) => { if (on) form.value.is_paid = false }, { immediate: true })
watch(() => form.value.is_paid, (on) => { if (on) form.value.is_downloadable = false }, { immediate: true })
const downloadLocked = computed(() => isLicensed.value || form.value.is_paid)
const selectedFile = ref(null)

let searchTimeout = null
function debouncedSearch() {
  selectedBook.value = null
  clearTimeout(searchTimeout)
  searchSeq++ // a response still on its way is now out of date
  searchStatus.value = bookQuery.value.trim() ? 'typing' : 'idle'
  if (searchStatus.value === 'idle') bookResults.value = []
  searchTimeout = setTimeout(searchBooks, 350)
}
async function searchBooks() {
  const query = bookQuery.value.trim()
  if (!query) { bookResults.value = []; searchStatus.value = 'idle'; return }

  const seq = ++searchSeq
  searchStatus.value = 'loading'
  try {
    const { data } = await apiClient.get('/books', { params: { search: query, per_page: 5 } })
    if (seq !== searchSeq) return // a newer search started: ignore this old answer
    bookResults.value = data.data ?? data
    searchedQuery.value = query
    searchStatus.value = bookResults.value.length ? 'found' : 'empty'
  } catch (e) {
    if (seq !== searchSeq) return
    bookResults.value = []
    searchStatus.value = 'error'
  }
  showResults.value = true
}
function selectBook(b) {
  selectedBook.value = b
  bookQuery.value = b.title
  showResults.value = false
  searchStatus.value = 'idle'
}

const fileInput = ref(null)
const EXTENSION_FORMATS = { pdf: 'pdf', epub: 'epub', mobi: 'mobi' }
const MIME_FORMATS = { 'application/pdf': 'pdf', 'application/epub+zip': 'epub', 'application/x-mobipocket-ebook': 'mobi' }

/** PDF / EPUB / MOBI from the file name, else from the type the browser reports; null if neither. */
function detectFormat(file) {
  const ext = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : ''
  return EXTENSION_FORMATS[ext] || MIME_FORMATS[file.type] || null
}

function handleFileChange(e) {
  errorMessage.value = ''
  const file = e.target.files[0] || null
  if (!file) { selectedFile.value = null; return }

  const format = detectFormat(file)
  if (!format) {
    selectedFile.value = null
    if (fileInput.value) fileInput.value.value = ''
    errorMessage.value = t('digitalLibrary.formModal.unsupportedFile')
    return
  }
  selectedFile.value = file
  form.value.format = format
}

async function handleSubmit() {
  errorMessage.value = ''

  if (!isEdit.value && !selectedBook.value) {
    errorMessage.value = t('digitalLibrary.formModal.selectBookError')
    return
  }
  if (!isEdit.value && !selectedFile.value) {
    errorMessage.value = t('digitalLibrary.formModal.chooseFileError')
    return
  }

  const fd = new FormData()
  if (!isEdit.value) fd.append('book_id', selectedBook.value.id)
  if (selectedFile.value) fd.append('file', selectedFile.value)
  fd.append('format', form.value.format)
  fd.append('access_type', form.value.access_type)
  fd.append('license_type', form.value.license_type)
  fd.append('is_downloadable', form.value.is_downloadable ? 1 : 0)
  fd.append('is_paid', form.value.is_paid ? 1 : 0)

  loading.value = true
  const result = isEdit.value
    ? await store.updateEbook(props.ebook.id, fd)
    : await store.createEbook(fd)
  loading.value = false

  if (result.success) {
    emit('saved')
  } else {
    errorMessage.value = result.message
  }
}
</script>