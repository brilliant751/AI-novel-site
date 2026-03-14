<template>
  <div class="ranking">
    <header>
      <h1>{{ t('ranking.title') }}</h1>
      <select v-model="range" @change="load">
        <option value="week">{{ t('ranking.week') }}</option>
        <option value="all">{{ t('ranking.all') }}</option>
      </select>
    </header>

    <p v-if="loading" class="hint">{{ t('common.loading') }}</p>
    <p v-else-if="error" class="hint error">{{ error }}</p>

    <ol v-else class="list">
      <li v-for="(book, idx) in list" :key="book.id">
        <div class="rank-badge">{{ idx + 1 }}</div>
        <img class="cover" :src="book.coverUrl || placeholder" alt="" />
        <div class="meta">
          <RouterLink :to="`/reader/${book.id}`" class="title">{{ book.title }}</RouterLink>
          <div class="sub">{{ book.author }} · {{ book.category || t('common.uncategorized') }}</div>
          <small>
            score={{ book.score || 0 }} · {{ t('ranking.favorites') }}={{ book.favoriteCount || 0 }} · {{ t('ranking.views') }}={{ book.viewCount || 0 }}
          </small>
        </div>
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
    const placeholder = 'https://picsum.photos/seed/rank/300/420'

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
    return { range, list, loading, error, load, placeholder, t }
  }
})
</script>

<style scoped>
.ranking {
  max-width: 980px;
  margin: 0 auto;
  padding: 20px;
  display: grid;
  gap: 12px;
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 18px;
  border: 1px solid var(--border-primary);
  background: linear-gradient(135deg, var(--bg-secondary), var(--bg-tertiary));
  padding: 14px 16px;
  box-shadow: var(--shadow-md);
}

header h1 {
  margin: 0;
}

select {
  padding: 8px 12px;
  border: 1px solid var(--border-primary);
  border-radius: 12px;
  background: var(--bg-card);
  color: var(--text-primary);
}

.list {
  margin: 0;
  padding-left: 0;
  display: grid;
  gap: 10px;
}

.list li {
  list-style: none;
  display: grid;
  grid-template-columns: 52px 76px 1fr;
  gap: 12px;
  align-items: center;
  background: var(--bg-card);
  border: 1px solid var(--border-primary);
  border-radius: 14px;
  padding: 10px;
  transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease;
}

.list li:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-glow);
  border-color: var(--border-accent);
}

.rank-badge {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: linear-gradient(135deg, var(--orchid), var(--teal));
  font-weight: 800;
}

.cover {
  width: 76px;
  height: 108px;
  object-fit: cover;
  border-radius: 10px;
  background: var(--ink-light);
}

.meta {
  min-width: 0;
  display: grid;
  gap: 6px;
}

.title {
  font-weight: 700;
  color: var(--text-primary);
}

.sub {
  color: var(--text-secondary);
}

small {
  color: var(--text-muted);
}

.hint {
  margin: 0;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--border-primary);
  background: var(--bg-card);
  color: var(--text-secondary);
}

.error {
  color: #fecaca;
  border-color: #b91c1c;
}
</style>
