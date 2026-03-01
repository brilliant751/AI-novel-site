<template>
  <div class="category-books">
    <header>
      <h1>{{ t('category.title') }}</h1>
      <RouterLink to="/books">{{ t('category.backToLibrary') }}</RouterLink>
    </header>

    <p>{{ t('category.idLabel') }}: {{ id }}</p>
    <p v-if="loading">{{ t('common.loading') }}</p>
    <p v-else-if="error" class="error">{{ error }}</p>

    <ul v-else-if="list.length" class="list">
      <li v-for="book in list" :key="book.id">
        <RouterLink :to="`/reader/${book.id}`">{{ book.title }}</RouterLink>
        <span> · {{ book.author }}</span>
      </li>
    </ul>
    <p v-else>{{ t('category.noBooks') }}</p>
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
.category-books { max-width: 860px; margin: 0 auto; padding: 20px; display: grid; gap: 12px; }
header { display: flex; justify-content: space-between; align-items: center; }
.list { margin: 0; padding-left: 16px; display: grid; gap: 8px; }
.error { color: #b00020; }
</style>
