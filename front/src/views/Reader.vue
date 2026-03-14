<template>
    <div class="reader-root" :class="themeClass" :style="themeVars">
        <header class="reader-head">
            <button @click="goBack" class="btn outline">{{ t('reader.back') }}</button>

            <div class="meta">
                <div class="title">{{ t('reader.title', { bookTitle }) }}</div>
                <div class="sub">
                    {{ t('reader.bookId') }}: {{ id }}
                    · {{ t('reader.chapterProgress', { current: currentChapter + 1, total: totalChapters }) }}
                    · {{ t('reader.estimatedProgress', { percent: overallProgress.toFixed(0) }) }}
                </div>
            </div>

            <div class="chapter-controls">
                <button class="btn" :disabled="!hasPrev || loading" @click="prevChapter">{{ t('reader.prev') }}</button>
                <select v-model.number="selectChapter" @change="goChapter(selectChapter)" class="select"
                    :disabled="loading">
                    <option v-for="i in totalChapters" :key="i" :value="i - 1">{{ t('reader.chapterOption', { id: i }) }}</option>
                </select>
                <button class="btn" :disabled="!hasNext || loading" @click="nextChapter">{{ t('reader.next') }}</button>
                <button class="btn" @click="openTOC">{{ t('reader.toc') }}</button>
            </div>
        </header>

        <!-- 阅读设置 -->
        <section class="controls">
            <div class="control">
                <label>{{ t('reader.fontSize') }}: <strong>{{ fontSize }}px</strong></label>
                <input type="range" min="14" max="28" step="1" v-model.number="fontSize" @input="persist" />
            </div>

            <div class="control">
                <label>{{ t('reader.lineHeight') }}: <strong>{{ lineHeight.toFixed(2) }}</strong></label>
                <input type="range" min="1.2" max="2.2" step="0.05" v-model.number="lineHeight" @input="persist" />
            </div>

            <div class="control">
                <label>{{ t('reader.theme') }}:</label>
                <div class="seg">
                    <button class="seg-btn" :class="{ active: theme === 'light' }" @click="setTheme('light')">{{ t('reader.light') }}</button>
                    <button class="seg-btn" :class="{ active: theme === 'sepia' }"
                        @click="setTheme('sepia')">{{ t('reader.sepia') }}</button>
                    <button class="seg-btn" :class="{ active: theme === 'dark' }" @click="setTheme('dark')">{{ t('reader.dark') }}</button>
                </div>
            </div>

            <div class="control auto">
                <div class="auto-row">
                    <button class="btn primary" @click="toggleAuto" :disabled="loading">
                        {{ isAuto ? t('reader.pauseAuto') : t('reader.startAuto') }}
                    </button>
                    <label class="speed">{{ t('reader.speed') }}: <strong>{{ autoSpeed }} px/s</strong></label>
                    <input type="range" min="60" max="420" step="10" v-model.number="autoSpeed"
                        @input="persistAutoSpeed" />
                </div>
                <small class="hint">{{ t('reader.autoHint') }}</small>
            </div>
        </section>

        <!-- 内容区 -->
        <main class="reader-body" ref="scrollEl" :style="contentStyle" @scroll.passive="onScroll">
            <!-- 加载状态 -->
            <div v-if="loading" class="skeleton">
                <div class="sk-title"></div>
                <div class="sk-line" v-for="i in 16" :key="i"></div>
            </div>

            <!-- 错误状态 -->
            <div v-else-if="error" class="error">
                <p>{{ t('reader.loadFailed') }} {{ error }}</p>
                <button class="btn primary" @click="reload">{{ t('reader.retry') }}</button>
            </div>

            <!-- 正常内容 -->
            <article v-else class="chapter">
                <h2>{{ t('reader.chapterTitle', { id: currentChapter + 1, title: chapterData?.title || '' }) }}</h2>
                <p v-for="(p, i) in (chapterData?.paragraphs || [])" :key="i">
                    {{ p }}
                </p>
            </article>
        </main>
    </div>
</template>

<script lang="ts">
import { defineComponent, computed, ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getChapter, getChapterCount, type ChapterData } from '../services/chapters'
import { getProgress, saveProgress } from '../services/progress'
import { getUser } from '../services/auth'
import { useI18n } from '../i18n'

type Theme = 'light' | 'dark' | 'sepia'

export default defineComponent({
    name: 'ReaderView',
    setup() {
        const { t } = useI18n()
        const route = useRoute()
        const router = useRouter()
        const id = String(route.params.id ?? 'unknown')
        const qp = route.query.progress
        const startProgress = Number(Array.isArray(qp) ? qp[0] : qp) || 0
        const bookTitle = computed(() => t('reader.demoBook', { id }))

        // 基础状态
        const totalChapters = ref<number>(1)              // 来自“后端”
        const currentChapter = ref<number>(0)            // 0-based
        const chapterData = ref<ChapterData | null>(null)
        const loading = ref<boolean>(false)
        const error = ref<string | null>(null)
        const selectChapter = ref<number>(0)

        // —— 章节持久化
        const storageKey = (k: string) => `reader:settings:${id}:${k}`
        const saveChapter = () => localStorage.setItem(storageKey('lastChapter'), String(currentChapter.value))
        const last = Number(localStorage.getItem(storageKey('lastChapter')) || '0') || 0

        // —— 阅读设置
        const fontSize = ref<number>(Number(localStorage.getItem(storageKey('fontSize')) || 18))
        const lineHeight = ref<number>(Number(localStorage.getItem(storageKey('lineHeight')) || 1.6))
        const theme = ref<Theme>((localStorage.getItem(storageKey('theme')) as Theme) || autoPreferTheme())
        function autoPreferTheme(): Theme {
            return 'dark'
        }
        const persist = () => {
            localStorage.setItem(storageKey('fontSize'), String(fontSize.value))
            localStorage.setItem(storageKey('lineHeight'), String(lineHeight.value))
            localStorage.setItem(storageKey('theme'), theme.value)
        }
        const setTheme = (t: Theme) => { theme.value = t; persist() }

        // —— 自动翻页
        const isAuto = ref(false)
        const autoSpeed = ref<number>(Number(localStorage.getItem(storageKey('autoSpeed')) || 140))
        let raf: number | null = null
        const scrollEl = ref<HTMLElement | null>(null)
        let lastTs = 0
        const persistAutoSpeed = () => localStorage.setItem(storageKey('autoSpeed'), String(autoSpeed.value))
        const step = (ts: number) => {
            if (!isAuto.value || !scrollEl.value) return
            const dt = lastTs ? (ts - lastTs) / 1000 : 0
            lastTs = ts
            const el = scrollEl.value
            const before = el.scrollTop
            el.scrollTop = Math.min(el.scrollTop + autoSpeed.value * dt, el.scrollHeight - el.clientHeight)
            if (el.scrollTop >= el.scrollHeight - el.clientHeight - 0.5 || Math.abs(el.scrollTop - before) < 0.1) {
                isAuto.value = false
                cancel()
                return
            }
            raf = requestAnimationFrame(step)
        }
        const startAuto = () => { if (!isAuto.value) { isAuto.value = true; lastTs = 0; raf = requestAnimationFrame(step) } }
        const cancel = () => { if (raf != null) cancelAnimationFrame(raf); raf = null }
        const toggleAuto = () => { isAuto.value ? (isAuto.value = false, cancel()) : startAuto() }

        const restoredOnce = ref(false)
        async function restoreFromServerOnce() {
            console.log('尝试从服务器恢复进度...')
            console.log({ clientId, bookId })
            console.log('currentChapter:', currentChapter.value)
            console.log('restoredOnce:', restoredOnce.value)
            if (restoredOnce.value) return
            restoredOnce.value = true
            try {
                const p = await getProgress(clientId, bookId)
                console.log('服务器进度：', p)
                if (p.exists) {
                    const target = Math.min(Math.max(0, p.chapterIndex), Math.max(0, totalChapters.value - 1))
                    if (target !== currentChapter.value) {
                        currentChapter.value = target
                        selectChapter.value = target
                        await loadChapter(target)
                    }
                    await nextTick()
                    requestAnimationFrame(() => {
                        if (!scrollEl.value) return
                        const el = scrollEl.value
                        console.log('滚动元素高度：', el.scrollHeight, el.clientHeight)
                        console.log('恢复滚动位置：', p.scrollRatio)
                        el.scrollTop = p.scrollRatio * (el.scrollHeight - el.clientHeight)
                    })
                }
            } catch { }
        }


        // —— 路由与初始化
        const mapProgressToChapter = (progress: number, total: number) =>
            Math.min(total - 1, Math.max(0, Math.floor((progress / 100) * (total - 1))))

        const resetScroll = () => { if (scrollEl.value) scrollEl.value.scrollTop = 0 }
        const overallProgress = computed(() =>
            totalChapters.value > 1 ? (currentChapter.value / (totalChapters.value - 1)) * 100 : 0
        )

        const hasPrev = computed(() => currentChapter.value > 0)
        const hasNext = computed(() => currentChapter.value < totalChapters.value - 1)

        // 持久化client进度
        function ensureClientId(): string {
            const KEY = 'novels_client_id'
            const user = getUser()
            // 登录后用 userId 作为前缀，便于与匿名区分
            const preferred = user ? `user-${user.id}` : null
            let id = localStorage.getItem(KEY)
            if (preferred && id !== preferred) {
                id = preferred
                localStorage.setItem(KEY, id)
            }
            if (!id) {
                id = crypto.randomUUID?.() || String(Date.now()) // 兜底
                localStorage.setItem(KEY, id)
            }
            return id
        }
        const clientId = ensureClientId()
        const bookId = Number(id) || 1  // 这里用路由里的书ID，你的 Reader 路由是 /reader/:id

        // —— 加载章节（从“后端接口/Mock服务”）
        let loadToken = 0
        const loadChapter = async (idx: number) => {
            loading.value = true
            error.value = null
            chapterData.value = null
            isAuto.value = false
            cancel()
            lastTs = 0
            const myToken = ++loadToken
            try {
                const data = await getChapter(id, idx)
                if (myToken !== loadToken) return // 丢弃过期请求
                chapterData.value = data
                loading.value = false
                resetScroll()
                saveChapter()
            } catch (e: any) {
                if (myToken !== loadToken) return
                error.value = e?.message || t('reader.unknownError')
                loading.value = false
            }
        }

        const openTOC = () => {
            router.push({ name: 'TOC', params: { id }, query: { current: String(currentChapter.value) } })
        }


        const goChapter = async (idx: number) => {
            if (idx < 0 || idx >= totalChapters.value) return
            try { await saveProgress(clientId, bookId, currentChapter.value, 0) } catch { }
            currentChapter.value = idx
            selectChapter.value = idx
            await loadChapter(idx)
            try { await saveProgress(clientId, bookId, currentChapter.value, 0) } catch { }
        }
        const nextChapter = () => { if (hasNext.value) goChapter(currentChapter.value + 1) }
        const prevChapter = () => { if (hasPrev.value) goChapter(currentChapter.value - 1) }
        const reload = () => loadChapter(currentChapter.value)

        // 滚动事件 节流保存
        let saveTimer: number | null = null
        const SAVE_DELAY = 800 // ms

        const scheduleSave = () => {
            if (saveTimer) window.clearTimeout(saveTimer)
            saveTimer = window.setTimeout(async () => {
                if (!scrollEl.value) return
                const el = scrollEl.value
                const ratio = el.scrollHeight > el.clientHeight
                    ? el.scrollTop / (el.scrollHeight - el.clientHeight)
                    : 0
                try {
                    await saveProgress(clientId, bookId, currentChapter.value, Math.max(0, Math.min(1, ratio)))
                } catch { /* 静默失败 */ }
            }, SAVE_DELAY)
        }

        const onScroll = () => {
            console.log('滚动中...')
            scheduleSave()
        }

        // 键盘快捷键
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'ArrowRight') nextChapter()
            else if (e.key === 'ArrowLeft') prevChapter()
        }

        window.addEventListener('beforeunload', () => {
            if (!scrollEl.value) return
            const el = scrollEl.value
            const ratio = el.scrollHeight > el.clientHeight
                ? el.scrollTop / (el.scrollHeight - el.clientHeight)
                : 0
            const payload = JSON.stringify({ chapterIndex: currentChapter.value, scrollRatio: ratio })
            const url = `/api/progress/${encodeURIComponent(clientId)}/books/${bookId}`
            fetch(url, { method: 'PUT', body: payload, headers: { 'Content-Type': 'application/json' }, keepalive: true })
                .catch(() => {})
        })


        onMounted(async () => {
            window.addEventListener('keydown', onKey)
            // 先拿总章节数
            try {
                const cnt = await getChapterCount(id)
                totalChapters.value = Math.max(1, cnt || 0)
            } catch (e:any) {
                error.value = e?.message || t('reader.chapterCountFailed')
                totalChapters.value = 1
            }
            // 计算初始章节：优先URL的progress，其次本地记录
            const initChapter = Number.isFinite(startProgress) && startProgress > 0
                ? mapProgressToChapter(startProgress, totalChapters.value)
                : last
            currentChapter.value = Math.min(Math.max(0, initChapter), totalChapters.value - 1)
            selectChapter.value = currentChapter.value
            await loadChapter(currentChapter.value)
            await restoreFromServerOnce()
        })

        onBeforeUnmount(() => { cancel(); window.removeEventListener('keydown', onKey) })

        // —— 主题与样式
        const themeClass = computed(() => `theme-${theme.value}`)
        const themeVars = computed(() => {
            if (theme.value === 'dark') {
                return { '--bg': '#0f1115', '--panel': '#141721', '--text': '#f6f7fb', '--muted': '#aeb3c2' }
            } else if (theme.value === 'sepia') {
                return { '--bg': '#f4efe2', '--panel': '#fbf7ee', '--text': '#3e3a37', '--muted': '#7d7366' }
            }
            return { '--bg': '#ffffff', '--panel': '#ffffff', '--text': '#1a1c1f', '--muted': '#6b7280' }
        })
        const contentStyle = computed(() => ({
            fontSize: `${fontSize.value}px`,
            lineHeight: String(lineHeight.value),
            color: 'var(--text)'
        }))

        return {
            id, bookTitle,
            // 列表/章节
            totalChapters, currentChapter, chapterData, openTOC,
            hasPrev, hasNext, selectChapter, goChapter, nextChapter, prevChapter, reload,
            // 状态
            loading, error,
            // 设置
            fontSize, lineHeight, theme, setTheme, persist,
            // 自动翻页
            isAuto, autoSpeed, toggleAuto, persistAutoSpeed,
            // 视图
            themeClass, themeVars, contentStyle,
            // 进度与滚动
            overallProgress, scrollEl, onScroll,
            // 返回
            t,
            goBack: () => router.back()
        }
    }
})
</script>

<style scoped>
.reader-root {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    background: var(--bg);
    transition: background .2s ease;
}

.reader-head {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 12px;
    padding: 12px 18px;
    border-bottom: 1px solid var(--border-primary);
    background: rgba(11, 18, 32, 0.88);
    backdrop-filter: blur(8px);
    position: sticky;
    top: 0;
    z-index: 5;
}

.meta .title {
    font-weight: 700;
    color: var(--text);
}

.meta .sub {
    color: var(--muted);
    font-size: 0.9rem;
    margin-top: 6px;
}

.chapter-controls {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}

.select {
    padding: 6px 10px;
    border-radius: 8px;
    border: 1px solid var(--border-primary);
    background: var(--bg-secondary);
    color: var(--text-primary);
}

.controls {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 12px;
    padding: 12px 18px;
    border-bottom: 1px solid var(--border-primary);
    background: var(--bg-card);
}

.control {
    display: flex;
    flex-direction: column;
    gap: 8px;
    color: var(--text);
}

.control label {
    font-size: 0.92rem;
    color: var(--muted);
}

.control input[type="range"] {
    width: 100%;
    accent-color: var(--orchid);
}

.seg {
    display: flex;
    gap: 8px;
}

.seg-btn {
    padding: 6px 10px;
    border-radius: 8px;
    border: 1px solid var(--border-primary);
    background: var(--bg-secondary);
    color: var(--text-primary);
    cursor: pointer;
}

.seg-btn.active {
    background: var(--orchid-20);
    border-color: var(--border-accent);
}

.control.auto {
    grid-column: 1 / -1;
}

.auto-row {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
}

.hint {
    color: var(--muted);
}

.reader-body {
    padding: 22px;
    flex: 1;
    overflow: auto;
    background: linear-gradient(180deg, rgba(11, 18, 32, 0.1), rgba(11, 18, 32, 0.35));
}

article.chapter {
    max-width: 860px;
    margin: 0 auto;
    background: var(--panel);
    padding: 20px;
    border-radius: 14px;
    border: 1px solid rgba(120, 120, 140, 0.25);
    box-shadow: 0 8px 30px rgba(11, 22, 60, 0.16);
}

.chapter h2 {
    margin: 0 0 12px 0;
    color: var(--text);
}

.btn {
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid var(--border-primary);
    background: var(--bg-secondary);
    color: var(--text-primary);
    cursor: pointer;
}

.btn.outline {
    background: transparent;
}

.btn.primary {
    background: linear-gradient(135deg, var(--orchid), var(--orchid-dark));
    color: white;
    border: none;
    box-shadow: var(--shadow-sm);
}

.btn.primary:hover {
    transform: translateY(-1px);
    box-shadow: var(--shadow-glow);
}

input[type="range"] {
    height: 22px;
}

.theme-dark .chapter {
    box-shadow: 0 14px 40px rgba(0, 0, 0, 0.35);
}

/* 加载骨架 */
.skeleton {
    max-width: 860px;
    margin: 0 auto;
    background: var(--panel);
    padding: 20px;
    border-radius: 14px;
    border: 1px solid rgba(120, 120, 140, 0.25);
}

.sk-title {
    height: 22px;
    width: 50%;
    background: rgba(120, 120, 140, 0.15);
    border-radius: 6px;
    margin-bottom: 12px;
}

.sk-line {
    height: 14px;
    width: 100%;
    background: rgba(120, 120, 140, 0.12);
    border-radius: 6px;
    margin: 10px 0;
}

.error {
    max-width: 860px;
    margin: 0 auto;
    background: var(--panel);
    color: var(--text);
    padding: 20px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    gap: 12px;
}
</style>
