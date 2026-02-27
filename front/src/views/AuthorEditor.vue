<template>
  <div class="author-editor">
    <header>
      <h1>{{ isEdit ? '编辑作品' : '发布作品' }}</h1>
      <RouterLink to="/profile">返回个人中心</RouterLink>
    </header>

    <form class="panel" @submit.prevent="submit">
      <label>书名</label>
      <input v-model="form.title" required />

      <label>作者名</label>
      <input v-model="form.author" />

      <label>封面 URL</label>
      <input v-model="form.coverUrl" />

      <label>分类（名称）</label>
      <input v-model="form.category" />

      <label>连载状态</label>
      <select v-model="form.status">
        <option value="SERIALIZING">连载中</option>
        <option value="FINISHED">完结</option>
      </select>

      <label>字数</label>
      <input v-model.number="form.wordCount" type="number" min="0" />

      <label>简介</label>
      <textarea v-model="form.intro" rows="5"></textarea>

      <div class="actions">
        <button type="submit" :disabled="saving">{{ isEdit ? '保存修改' : '提交审核' }}</button>
        <button v-if="isEdit" type="button" class="danger" @click="removeBook">删除作品</button>
      </div>
      <p v-if="message">{{ message }}</p>
    </form>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { createBook, deleteBook, getBook, updateBook } from '../services/books'

export default defineComponent({
  name: 'AuthorEditorView',
  components: { RouterLink },
  setup() {
    const route = useRoute()
    const router = useRouter()
    const id = Number(route.params.id)
    const isEdit = computed(() => Number.isFinite(id))
    const saving = ref(false)
    const message = ref('')

    const form = ref({
      title: '',
      author: '',
      coverUrl: '',
      category: '',
      status: 'SERIALIZING' as 'SERIALIZING' | 'FINISHED',
      wordCount: 0,
      intro: ''
    })

    const load = async () => {
      if (!isEdit.value) return
      const book = await getBook(id)
      form.value.title = book.title
      form.value.author = book.author
      form.value.coverUrl = book.coverUrl || ''
      form.value.category = book.category || ''
      form.value.status = book.status
      form.value.wordCount = book.wordCount
      form.value.intro = book.intro || ''
    }

    const submit = async () => {
      saving.value = true
      message.value = ''
      try {
        if (isEdit.value) {
          await updateBook(id, form.value)
          message.value = '保存成功，作品状态已重置为待审（作者修改后）。'
        } else {
          await createBook(form.value)
          message.value = '创建成功，等待管理员审核。'
          await router.push('/profile')
        }
      } catch (error) {
        message.value = error instanceof Error ? error.message : '提交失败'
      } finally {
        saving.value = false
      }
    }

    const removeBook = async () => {
      if (!isEdit.value) return
      saving.value = true
      message.value = ''
      try {
        await deleteBook(id)
        await router.push('/profile')
      } catch (error) {
        message.value = error instanceof Error ? error.message : '删除失败'
      } finally {
        saving.value = false
      }
    }

    onMounted(load)
    return { isEdit, form, saving, message, submit, removeBook }
  }
})
</script>

<style scoped>
.author-editor { max-width: 860px; margin: 0 auto; padding: 20px; display: grid; gap: 14px; }
.panel { border: 1px solid #ececec; border-radius: 12px; background: #fff; padding: 16px; display: grid; gap: 8px; }
input, textarea, select { padding: 8px 10px; border: 1px solid #ddd; border-radius: 8px; }
.actions { display: flex; gap: 10px; margin-top: 8px; }
button { padding: 8px 12px; border: none; border-radius: 8px; background: #1f3bff; color: #fff; cursor: pointer; }
button.danger { background: #b00020; }
</style>
