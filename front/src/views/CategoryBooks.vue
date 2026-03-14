<template>
  <div class="category-books">
    <header>
      <h1>{{ t('category.title') }}</h1>
      <RouterLink to="/books">{{ t('category.backToLibrary') }}</RouterLink>
    </header>

    <p class="meta">{{ t('category.idLabel') }}: {{ id }}</p>
    <p v-if="loading" class="hint">{{ t('common.loading') }}</p>
    <p v-else-if="error" class="hint error">{{ error }}</p>

    <ul v-else-if="list.length" class="list">
      <li v-for="book in list" :key="book.id">
        <RouterLink :to="`/reader/${book.id}`">{{ book.title }}</RouterLink>
        <span> · {{ book.author }}</span>
      </li>
    </ul>
    <p v-else class="hint">{{ t('category.noBooks') }}</p>
  </div>
</template>

<script lang="ts">
import { defineComponent, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { searchBooks } from '../services/books'
import type { BookListItem } from '../services/books'
import { useI18n } from '../i18n'

export default defineComponent({
  name: 'CategoryBooksView',
  components: { RouterLink },
  setup() {
    const { t } = useI18n()
    const route = useRoute()
    const id = Number(route.params.id)
    const list = ref<BookListItem[]>([])
    const loading = ref(false)
    const error = ref('')

    const load = async () => {
      loading.value = true
      error.value = ''
      try {
        const data = await searchBooks({ categoryId: id, page: 1, pageSize: 20 })
        list.value = data.list
      } catch (err) {
        error.value = err instanceof Error ? err.message : t('category.loadFailed')
      } finally {
        loading.value = false
      }
    }

    onMounted(load)
    return { id, list, loading, error, t }
  }
})
</script>

<style scoped>
.category-books {
  max-width: 900px;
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
}

h1 {
  margin: 0;
}

.meta {
  margin: 0;
  color: var(--text-secondary);
}

.list {
  margin: 0;
  padding-left: 0;
  display: grid;
  gap: 8px;
}

.list li {
  list-style: none;
  border: 1px solid var(--border-primary);
  border-radius: 12px;
  background: var(--bg-card);
  padding: 10px 12px;
}

.hint {
  margin: 0;
  border: 1px solid var(--border-primary);
  border-radius: 12px;
  background: var(--bg-card);
  color: var(--text-secondary);
  padding: 12px;
}

.error {
  color: #fecaca;
  border-color: #b91c1c;
}
</style>
