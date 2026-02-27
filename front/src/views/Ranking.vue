<template>
  <div class="ranking">
    <header>
      <h1>排行榜</h1>
      <select v-model="range" @change="load">
        <option value="week">近 7 天</option>
        <option value="all">全部</option>
      </select>
    </header>

    <p v-if="loading">加载中...</p>
    <p v-else-if="error" class="error">{{ error }}</p>

    <ol v-else class="list">
      <li v-for="book in list" :key="book.id">
        <div>
          <RouterLink :to="`/reader/${book.id}`">{{ book.title }}</RouterLink>
          <span> · {{ book.author }} · {{ book.category || '未分类' }}</span>
        </div>
        <small>score={{ book.score || 0 }} 收藏={{ book.favoriteCount || 0 }} 浏览={{ book.viewCount || 0 }}</small>
      </li>
    </ol>
  </div>
</template>

<script lang="ts">
import { defineComponent, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { BookListItem } from '../services/books'
import { getRanking } from '../services/ranking'

export default defineComponent({
  name: 'RankingView',
  components: { RouterLink },
  setup() {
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
        error.value = err instanceof Error ? err.message : '加载失败'
      } finally {
        loading.value = false
      }
    }

    onMounted(load)
    return { range, list, loading, error, load }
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
