<template>
  <div>
    <PdfViewer
      v-if="ebook.format === 'pdf'"
      :file-url="fileUrl"
      :watermark-text="watermarkText"
      :initial-page="ebook.reading_progress?.last_page || 1"
      @page-change="savePdfProgress"
    />

    <EpubViewer
      v-else-if="ebook.format === 'epub'"
      :file-url="fileUrl"
      :ebook-id="ebook.id"
      :initial-chapter="ebook.reading_progress?.last_page || null"
    />

    <div v-else class="bg-white dark:bg-slate-800/50 rounded-2xl border border-gray-200 dark:border-white/10 p-10 text-center">
      <BookOpenIcon class="w-10 h-10 text-gray-300 dark:text-slate-600 mx-auto mb-3" />
      <p class="text-gray-500 dark:text-slate-300 text-sm mb-1">
        {{ t('digitalLibrary.reader.mobiNotSupported') }}
      </p>
      <p class="text-gray-400 dark:text-slate-500 text-xs">{{ t('digitalLibrary.reader.downloadToRead') }}</p>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import { BookOpenIcon } from '@heroicons/vue/24/outline'
import PdfViewer from './PdfViewer.vue'
import EpubViewer from './EpubViewer.vue'
import { computed, onBeforeUnmount } from 'vue'
import debounce from 'lodash/debounce'
import { useAuthStore } from '@/features/auth/store/authStore'
import { useLibraryStore } from '../store/libraryStore'

const { t } = useI18n()

const authStore = useAuthStore()
const watermarkText = computed(() => {
  const u = authStore.user || {}
  const studentId = u.member?.student_id || u.student_id || ''
  return [u.name, studentId, new Date().toLocaleString()].filter(Boolean).join(' · ')
})

const props = defineProps({
  ebook: { type: Object, required: true },
  fileUrl: { type: String, required: true }, // signed URL fetched by the page before rendering
})

// Save the PDF page so the book reopens where the reader stopped (wait for page flipping to settle)
const libraryStore = useLibraryStore()
const savePdfProgress = debounce((page, total) => {
  const pct = total ? Math.round((page / total) * 1000) / 10 : 0
  libraryStore.saveProgress(props.ebook.id, page, pct)
}, 1000)
onBeforeUnmount(() => savePdfProgress.flush()) // keep the last page when leaving quickly
</script>