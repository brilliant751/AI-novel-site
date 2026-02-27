<template>
  <section class="page-section">
    <h2>搜索</h2>
    <div class="search-row">
      <input v-model="q" @keydown.enter="searchFirstPage" placeholder="搜索书名 / 作者" />
      <button @click="searchFirstPage" :disabled="loading">搜索</button>
    </div>

    <p v-if="loading" class="muted" style="margin-top:10px">加载中...</p>
    <p v-else-if="error" class="error" style="margin-top:10px">加载失败：{{ error }}</p>

    <div v-if="results.length" class="results">
      <div v-for="r in results" :key="r.id" class="result-item">
        <div class="r-title">{{ r.title }}</div>
        <div class="r-sub">作者：{{ r.author }} · {{ r.category || '未分类' }} · {{ humanStatus(r.status) }}</div>
        <p class="intro">{{ r.intro || '暂无简介' }}</p>
      </div>
    </div>

    <p v-else-if="!loading" class="muted" style="margin-top:14px">暂无搜索结果。</p>

    <div v-if="!loading && results.length" class="pager">
      <button class="btn" :disabled="page<=1" @click="prev">上一页</button>
      <span>第 {{ page }} / {{ totalPages }} 页</span>
      <button class="btn" :disabled="page>=totalPages" @click="next">下一页</button>
    </div>
  </section>
</template>

<script lang="ts">
import { defineComponent, ref, computed } from 'vue'
import { listBooks, type BookListItem } from '../services/books'

export default defineComponent({
  name: 'SearchPage',
  setup() {
    const q = ref('')
    const results = ref<BookListItem[]>([])
    const page = ref(1)
    const pageSize = ref(8)
    const total = ref(0)
    const loading = ref(false)
    const error = ref<string | null>(null)

    const humanStatus = (s: string) => s === 'FINISHED' ? '完结' : '连载中'

    const doSearch = () => {
      const keyword = q.value.trim()
      if (!keyword) { results.value = []; total.value = 0; return }
      loading.value = true
      error.value = null
      listBooks({ keyword, page: page.value, pageSize: pageSize.value, sort: 'hot' })
        .then(({ list, total: t }) => {
          results.value = list
          total.value = t
        })
        .catch((e:any) => { error.value = e?.message || 'unknown error' })
        .finally(() => { loading.value = false })
    }

    const searchFirstPage = () => { page.value = 1; doSearch() }
    const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value) || 1))
    const prev = () => { if (page.value > 1) { page.value--; doSearch() } }
    const next = () => { if (page.value < totalPages.value) { page.value++; doSearch() } }

    return { q, results, doSearch, searchFirstPage, loading, error, humanStatus, page, totalPages, prev, next }
  }
})
</script>

<style scoped>
.search-row{ display:flex; gap:8px; margin-top:8px; }
.search-row input{
  flex:1;
  padding:8px 10px;
  border-radius:8px;
  border:1px solid #e6e6e6;
}
.search-row button{
  padding:8px 12px;
  border-radius:8px;
  border:none;
  cursor:pointer;
  background:#1f3bff;
  color:white;
}
.results{ margin-top:12px; display:grid; gap:10px; }
.result-item{ padding:10px; border:1px solid #f0f0f0; border-radius:8px; background:#fff; }
.r-title{ font-weight:600; }
.r-sub{ color:#666; font-size:0.9rem; margin-top:6px; }
.intro{ margin:6px 0 0; color:#555; line-height:1.5; }
.error{ color:#c00; }
.pager{
  margin-top:12px;
  display:flex;
  align-items:center;
  gap:12px;
}
.btn{
  padding:8px 10px;
  border-radius:8px;
  border:1px solid #e0e0e0;
  background:#fff;
  cursor:pointer;
}
</style>
