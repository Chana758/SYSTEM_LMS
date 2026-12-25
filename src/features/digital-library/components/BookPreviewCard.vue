<template>
  <router-link
    :to="{ name: 'library-detail-page', params: { id: ebook.id } }"
    class="group block bg-white dark:bg-slate-800/50 rounded-2xl border border-gray-200 dark:border-white/10 overflow-hidden hover:shadow-md dark:hover:shadow-black/40 hover:border-green-200 dark:hover:border-emerald-400/40 transition-all"
  >
    <div class="relative aspect-[3/4] bg-gray-100 dark:bg-slate-800 overflow-hidden">
      <img
        v-if="cover && !coverFailed"
        :src="cover"
        @error="coverFailed = true"
        class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
      />
      <div v-else class="w-full h-full flex items-center justify-center text-4xl text-gray-300 dark:text-slate-600">📖</div>

      <span class="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide"
        :class="ebook.access_type === 'public'
          ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/30 dark:text-blue-100 dark:backdrop-blur-sm'
          : 'bg-green-100 text-green-700 dark:bg-emerald-500/30 dark:text-emerald-100 dark:backdrop-blur-sm'">
        {{ ebook.access_type === 'public' ? t('digitalLibrary.card.public') : t('digitalLibrary.card.members') }}
      </span>
      <span class="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-black/60 text-white">
        {{ ebook.format }}
      </span>
      <!-- B8.3: read with an e-book pass -->
      <span v-if="ebook.is_paid" class="absolute bottom-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide bg-amber-400 text-amber-950 shadow-sm">
        🎫 {{ t('digitalLibrary.pass.badge') }}
      </span>
    </div>

    <div class="p-3">
      <p class="font-semibold text-gray-800 dark:text-white text-sm line-clamp-1">{{ ebook.book?.title }}</p>
      <p class="text-xs text-gray-400 dark:text-slate-400 line-clamp-1 mt-0.5">{{ ebook.book?.author }}</p>
      <div class="flex items-center justify-between mt-2">
        <span class="text-xs text-gray-400 dark:text-slate-500">{{ ebook.book?.category?.name || '—' }}</span>
        <span class="flex items-center gap-1 text-xs text-gray-400 dark:text-slate-500">
          <ArrowDownTrayIcon class="w-3 h-3" /> {{ ebook.download_count }}
        </span>
      </div>
    </div>
  </router-link>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowDownTrayIcon } from '@heroicons/vue/24/outline'
import { coverUrl } from '@/utils/coverUrl'

const { t } = useI18n()

const props = defineProps({ ebook: { type: Object, required: true } })

// null when there is no cover or no API base URL: the placeholder shows instead
const cover = computed(() => coverUrl(props.ebook.book?.cover_image, { requireBase: true }))
// a broken or missing image file also shows the placeholder
const coverFailed = ref(false)
watch(cover, () => { coverFailed.value = false })
</script>