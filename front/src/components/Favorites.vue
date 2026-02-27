<template>
  <section class="page-section">
    <h2>收藏</h2>
    <p class="muted">从后端获取的收藏列表；点击删除可取消收藏。</p>

    <div class="toolbar">
      <button class="btn" @click="load" :disabled="loading">刷新</button>
      <span v-if="loading" class="muted">加载中...</span>
      <span v-else-if="error" class="error">加载失败：{{ error }}</span>
      <span v-else class="muted">共 {{ list.length }} 本</span>
    </div>

    <ul class="fav-list" v-if="list.length">
      <li v-for="b in list" :key="b.id">
        <div class="meta">
          <div class="fav-title">{{ b.title }}</div>
          <div class="fav-sub">作者：{{ b.author }} · {{ b.category || '未分类' }}</div>
          <p class="intro">{{ b.intro || '暂无简介' }}</p>
        </div>
        <button class="btn danger" @click="remove(b.id)" :disabled="loading">删除</button>
      </li>
    </ul>

    <p v-else class="muted" style="margin-top:14px">暂无收藏，可在书籍列表页添加。</p>
  </section>
</template>

<script lang="ts">
import { defineComponent, onMounted, ref } from 'vue'
import { listFavorites, removeFavorite, type FavoriteBook } from '../services/favorites'
import { getToken } from '../services/auth'

export default defineComponent({
  name: 'Favorites',
  setup() {
    const list = ref<FavoriteBook[]>([])
    const loading = ref(false)
    const error = ref<string | null>(null)

    const ensureClientId = () => {
      const KEY = 'novels_client_id'
      const cached = localStorage.getItem(KEY)
      if (cached) return cached
      const id = crypto.randomUUID?.() || String(Date.now())
      localStorage.setItem(KEY, id)
      return id
    }
    const clientId = ensureClientId()

    const load = async () => {
      loading.value = true
      error.value = null
      if (!getToken()) {
        error.value = '请先登录后查看收藏'
        list.value = []
        loading.value = false
        return
      }
      try {
        list.value = await listFavorites(clientId)
      } catch (e: any) {
        error.value = e?.message || 'unknown error'
      } finally {
        loading.value = false
      }
    }

    const remove = async (bookId: number) => {
      if (!getToken()) {
        error.value = '请先登录'
        return
      }
      loading.value = true
      try {
        await removeFavorite(clientId, bookId)
        list.value = list.value.filter((b) => b.id !== bookId)
      } catch (e: any) {
        error.value = e?.message || 'unknown error'
      } finally {
        loading.value = false
      }
    }

    onMounted(load)

    return { list, loading, error, load, remove }
  }
})
</script>

<style scoped>
.toolbar{ display:flex; gap:12px; align-items:center; margin:8px 0 12px; }
.fav-list{ margin-top:4px; padding:0; list-style:none; display:flex; flex-direction:column; gap:12px; }
.fav-list li{
  padding:12px;
  border:1px solid #f2f2f2;
  border-radius:10px;
  display:flex;
  gap:12px;
  align-items:flex-start;
  background:#fff;
}
.meta{ flex:1; display:flex; flex-direction:column; gap:6px; }
.fav-title{ font-weight:700; }
.fav-sub{ color:#777; font-size:0.9rem; }
.intro{ margin:0; color:#555; line-height:1.5; max-height:3.6em; overflow:hidden; }
.btn{
  padding:8px 10px;
  border-radius:8px;
  border:1px solid #e0e0e0;
  background:#fff;
  cursor:pointer;
}
.btn.danger{ background:#fff5f5; color:#c00; border-color:#ffdede; }
.error{ color:#c00; }
</style>
