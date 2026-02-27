<template>
  <section class="page-section">
    <h2>分类</h2>
    <p class="muted">点击分类查看对应书单（占位）。</p>
    <div class="tag-grid">
      <button v-for="t in tags" :key="t" class="tag">{{ t }}</button>
    </div>
  </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
export default defineComponent({
  name: 'Categories',
  setup() {
    const tags = ['玄幻','都市','言情','历史','悬疑','科幻','轻小说','现实','灵异','经管']
    return { tags }
  }
})
</script>

<style scoped>
.tag-grid{ margin-top:12px; display:flex; flex-wrap:wrap; gap:10px; }
.tag{
  padding:8px 12px;
  border-radius:999px;
  border:1px solid #eee;
  background:#fff;
  cursor:pointer;
}
.tag:hover{ background:#f7f9ff; }
</style>
