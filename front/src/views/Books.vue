<template>
  <div class="books-root">
    <header class="bar">
      <input v-model="keyword" @keyup.enter="reload" class="search" :placeholder="t('books.placeholderKeyword')" />
      <input v-model="author" @keyup.enter="reload" class="search small" :placeholder="t('books.placeholderAuthor')" />
      <input v-model.number="categoryId" @keyup.enter="reload" class="search small" type="number" min="1" :placeholder="t('books.placeholderCategoryId')" />
      <button class="btn" @click="reload">{{ t('common.search') }}</button>
      <RouterLink class="btn ghost" to="/ranking">{{ t('books.ranking') }}</RouterLink>
    </header>

    <main class="grid">
      <div v-if="loading" class="hint">{{ t('common.loading') }}</div>
      <div v-else-if="error" class="hint error">{{ t('books.loadFailed') }} {{ error }}</div>
      <div v-else-if="list.length===0" class="hint">{{ t('books.empty') }}</div>

      <article v-for="b in list" :key="b.id" class="card" @click="openDetail(b.id)">
        <img :src="b.coverUrl || placeholder" alt="" class="cover" />
        <div class="info">
          <h3 class="title">{{ b.title }}</h3>
          <div class="meta">{{ b.author }} · {{ b.category || t('common.uncategorized') }} · {{ humanStatus(b.status) }}</div>
          <p class="intro">{{ b.intro || t('common.noIntro') }}</p>
          <div class="stats">
            <small>{{ t('books.views') }} {{ b.viewCount || 0 }}</small>
            <small>{{ t('books.favorites') }} {{ b.favoriteCount || 0 }}</small>
            <small>{{ t('books.score') }} {{ b.score || 0 }}</small>
          </div>
          <div class="actions">
            <button class="btn small" @click.stop="toggleFav(b.id)">
              {{ isFav(b.id) ? t('books.removeFavorite') : t('books.addFavorite') }}
            </button>
            <RouterLink class="btn small ghost" :to="`/categories/${b.categoryId}`" v-if="b.categoryId" @click.stop>{{ t('home.sameCategory') }}</RouterLink>
          </div>
        </div>
      </article>
    </main>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref, onMounted } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { searchBooks, type BookListItem } from '../services/books'
import { addFavorite, listFavorites, removeFavorite } from '../services/favorites'
import { getToken } from '../services/auth'
import { useI18n } from '../i18n'

export default defineComponent({
  name: 'BooksView',
  components: { RouterLink },
  setup() {
    const { t } = useI18n()
    const router = useRouter()
    const keyword = ref('')
    const author = ref('')
    const categoryId = ref<number | undefined>(undefined)
    const list = ref<BookListItem[]>([])
    const loading = ref(false)
    const error = ref<string | null>(null)
    const placeholder = 'https://picsum.photos/seed/novel/300/420'
    const favorites = ref<Set<number>>(new Set())

    const humanStatus = (s: string) => (s === 'FINISHED' ? t('book.status.finished') : t('book.status.serializing'))

    const reload = async () => {
      loading.value = true
      error.value = null
      try {
        const { list: data } = await searchBooks({
          keyword: keyword.value,
          author: author.value,
          categoryId: categoryId.value,
          page: 1,
          pageSize: 20
        })
        list.value = data
      } catch (e) {
        error.value = e instanceof Error ? e.message : t('books.unknownError')
      } finally {
        loading.value = false
      }
    }

    const loadFavorites = async () => {
      if (!getToken()) return
      try {
        const favs = await listFavorites()
        favorites.value = new Set(favs.map((b) => b.id))
      } catch (e) {
        console.warn('load favorites failed', e)
      }
    }

    const isFav = (id: number) => favorites.value.has(id)

    const toggleFav = async (id: number) => {
      if (!getToken()) {
        error.value = t('books.loginToFavorite')
        return
      }
      try {
        if (isFav(id)) {
          await removeFavorite(id)
          favorites.value.delete(id)
        } else {
          await addFavorite(id)
          favorites.value.add(id)
        }
        favorites.value = new Set(favorites.value)
      } catch (e) {
        error.value = e instanceof Error ? e.message : t('books.unknownError')
      }
    }

    const openDetail = (id: number) => {
      router.push({ name: 'Reader', params: { id } })
    }

    onMounted(async () => {
      await reload()
      await loadFavorites()
    })

    return {
      keyword,
      author,
      categoryId,
      list,
      loading,
      error,
      placeholder,
      t,
      humanStatus,
      reload,
      openDetail,
      toggleFav,
      isFav
    }
  }
})
</script>

<style scoped>
.books-root {
  padding: 20px;
  max-width: 1140px;
  margin: 0 auto;
}

.bar {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
  flex-wrap: wrap;
  border-radius: 20px;
  border: 1px solid var(--border-primary);
  background: linear-gradient(135deg, var(--bg-secondary), var(--bg-tertiary));
  box-shadow: var(--shadow-md);
  padding: 14px;
}

.search {
  flex: 1;
  min-width: 190px;
  padding: 10px 12px;
  border: 1px solid var(--border-primary);
  border-radius: 12px;
  background: var(--bg-card);
  color: var(--text-primary);
}

.search.small {
  flex: 0 1 140px;
}

.btn {
  padding: 9px 12px;
  border-radius: 12px;
  border: 1px solid var(--border-primary);
  background: linear-gradient(135deg, var(--orchid), var(--orchid-dark));
  color: #fff;
  cursor: pointer;
  text-decoration: none;
  transition: transform .18s ease, box-shadow .18s ease;
}

.btn:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-glow);
}

.btn.ghost {
  background: var(--bg-card);
  color: var(--text-primary);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 12px;
}

.card {
  display: flex;
  gap: 12px;
  padding: 10px;
  border: 1px solid var(--border-primary);
  border-radius: 14px;
  background: var(--bg-card);
  cursor: pointer;
  transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease;
}

.card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-glow);
  border-color: var(--border-accent);
}

.cover {
  width: 88px;
  height: 120px;
  object-fit: cover;
  border-radius: 10px;
  background: var(--ink-light);
}

.info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.title {
  margin: 0;
  font-size: 16px;
}

.meta {
  color: var(--text-secondary);
  font-size: 12px;
  margin: 6px 0;
}

.intro {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  color: var(--text-muted);
  font-size: 14px;
  margin: 0;
}

.stats {
  margin-top: 8px;
  display: flex;
  gap: 8px;
  color: var(--text-secondary);
  flex-wrap: wrap;
}

.hint {
  color: var(--text-secondary);
  padding: 14px;
  border-radius: 12px;
  background: var(--bg-card);
  border: 1px solid var(--border-primary);
}

.hint.error {
  color: #fecaca;
  border-color: #b91c1c;
}

.actions {
  margin-top: auto;
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}

.btn.small {
  padding: 6px 8px;
  font-size: 12px;
}
</style>
