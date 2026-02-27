<template>
  <div class="books-root">
    <header class="bar">
      <input v-model="keyword" @keyup.enter="reload" class="search" placeholder="搜索书名/作者，回车查询" />
      <button class="btn" @click="reload">搜索</button>
    </header>

  <main class="grid">
    <div v-if="loading" class="hint">加载中...</div>
    <div v-else-if="error" class="hint error">加载失败：{{ error }}</div>
    <div v-else-if="list.length===0" class="hint">没有找到相关书籍</div>

    <article v-for="b in list" :key="b.id" class="card" @click="openDetail(b.id)">
      <img :src="b.coverUrl || placeholder" alt="" class="cover" />
      <div class="info">
        <h3 class="title">{{ b.title }}</h3>
        <div class="meta">{{ b.author }} · {{ b.category || '未分类' }} · {{ humanStatus(b.status) }}</div>
        <p class="intro">{{ b.intro || '暂无简介' }}</p>
        <div class="actions">
          <button class="btn small" @click.stop="toggleFav(b.id)">
            {{ isFav(b.id) ? '取消收藏' : '收藏' }}
          </button>
        </div>
      </div>
    </article>
  </main>
</div>
</template>

<script lang="ts">
import { defineComponent, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { listBooks, type BookListItem } from '../services/books'
import { listFavorites, addFavorite, removeFavorite } from '../services/favorites'
import { getToken } from '../services/auth'

export default defineComponent({
  name: 'BooksView',
  setup() {
    const router = useRouter()
    const keyword = ref('')
    const list = ref<BookListItem[]>([])
    const loading = ref(false)
    const error = ref<string | null>(null)
    const placeholder = 'https://picsum.photos/seed/novel/300/420'
    const favorites = ref<Set<number>>(new Set())

    const humanStatus = (s: string) => s === 'FINISHED' ? '完结' : '连载中'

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
      try {
        const { list: data } = await listBooks({ keyword: keyword.value, page: 1, pageSize: 12, sort: 'hot' })
        list.value = data
      } catch (e:any) {
        error.value = e?.message || 'unknown error'
      } finally {
        loading.value = false
      }
    }

    const loadFavorites = async () => {
      try {
        const favs = await listFavorites(clientId)
        favorites.value = new Set(favs.map((b) => b.id))
      } catch (e:any) {
        console.warn('load favorites failed', e)
      }
    }

    const isFav = (id: number) => favorites.value.has(id)

    const toggleFav = async (id: number) => {
      if (!getToken()) {
        error.value = '请先登录后再收藏'
        return
      }
      try {
        if (isFav(id)) {
          await removeFavorite(clientId, id)
          favorites.value.delete(id)
          favorites.value = new Set(favorites.value)
        } else {
          await addFavorite(clientId, id)
          favorites.value.add(id)
          favorites.value = new Set(favorites.value)
        }
      } catch (e:any) {
        error.value = e?.message || 'unknown error'
      }
    }

    const openDetail = (id: number) => {
      // 你已有的详情/弹窗路由名用这个替换；先临时跳阅读器以便联通
      // router.push({ name: 'BookDetail', params: { id } })
      router.push({ name: 'Reader', params: { id } })
    }

    onMounted(async () => {
      await reload()
      await loadFavorites()
    })

    return { keyword, list, loading, error, placeholder, humanStatus, reload, openDetail, toggleFav, isFav }
  }
})
</script>

<style scoped>
.books-root{ padding: 16px; }
.bar{ display:flex; gap:8px; margin-bottom:16px; }
.search{ flex:1; padding:8px 10px; border:1px solid #e5e7eb; border-radius:8px; }
.btn{ padding:8px 12px; border-radius:8px; border:1px solid #e5e7eb; background:#fff; cursor:pointer; }
.grid{ display:grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap:12px; }
.card{
  display:flex; gap:12px; padding:10px; border:1px solid #f1f5f9; border-radius:12px; background:#fff; cursor:pointer;
  transition: transform .1s ease, box-shadow .1s ease;
}
.card:hover{ transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,0,0,.06); }
.cover{ width:88px; height:120px; object-fit:cover; border-radius:8px; background:#f3f4f6; }
.info{ display:flex; flex-direction:column; }
.title{ margin:0; font-size:16px; }
.meta{ color:#6b7280; font-size:12px; margin:6px 0; }
.intro{ display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; color:#374151; font-size:14px; }
.hint{ color:#6b7280; padding:10px; }
.hint.error{ color:#c00; }
.actions{ margin-top:auto; }
.btn.small{ padding:6px 8px; font-size:12px; }
</style>
