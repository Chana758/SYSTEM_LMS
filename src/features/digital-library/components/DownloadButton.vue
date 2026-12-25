<template>
  <button
    @click="handleDownload"
    :disabled="!canDownload || loading"
    class="flex items-center justify-center gap-2 bg-green-700 hover:bg-green-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white px-5 py-2.5 rounded-lg text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
  >
    <ArrowDownTrayIcon class="w-4 h-4" />
    {{ loading ? t('digitalLibrary.download.preparing') : (canDownload ? t('digitalLibrary.download.download') : t('digitalLibrary.download.readOnlineOnly')) }}
  </button>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowDownTrayIcon } from '@heroicons/vue/24/outline'
import { useLibraryStore } from '../store/libraryStore'

const { t } = useI18n()
const props = defineProps({ ebook: { type: Object, required: true } })
const store = useLibraryStore()
const loading = ref(false)
// API sends can_download (staff switch + free license); older API: fall back to the switch
const canDownload = computed(() => props.ebook.can_download ?? props.ebook.is_downloadable)

// The book title as a file name (Khmer kept), minus characters file systems refuse
function fileName() {
  const title = (props.ebook.book?.title || '')
    .replace(/[\u0000-\u001f\u007f/\\:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s.]+|[\s.]+$/g, '') // no leading/trailing spaces or dots
    .slice(0, 150)
  return `${title || `ebook-${props.ebook.id}`}.${props.ebook.format || 'pdf'}`
}

// Save the file straight away instead of opening it in a new tab
function save(blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName()
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function handleDownload() {
  loading.value = true
  const result = await store.downloadEbook(props.ebook.id)
  loading.value = false

  if (result.success) {
    save(result.blob)
  } else {
    alert(result.message)
  }
}
</script>