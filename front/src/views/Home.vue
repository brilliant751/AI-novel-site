<template>
  <div class="home">
    <header class="topbar panel">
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

    <section class="hero panel" :style="{ backgroundImage: `url(${heroBg})` }">
      <div class="hero-mask">
        <h2>{{ t('home.latest') }}</h2>
        <p>{{ t('home.latestHint') }}</p>
      </div>
    </section>

    <div class="divider">
      <img :src="dividerUrl" alt="" />
    </div>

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
    const heroBg = new URL('../assets/images/hero/hero-aurora-night.svg', import.meta.url).href
    const dividerUrl = new URL('../assets/images/dividers/sparkle.svg', import.meta.url).href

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
      heroBg,
      dividerUrl,
      t,
      isAuthor,
      isAdmin
    }
  }
})
</script>

<style scoped>
.home {
  padding: 20px;
  max-width: 1160px;
  margin: 0 auto;
  display: grid;
  gap: 16px;
}

.panel {
  border-radius: 20px;
  border: 1px solid var(--border-primary);
  background: var(--bg-card);
  box-shadow: var(--shadow-md);
}

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  padding: 16px 18px;
}

.topbar h1 {
  margin: 0;
  font-size: 1.8rem;
}

.topbar nav {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.topbar nav a {
  padding: 8px 14px;
  border-radius: 999px;
  border: 1px solid var(--border-primary);
  background: var(--bg-secondary);
  color: var(--text-primary);
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

.topbar nav a:hover {
  transform: translateY(-2px);
  border-color: var(--border-accent);
  box-shadow: var(--shadow-glow);
}

.hero {
  min-height: 280px;
  background-repeat: no-repeat;
  background-size: cover;
  background-position: center;
  overflow: hidden;
}

.hero-mask {
  min-height: 280px;
  display: grid;
  align-content: center;
  justify-items: start;
  gap: 10px;
  padding: 26px;
  background: linear-gradient(105deg, rgba(11, 18, 32, 0.78), rgba(11, 18, 32, 0.35));
}

.hero h2 {
  margin: 0;
  font-size: 2.2rem;
}

.hero p {
  margin: 0;
  max-width: 620px;
  color: var(--text-secondary);
}

.divider {
  display: flex;
  justify-content: center;
}

.divider img {
  width: min(100%, 620px);
  opacity: 0.85;
}

.grid {
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
}

.card {
  display: flex;
  gap: 12px;
  border: 1px solid var(--border-primary);
  border-radius: 16px;
  overflow: hidden;
  background: linear-gradient(145deg, rgba(30, 41, 59, 0.9), rgba(26, 35, 50, 0.95));
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

.card:hover {
  transform: translateY(-3px);
  border-color: var(--border-accent);
  box-shadow: var(--shadow-glow);
}

.cover {
  width: 94px;
  height: 132px;
  object-fit: cover;
  background: var(--ink-dark);
}

.content {
  padding: 12px 12px 12px 0;
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}

.content h3 {
  margin: 0;
  font-size: 16px;
}

.meta {
  color: var(--text-secondary);
  font-size: 13px;
}

.content p {
  margin: 0;
  color: var(--text-muted);
  line-height: 1.5;
  font-size: 14px;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.actions {
  margin-top: auto;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.actions a {
  padding: 6px 10px;
  border-radius: 999px;
  border: 1px solid var(--border-primary);
  background: var(--bg-secondary);
  color: var(--text-primary);
  font-size: 12px;
}

.hint {
  grid-column: 1 / -1;
  padding: 16px;
  color: var(--text-secondary);
  border-radius: 16px;
  background: var(--bg-card);
  border: 1px solid var(--border-primary);
}

.hint.error {
  color: #fecaca;
  border-color: #b91c1c;
}
</style>
