<template>
  <div class="sheet-backdrop" @click.self="close">
    <div
      class="bottom-sheet"
      role="dialog"
      aria-modal="true"
      :aria-label="`书籍详情 ${book.title}`"
    >
      <div class="sheet-grabber" @mousedown.prevent @touchstart.prevent></div>

      <header class="sheet-head">
        <div>
          <h3 class="book-title">{{ book.title }}</h3>
          <div class="book-sub">作者：{{ book.author }} · 章节：{{ book.chapters ?? '未知' }}</div>
        </div>

        <div class="head-actions">
          <button class="fav" @click="toggleFav">{{ book.fav ? '★ 已收藏' : '☆ 收藏' }}</button>
          <button class="close" @click="close" aria-label="关闭">关闭</button>
        </div>
      </header>

      <div class="sheet-body">
        <section class="summary">
          <h4>简介</h4>
          <p>{{ book.summary }}</p>
        </section>

        <section class="progress-editor">
          <h4>阅读进度</h4>
          <div class="progress-row">
            <input
              type="range"
              min="0"
              max="100"
              v-model.number="localProgress"
            />
            <div class="percent">{{ localProgress }}%</div>
          </div>
          <div class="actions">
            <button @click="saveProgress">保存进度</button>
            <button class="ghost" @click="resetProgress">重置为 0%</button>
            <!-- 新增：开始阅读 按钮 -->
            <button class="start" @click="startReading">开始阅读</button>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, type PropType, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

type Book = {
  id: number
  title: string
  author: string
  summary: string
  progress: number
  fav: boolean
  chapters?: number
}

export default defineComponent({
  name: 'BookDetailDrawer',
  props: {
    book: { type: Object as PropType<Book>, required: true }
  },
  emits: ['close', 'update-progress', 'toggle-fav'],
  setup(props, { emit }) {
    const router = useRouter()
    const localProgress = ref<number>(props.book.progress ?? 0)

    // 当父组件切换书时同步本地值
    watch(
      () => props.book.id,
      () => {
        localProgress.value = props.book.progress ?? 0
      }
    )

    const close = () => emit('close')
    const saveProgress = () => {
      emit('update-progress', { id: props.book.id, progress: Math.round(localProgress.value) })
    }
    const resetProgress = () => {
      localProgress.value = 0
      saveProgress()
    }
    const toggleFav = () => {
      emit('toggle-fav', { id: props.book.id })
    }

    // 新增：开始阅读
    const startReading = async () => {
      // 先保存当前进度（保证数据同步）
      saveProgress()
      // 关闭弹窗
      emit('close')
      // 跳转到阅读器页面，并把进度通过 query 传递
      await router.push({
        name: 'Reader',
        params: { id: String(props.book.id) },
        query: { progress: String(Math.round(localProgress.value)) }
      })
    }

    return { localProgress, close, saveProgress, resetProgress, toggleFav, startReading }
  }
})
</script>

<style scoped>
/* 背景遮罩（整个视窗） */
.sheet-backdrop{
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.36);
  display:flex;
  align-items:flex-end;
  justify-content:center;
  z-index: 90;
  padding: 12px;
  box-sizing: border-box;
}

/* 底部弹窗主体 */
.bottom-sheet{
  width: 100%;
  max-width: 920px;
  height: min(72vh, 720px);
  background: #fff;
  border-radius: 14px 14px 8px 8px;
  box-shadow: 0 30px 60px rgba(11,22,60,0.28);
  display:flex;
  flex-direction:column;
  overflow:hidden;
  transform: translateY(100%);
  animation: sheet-slide-up .28s cubic-bezier(.22,.98,.32,1) forwards;
}

/* 上滑入场动画 */
@keyframes sheet-slide-up {
  from { transform: translateY(100%); }
  to   { transform: translateY(0);    }
}

/* 可拖拽的抓手视觉提示 */
.sheet-grabber{
  width:48px;
  height:6px;
  border-radius:6px;
  background: #e6e6e6;
  margin:10px auto 6px auto;
}

/* 头部 */
.sheet-head{
  display:flex;
  justify-content:space-between;
  align-items:flex-start;
  padding:12px 16px;
  border-bottom:1px solid #f3f4f6;
}
.book-title{ margin:0; font-size:1.05rem; font-weight:700; }
.book-sub{ color:#666; font-size:0.9rem; margin-top:6px; }
.head-actions{ display:flex; gap:8px; align-items:center; }

/* 收藏与关闭按钮样式 */
.fav{
  padding:8px 12px;
  border-radius:8px;
  background:#fff3e6;
  border:none;
  cursor:pointer;
  font-weight:600;
}
.close{
  padding:8px 10px;
  border-radius:8px;
  border:1px solid #eee;
  background:#fff;
  cursor:pointer;
}

/* 主体滚动区域 */
.sheet-body{
  padding:14px 16px;
  overflow:auto;
  display:flex;
  flex-direction:column;
  gap:18px;
}

/* 内容样式 */
.summary p{ color:#333; line-height:1.6; margin:6px 0 0 0; }

/* 进度编辑 */
.progress-editor .progress-row{
  display:flex;
  gap:12px;
  align-items:center;
}
.progress-editor input[type="range"]{
  flex:1;
  appearance:none;
  height:6px;
  border-radius:8px;
  background: linear-gradient(90deg,#7b61ff,#4fc3f7);
  outline:none;
}
.progress-editor input[type="range"]::-webkit-slider-thumb{
  -webkit-appearance:none;
  width:18px;
  height:18px;
  border-radius:50%;
  background:#fff;
  border:3px solid rgba(255,255,255,0.6);
  box-shadow:0 4px 12px rgba(31,59,255,0.18);
}
.percent{ width:56px; text-align:center; font-weight:700; }

/* 操作按钮 */
.actions{ display:flex; gap:10px; margin-top:8px; align-items:center; }
.actions button{
  padding:8px 12px; border-radius:8px; border:none; cursor:pointer; background:#1f3bff; color:#fff;
}
.actions .ghost{ background:#f5f6ff; color:#1f3bff; border:1px solid #e8eaff; }
.actions .start {
  background: linear-gradient(90deg,#ff8a00,#ff5f6d);
  color: white;
  box-shadow: 0 8px 18px rgba(255,90,110,0.18);
  font-weight:700;
}
.actions .start:hover { transform: translateY(-1px); }

/* 响应式：小屏幕时顶边距更小，sheet 占比更高 */
@media (max-width:600px){
  .bottom-sheet{
    height: 86vh;
    border-radius: 10px 10px 0 0;
  }
}
</style>
