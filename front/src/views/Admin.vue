<template>
  <div class="admin">
    <header>
      <h1>管理员后台</h1>
      <button @click="reload" :disabled="loading">刷新</button>
    </header>

    <section class="panel">
      <h2>待审核作品</h2>
      <p v-if="loading">加载中...</p>
      <ul v-else-if="pending.length">
        <li v-for="book in pending" :key="book.id">
          <div>
            <strong>{{ book.title }}</strong>
            <span> · {{ book.author }} · {{ book.category || '未分类' }}</span>
          </div>
          <div class="actions">
            <input v-model="comments[book.id]" placeholder="审核意见（可选）" />
            <button @click="review(book.id, 'approve')">通过</button>
            <button class="danger" @click="review(book.id, 'reject')">驳回</button>
          </div>
        </li>
      </ul>
      <p v-else>暂无待审作品</p>
    </section>

    <section class="panel">
      <h2>用户角色管理</h2>
      <ul v-if="users.length">
        <li v-for="user in users" :key="user.id">
          <span>{{ user.email }}</span>
          <select :value="user.role" @change="changeRole(user.id, $event)">
            <option value="READER">READER</option>
            <option value="AUTHOR">AUTHOR</option>
            <option value="ADMIN">ADMIN</option>
          </select>
        </li>
      </ul>
      <p v-else>暂无用户</p>
    </section>

    <p v-if="message">{{ message }}</p>
  </div>
</template>

<script lang="ts">
import { defineComponent, onMounted, ref } from 'vue'
import { listPendingBooks, listUsers, reviewBook, updateUserRole } from '../services/admin'
import type { PendingBook, AdminUser } from '../services/admin'

export default defineComponent({
  name: 'AdminView',
  setup() {
    const pending = ref<PendingBook[]>([])
    const users = ref<AdminUser[]>([])
    const comments = ref<Record<number, string>>({})
    const loading = ref(false)
    const message = ref('')

    const reload = async () => {
      loading.value = true
      message.value = ''
      try {
        const [pendingList, userList] = await Promise.all([listPendingBooks(), listUsers()])
        pending.value = pendingList
        users.value = userList
      } catch (error) {
        message.value = error instanceof Error ? error.message : '加载失败'
      } finally {
        loading.value = false
      }
    }

    const review = async (bookId: number, action: 'approve' | 'reject') => {
      message.value = ''
      try {
        await reviewBook(bookId, action, comments.value[bookId] || '')
        await reload()
      } catch (error) {
        message.value = error instanceof Error ? error.message : '审核失败'
      }
    }

    const changeRole = async (userId: number, event: Event) => {
      const target = event.target as HTMLSelectElement
      const role = target.value as 'READER' | 'AUTHOR' | 'ADMIN'
      message.value = ''
      try {
        await updateUserRole(userId, role)
        await reload()
      } catch (error) {
        message.value = error instanceof Error ? error.message : '更新角色失败'
      }
    }

    onMounted(reload)
    return { pending, users, comments, loading, message, reload, review, changeRole }
  }
})
</script>

<style scoped>
.admin { max-width: 980px; margin: 0 auto; padding: 20px; display: grid; gap: 16px; }
header { display: flex; justify-content: space-between; align-items: center; }
.panel { border: 1px solid #ececec; border-radius: 12px; background: #fff; padding: 14px; }
ul { margin: 0; padding-left: 16px; display: grid; gap: 10px; }
li { display: grid; gap: 6px; }
.actions { display: flex; gap: 8px; flex-wrap: wrap; }
input, select { padding: 6px 8px; border: 1px solid #ddd; border-radius: 8px; }
button { padding: 6px 10px; border: none; border-radius: 8px; background: #1f3bff; color: #fff; cursor: pointer; }
button.danger { background: #b00020; }
</style>
