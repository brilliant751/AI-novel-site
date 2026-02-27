<template>
  <section class="page-section">
    <h2>书架</h2>
    <p class="muted">来自后端收藏的书目；点击查看详情并编辑阅读进度。</p>

    <div class="toolbar">
      <button class="btn" @click="reload" :disabled="loading">刷新</button>
      <span v-if="loading" class="muted">加载中...</span>
      <span v-else-if="error" class="error">加载失败：{{ error }}</span>
      <span v-else class="muted">共 {{ books.length }} 本收藏</span>
    </div>

    <div class="cards">
      <div
        v-for="book in books"
        :key="book.id"
        class="card"
        @click="openDetail(book)"
        role="button"
        tabindex="0"
        @keydown.enter.prevent="openDetail(book)"
      >
        <div class="cover" :style="{ backgroundImage: `url(${book.coverUrl || placeholder})` }"></div>
        <div class="meta">
          <div class="title">{{ book.title }}</div>
          <div class="author">作者：{{ book.author }}</div>

          <div class="progress">
            <div class="bar" aria-hidden>
              <div class="fill" :style="{ width: (book.progress ?? 0) + '%' }"></div>
            </div>
            <small>{{ book.progress ?? 0 }}% 已读</small>
          </div>

          <div class="controls">
            <button class="small" @click.stop="toggleFavorite(book)">
              {{ book.fav ? '已收藏' : '收藏' }}
            </button>
            <button class="small ghost" @click.stop="openDetail(book)">详情</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 详情抽屉 -->
    <BookDetailDrawer
      v-if="selectedBook"
      :book="selectedBook"
      @close="closeDetail"
      @update-progress="onUpdateProgress"
      @toggle-fav="onToggleFav"
    />
  </section>
</template>

<script lang="ts">
import { defineComponent, ref } from 'vue'
import BookDetailDrawer from './BookDetailDrawer.vue'
import { listFavorites, removeFavorite, type FavoriteBook } from '../services/favorites'
import { getProgress, saveProgress } from '../services/progress'
import { getToken } from '../services/auth'

type Book = FavoriteBook & { summary: string; progress: number; fav: boolean; chapters?: number }

export default defineComponent({
  name: 'Bookshelf',
  components: { BookDetailDrawer },
  setup() {
    const books = ref<Book[]>([])
    const loading = ref(false)
    const error = ref<string | null>(null)
    const placeholder = 'https://picsum.photos/seed/bookshelf/200/300'

    const selectedBook = ref<Book | null>(null)

    const ensureClientId = () => {
      const KEY = 'novels_client_id'
      const cached = localStorage.getItem(KEY)
      if (cached) return cached
      const id = crypto.randomUUID?.() || String(Date.now())
      localStorage.setItem(KEY, id)
      return id
    }
    const clientId = ensureClientId()

    const reload = async () => {
      loading.value = true
      error.value = null
      if (!getToken()) {
        error.value = '请先登录后查看书架'
        books.value = []
        loading.value = false
        return
      }
      try {
        const favs = await listFavorites(clientId)
        // 使用收藏书信息作为书架列表；进度暂用占位值
        books.value = favs.map((b) => ({
          ...b,
          progress: 0,
          fav: true,
          summary: b.intro || '暂无简介'
        }))
        // 拉取每本书的阅读进度
        for (const b of books.value) {
          getProgress(clientId, b.id)
            .then((p) => { b.progress = Math.round((p.chapterIndex || 0) * 100 / Math.max(1,  b.chapters ?? 40)) })
            .catch(() => {})
        }
      } catch (e:any) {
        error.value = e?.message || 'unknown error'
      } finally {
        loading.value = false
      }
    }

    const openDetail = (b: Book) => {
      // 深拷贝以避免抽屉内编辑直接改变卡片（除非用户保存）
      selectedBook.value = { ...b }
    }

    const closeDetail = () => {
      selectedBook.value = null
    }

    const onUpdateProgress = (payload: { id: number; progress: number }) => {
      const idx = books.value.findIndex((x) => x.id === payload.id)
      if (idx >= 0) {
        const current = books.value[idx]
        if (!current) return
        current.progress = payload.progress
        saveProgress(clientId, current.id, Math.round((payload.progress / 100) * (current.chapters ?? 0)), payload.progress / 100)
          .catch(() => {})
      }
      // 同步更新抽屉内显示（如果仍打开）
      if (selectedBook.value && selectedBook.value.id === payload.id) {
        selectedBook.value.progress = payload.progress
      }
    }

    const onToggleFav = (payload: { id: number }) => {
      const idx = books.value.findIndex((x) => x.id === payload.id)
      if (idx >= 0) {
        const current = books.value[idx]
        if (current) current.fav = !current.fav
      }
      if (selectedBook.value && selectedBook.value.id === payload.id) {
        selectedBook.value.fav = !selectedBook.value.fav
      }
    }

    const toggleFavorite = (b: Book) => {
      if (!getToken()) {
        error.value = '请先登录'
        return
      }
      removeFavorite(b.id).catch(() => {})
      onToggleFav({ id: b.id })
    }

    reload()

    return { books, selectedBook, openDetail, closeDetail, onUpdateProgress, onToggleFav, toggleFavorite, loading, error, reload, placeholder }
  }
})
</script>

<style scoped>
.page-section { padding: 8px 0; }
.muted { color:#666; margin-bottom:12px; }
.toolbar{ display:flex; gap:12px; align-items:center; margin-bottom:8px; }
.btn{
  padding:8px 10px;
  border-radius:8px;
  border:1px solid #e0e0e0;
  background:#fff;
  cursor:pointer;
}
.error{ color:#c00; }

.cards{
  display:grid;
  grid-template-columns: repeat(auto-fill,minmax(260px,1fr));
  gap:16px;
  margin-top:12px;
}
.card{
  display:flex;
  gap:12px;
  padding:12px;
  border-radius:10px;
  border:1px solid #f0f0f0;
  background:#fff;
  align-items:flex-start;
  cursor:pointer;
  transition: transform .12s ease, box-shadow .12s ease;
}
.card:focus { outline: none; box-shadow: 0 6px 16px rgba(31,59,255,0.06); transform: translateY(-3px); }
.card:hover { transform: translateY(-4px); box-shadow: 0 8px 24px rgba(16,24,40,0.06); }

.cover{
  width:88px;
  height:120px;
  border-radius:6px;
  background-size:cover;
  background-position:center;
  flex-shrink:0;
  box-shadow: 0 6px 14px rgba(16,24,40,0.04);
}
.meta{ flex:1; display:flex; flex-direction:column; gap:8px; }
.title{ font-weight:700; font-size:1.02rem; }
.author{ font-size:0.9rem; color:#666; }

.progress .bar{
  height:8px;
  background:#f3f3f3;
  border-radius:6px;
  overflow:hidden;
  margin-bottom:6px;
}
.progress .fill{
  height:100%;
  background: linear-gradient(90deg,#7b61ff,#4fc3f7);
  width:20%;
  transition: width .18s ease;
}
.controls{ display:flex; gap:8px; margin-top:auto; }
.small{
  padding:6px 10px;
  border-radius:8px;
  border:none;
  cursor:pointer;
  background:#1f3bff;
  color:white;
  font-size:0.85rem;
}
.small.ghost{ background:#f5f6ff; color:#1f3bff; border:1px solid #e8eaff; }
</style>
