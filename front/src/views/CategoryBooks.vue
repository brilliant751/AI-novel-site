<template>
  <div class="category-books">
    <header>
      <h1>分类作品</h1>
      <RouterLink to="/books">返回书库</RouterLink>
    </header>

    <p>分类 ID：{{ id }}</p>
    <p v-if="loading">加载中...</p>
    <p v-else-if="error" class="error">{{ error }}</p>

    <ul v-else-if="list.length" class="list">
      <li v-for="book in list" :key="book.id">
        <RouterLink :to="`/reader/${book.id}`">{{ book.title }}</RouterLink>
        <span> · {{ book.author }}</span>
      </li>
    </ul>
    <p v-else>该分类暂无作品</p>
  </div>
</template>

<script lang="ts">
import { defineComponent, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { searchBooks } from '../services/books'
import type { BookListItem } from '../services/books'

export default defineComponent({
  name: 'CategoryBooksView',
  components: { RouterLink },
  setup() {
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
        error.value = err instanceof Error ? err.message : '加载失败'
      } finally {
        loading.value = false
      }
    }

    onMounted(load)
    return { id, list, loading, error }
  }
})
</script>

<style scoped>
.category-books { max-width: 860px; margin: 0 auto; padding: 20px; display: grid; gap: 12px; }
header { display: flex; justify-content: space-between; align-items: center; }
.list { margin: 0; padding-left: 16px; display: grid; gap: 8px; }
.error { color: #b00020; }
</style>
