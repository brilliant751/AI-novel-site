<template>
  <div class="ranking">
    <header>
      <h1>{{ t('ranking.title') }}</h1>
      <select v-model="range" @change="load">
        <option value="week">{{ t('ranking.week') }}</option>
        <option value="all">{{ t('ranking.all') }}</option>
      </select>
    </header>

    <p v-if="loading">{{ t('common.loading') }}</p>
    <p v-else-if="error" class="error">{{ error }}</p>

    <ol v-else class="list">
      <li v-for="book in list" :key="book.id">
        <div>
          <RouterLink :to="`/reader/${book.id}`">{{ book.title }}</RouterLink>
          <span> · {{ book.author }} · {{ book.category || t('common.uncategorized') }}</span>
        </div>
        <small>score={{ book.score || 0 }} {{ t('ranking.favorites') }}={{ book.favoriteCount || 0 }} {{ t('ranking.views') }}={{ book.viewCount || 0 }}</small>
      </li>
    </ol>
  </div>
</template>

<script lang="ts">
import { defineComponent, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { BookListItem } from '../services/books'
import { getRanking } from '../services/ranking'
import { useI18n } from '../i18n'

export default defineComponent({
  name: 'RankingView',
  components: { RouterLink },
  setup() {
    const { t } = useI18n()
    const range = ref<'week' | 'all'>('week')
    const list = ref<BookListItem[]>([])
    const loading = ref(false)
    const error = ref('')

    const load = async () => {
      loading.value = true
      error.value = ''
      try {
        const data = await getRanking(range.value, 1, 20)
        list.value = data.list
      } catch (err) {
        error.value = err instanceof Error ? err.message : t('ranking.loadFailed')
      } finally {
        loading.value = false
      }
    }

    onMounted(load)
    return { range, list, loading, error, load, t }
  }
})
</script>

<style scoped>
.ranking { max-width: 900px; margin: 0 auto; padding: 20px; display: grid; gap: 12px; }
header { display: flex; justify-content: space-between; align-items: center; }
select { padding: 6px 8px; border: 1px solid #ddd; border-radius: 8px; }
.list { margin: 0; padding-left: 20px; display: grid; gap: 10px; }
.error { color: #b00020; }
</style>
