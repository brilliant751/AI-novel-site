<template>
  <div class="toc-root" :style="vars">
    <header class="toc-head">
      <button class="btn" @click="goBack">{{ t('toc.backReader') }}</button>
      <div class="title">{{ t('toc.title', { id }) }}</div>
      <div class="right"></div>
    </header>

    <section class="toolbar">
      <input
        v-model="q"
        class="search"
        :placeholder="t('toc.searchPlaceholder')"
      />
      <div class="hint">{{ t('toc.totalChapters', { count: metas.length }) }}</div>
    </section>

    <main class="toc-body">
      <ul class="list">
        <li
          v-for="m in filtered"
          :key="m.id"
        :class="{ active: m.id-1 === highlightIndex }"
        @click="openChapter(m.id-1)"
      >
          <span class="num">{{ t('toc.chapterLabel', { id: m.id }) }}</span>
          <span class="t">{{ m.title }}</span>
        </li>
      </ul>
      <div v-if="!loading && !filtered.length" class="empty">{{ t('toc.empty') }}</div>

      <div v-if="loading" class="skeleton">
        <div class="sk-line" v-for="i in 12" :key="i"></div>
      </div>

      <div v-if="error" class="error">
        {{ t('toc.loadFailed') }}: {{ error }}
        <button class="btn" @click="load">{{ t('common.retry') }}</button>
      </div>
    </main>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { listChaptersMeta, type ChapterMeta, getChapterCount } from '../services/chapters'
import { useI18n } from '../i18n'

export default defineComponent({
  name: 'TOCView',
  setup() {
    const { t } = useI18n()
    const route = useRoute()
    const router = useRouter()
    const id = String(route.params.id ?? 'unknown')
    const highlightIndex = Number(route.query.current ?? -1) // 用于高亮当前阅读章节（0-based）

    const metas = ref<ChapterMeta[]>([])
    const loading = ref(true)
    const error = ref<string|null>(null)
    const q = ref('')

    const load = async () => {
      loading.value = true
      error.value = null
      try {
        // 若你未来后端能一次返回总数与目录，就不用单独 getChapterCount 了
        const total = await getChapterCount(id)
        if (total <= 0) throw new Error(t('toc.chapterCountZero'))
        metas.value = await listChaptersMeta(id)
      } catch (e:any) {
        error.value = e?.message || t('toc.unknownError')
      } finally {
        loading.value = false
      }
    }

    const filtered = computed(() => {
      const kw = q.value.trim()
      if (!kw) return metas.value
      // 支持：数字匹配章节号 + 标题子串匹配（大小写不敏感）
      const num = Number(kw)
      const lc = kw.toLowerCase()
      return metas.value.filter(m =>
        (Number.isFinite(num) && m.id === num) ||
        m.title.toLowerCase().includes(lc)
      )
    })

    const openChapter = (chapterIndex: number) => {
      router.push({ name: 'Reader', params: { id }, query: { chapter: String(chapterIndex) } })
    }

    const goBack = () => router.back()

    onMounted(load)

    const vars = { '--bg': '#ffffff', '--text': '#1a1c1f', '--muted': '#6b7280' }
    return { id, metas, loading, error, q, filtered, openChapter, goBack, highlightIndex, vars, load, t }
  }
})
</script>

<style scoped>
.toc-root{ min-height:100vh; background: var(--bg); color: var(--text); }
.toc-head{
  display:grid; grid-template-columns:auto 1fr auto; align-items:center;
  gap:12px; padding:12px 18px; border-bottom:1px solid #eee; background:#fff; position:sticky; top:0; z-index:5;
}
.title{ font-weight:700; }
.toolbar{
  display:flex; gap:12px; align-items:center; padding:12px 18px; border-bottom:1px solid #f2f2f2; background:#fff;
}
.search{
  flex:1; padding:8px 10px; border-radius:8px; border:1px solid #e6e6e6; outline:none;
}
.hint{ color: var(--muted); }

.toc-body{ padding: 12px 18px; }
.list{ list-style:none; margin:0; padding:0; }
.list li{
  display:flex; gap:12px; align-items:center; padding:12px; border-bottom:1px solid #f4f4f4; cursor:pointer;
  border-radius:8px;
}
.list li:hover{ background:#f8f9ff; }
.list li.active{ background:#eef2ff; }
.num{ width:96px; color:#555; }
.t{ font-weight:600; }

.empty{ padding:20px; color:#666; }
.skeleton .sk-line{ height:16px; background:#eee; border-radius:6px; margin:10px 0; }
.error{ padding:12px; color:#c00; display:flex; gap:12px; align-items:center; }

.btn{
  padding:8px 10px; border-radius:8px; border:1px solid #e0e0e0; background:#fff; cursor:pointer;
}
</style>
