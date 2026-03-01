<template>
  <div class="home">
    <header class="topbar">
      <h1>NovelSite</h1>
      <nav>
        <RouterLink to="/books">{{ t('home.library') }}</RouterLink>
        <RouterLink to="/ranking">{{ t('home.ranking') }}</RouterLink>
        <RouterLink to="/profile">{{ t('home.profile') }}</RouterLink>
        <RouterLink v-if="isAuthor()" to="/author/new">{{ t('home.publish') }}</RouterLink>
        <RouterLink v-if="isAdmin()" to="/admin">{{ t('home.admin') }}</RouterLink>
        <RouterLink v-if="!user" to="/login">{{ t('home.login') }}</RouterLink>
      </nav>
    </header>

    <section class="hero">
      <h2>{{ t('home.latest') }}</h2>
      <p>{{ t('home.latestHint') }}</p>
    </section>

    <section class="grid">
      <div v-if="loading" class="hint">{{ t('common.loading') }}</div>
      <div v-else-if="error" class="hint error">{{ error }}</div>
      <article v-else v-for="book in list" :key="book.id" class="card">
        <img :src="book.coverUrl || placeholder" class="cover" alt="" />
        <div class="content">
          <h3>{{ book.title }}</h3>
          <div class="meta">{{ book.author }} · {{ book.category || t('common.uncategorized') }}</div>
          <p>{{ book.intro || t('common.noIntro') }}</p>
          <div class="actions">
            <RouterLink :to="`/reader/${book.id}`">{{ t('home.startReading') }}</RouterLink>
            <RouterLink :to="`/categories/${book.categoryId}`" v-if="book.categoryId">{{ t('home.sameCategory') }}</RouterLink>
          </div>
        </div>
      </article>
    </section>
  </div>
</template>

<script lang="ts">
import { defineComponent, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { latestBooks } from '../services/books'
import type { BookListItem } from '../services/books'
import { getUser, isAdmin, isAuthor } from '../services/auth'
import { useI18n } from '../i18n'

export default defineComponent({
  name: 'HomeView',
  components: { RouterLink },
  setup() {
    const { t } = useI18n()
    const list = ref<BookListItem[]>([])
    const loading = ref(false)
    const error = ref('')
    const user = ref(getUser())
    const placeholder = 'https://picsum.photos/seed/home/300/420'

    const load = async () => {
      loading.value = true
      error.value = ''
      try {
        const data = await latestBooks(12)
        list.value = data.list
      } catch (err) {
        error.value = err instanceof Error ? err.message : t('home.loadFailed')
      } finally {
        loading.value = false
      }
    }

    onMounted(load)

    return {
      list,
      loading,
      error,
      user,
      placeholder,
      t,
      isAuthor,
      isAdmin
    }
  }
})
</script>

<style scoped>
.home { padding: 20px; max-width: 1080px; margin: 0 auto; }
.topbar { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
.topbar nav { display: flex; gap: 12px; flex-wrap: wrap; }
.hero { margin: 20px 0; }
.hero p { color: #666; }
.grid { display: grid; gap: 14px; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); }
.card { display: flex; border: 1px solid #ececec; border-radius: 12px; overflow: hidden; background: #fff; }
.cover { width: 88px; height: 124px; object-fit: cover; background: #f3f4f6; }
.content { padding: 10px; display: flex; flex-direction: column; gap: 6px; }
.content h3 { margin: 0; font-size: 16px; }
.meta { color: #666; font-size: 13px; }
.content p { margin: 0; color: #3d3d3d; line-height: 1.5; font-size: 14px; }
.actions { margin-top: auto; display: flex; gap: 10px; }
.hint { padding: 12px; color: #666; }
.hint.error { color: #b00020; }
</style>
