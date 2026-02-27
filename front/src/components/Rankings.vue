<template>
  <section class="page-section">
    <h2>排行榜</h2>
    <p class="muted">按热度排序的书单（来源 /api/books?sort=hot）。</p>

    <div class="toolbar">
      <button class="btn" @click="load" :disabled="loading">刷新</button>
      <span v-if="loading" class="muted">加载中...</span>
      <span v-else-if="error" class="error">加载失败：{{ error }}</span>
      <span v-else class="muted">第 {{ page }} / {{ totalPages }} 页</span>
    </div>

    <ol class="rank-list" v-if="list.length">
      <li v-for="(b, idx) in list" :key="b.id">
        <span class="rank-num">{{ idx + 1 }}</span>
        <div class="rank-meta">
          <div class="rank-title">{{ b.title }}</div>
          <div class="rank-sub">作者：{{ b.author }} · {{ b.category || '未分类' }} · {{ humanStatus(b.status) }}</div>
          <p class="intro">{{ b.intro || '暂无简介' }}</p>
        </div>
      </li>
    </ol>

    <p v-else-if="!loading" class="muted">暂无榜单数据。</p>

    <div class="pager" v-if="!loading && list.length">
      <button class="btn" :disabled="page<=1" @click="prev">上一页</button>
      <button class="btn" :disabled="page>=totalPages" @click="next">下一页</button>
    </div>
  </section>
</template>

<script lang="ts">
import { defineComponent, ref, onMounted, computed } from 'vue'
import { listBooks, type BookListItem } from '../services/books'

export default defineComponent({
  name: 'Rankings',
  setup() {
    const list = ref<BookListItem[]>([])
    const loading = ref(false)
    const error = ref<string | null>(null)
    const page = ref(1)
    const pageSize = ref(10)
    const total = ref(0)

    const humanStatus = (s: string) => s === 'FINISHED' ? '完结' : '连载中'

    const load = async () => {
      loading.value = true
      error.value = null
      try {
        const { list: data, total: t } = await listBooks({ page: page.value, pageSize: pageSize.value, sort: 'hot' })
        list.value = data
        total.value = t
      } catch (e:any) {
        error.value = e?.message || 'unknown error'
      } finally {
        loading.value = false
      }
    }

    const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value) || 1))
    const prev = () => { if (page.value > 1) { page.value--; load() } }
    const next = () => { if (page.value < totalPages.value) { page.value++; load() } }

    onMounted(load)

    return { list, loading, error, load, humanStatus, page, totalPages, prev, next }
  }
})
</script>

<style scoped>
.toolbar{ display:flex; gap:12px; align-items:center; margin-top:6px; }
.rank-list{ margin-top:12px; padding:0; list-style:none; }
.rank-list li{
  display:flex;
  gap:12px;
  align-items:center;
  padding:10px 12px;
  border-bottom:1px solid #f2f2f2;
}
.rank-num{
  width:34px;
  height:34px;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  border-radius:8px;
  background:#fff3e6;
  font-weight:700;
}
.rank-title{ font-weight:600; }
.rank-sub{ color:#777; font-size:0.9rem; margin-top:4px; }
.intro{ margin:6px 0 0; color:#555; line-height:1.5; }
.btn{
  padding:8px 10px;
  border-radius:8px;
  border:1px solid #e0e0e0;
  background:#fff;
  cursor:pointer;
}
.pager{
  margin-top:10px;
  display:flex;
  gap:10px;
}
.error{ color:#c00; }
</style>
