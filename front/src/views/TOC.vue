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
          :class="{ active: m.id - 1 === highlightIndex }"
          @click="openChapter(m.id - 1)"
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
    const highlightIndex = Number(route.query.current ?? -1)

    const metas = ref<ChapterMeta[]>([])
    const loading = ref(true)
    const error = ref<string | null>(null)
    const q = ref('')

    const load = async () => {
      loading.value = true
      error.value = null
      try {
        const total = await getChapterCount(id)
        if (total <= 0) throw new Error(t('toc.chapterCountZero'))
        metas.value = await listChaptersMeta(id)
      } catch (e: unknown) {
        error.value = e instanceof Error ? e.message : t('toc.unknownError')
      } finally {
        loading.value = false
      }
    }

    const filtered = computed(() => {
      const kw = q.value.trim()
      if (!kw) return metas.value
      const num = Number(kw)
      const lc = kw.toLowerCase()
      return metas.value.filter((m) =>
        (Number.isFinite(num) && m.id === num) ||
        m.title.toLowerCase().includes(lc)
      )
    })

    const openChapter = (chapterIndex: number) => {
      router.push({ name: 'Reader', params: { id }, query: { chapter: String(chapterIndex) } })
    }

    const goBack = () => router.back()

    onMounted(load)

    const vars = { '--bg': '#0b1220', '--text': '#f5f2ea', '--muted': '#94a3b8' }
    return { id, metas, loading, error, q, filtered, openChapter, goBack, highlightIndex, vars, load, t }
  }
})
</script>

<style scoped>
.toc-root {
  min-height: 100vh;
  background: var(--bg);
  color: var(--text);
}

.toc-head {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 12px;
  padding: 12px 18px;
  border-bottom: 1px solid var(--border-primary);
  background: rgba(11, 18, 32, 0.86);
  backdrop-filter: blur(10px);
  position: sticky;
  top: 0;
  z-index: 5;
}

.title {
  font-weight: 700;
}

.toolbar {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 12px 18px;
  border-bottom: 1px solid var(--border-primary);
  background: var(--bg-secondary);
}

.search {
  flex: 1;
  padding: 9px 12px;
  border-radius: 10px;
  border: 1px solid var(--border-primary);
  outline: none;
  background: var(--bg-card);
  color: var(--text-primary);
}

.hint {
  color: var(--muted);
}

.toc-body {
  padding: 12px 18px;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.list li {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 12px;
  border: 1px solid var(--border-primary);
  background: var(--bg-card);
  cursor: pointer;
  border-radius: 10px;
  margin-bottom: 8px;
  transition: transform .15s ease, border-color .15s ease;
}

.list li:hover {
  transform: translateY(-1px);
  border-color: var(--border-accent);
}

.list li.active {
  background: var(--orchid-20);
  border-color: var(--border-accent);
}

.num {
  width: 96px;
  color: var(--text-secondary);
}

.t {
  font-weight: 600;
}

.empty {
  padding: 20px;
  color: var(--text-secondary);
}

.skeleton .sk-line {
  height: 16px;
  background: var(--bg-card);
  border-radius: 6px;
  margin: 10px 0;
  border: 1px solid var(--border-primary);
}

.error {
  padding: 12px;
  color: #fecaca;
  display: flex;
  gap: 12px;
  align-items: center;
}

.btn {
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--border-primary);
  background: var(--bg-card);
  color: var(--text-primary);
  cursor: pointer;
}
</style>
