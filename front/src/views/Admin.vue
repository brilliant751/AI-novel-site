<template>
  <div class="admin">
    <header>
      <h1>{{ t('admin.title') }}</h1>
      <button @click="reload" :disabled="loading">{{ t('admin.refresh') }}</button>
    </header>

    <section class="panel">
      <h2>{{ t('admin.pendingBooks') }}</h2>
      <p v-if="loading" class="hint">{{ t('common.loading') }}</p>
      <ul v-else-if="pending.length">
        <li v-for="book in pending" :key="book.id">
          <div>
            <strong>{{ book.title }}</strong>
            <span> · {{ book.author }} · {{ book.category || t('common.uncategorized') }}</span>
          </div>
          <div class="actions">
            <input v-model="comments[book.id]" :placeholder="t('admin.reviewComment')" />
            <button @click="review(book.id, 'approve')">{{ t('admin.approve') }}</button>
            <button class="danger" @click="review(book.id, 'reject')">{{ t('admin.reject') }}</button>
          </div>
        </li>
      </ul>
      <p v-else class="hint">{{ t('admin.noPending') }}</p>
    </section>

    <section class="panel">
      <h2>{{ t('admin.userRoleMgmt') }}</h2>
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
      <p v-else class="hint">{{ t('admin.noUsers') }}</p>
    </section>

    <p v-if="message" class="hint">{{ message }}</p>
  </div>
</template>

<script lang="ts">
import { defineComponent, onMounted, ref } from 'vue'
import { listPendingBooks, listUsers, reviewBook, updateUserRole } from '../services/admin'
import type { PendingBook, AdminUser } from '../services/admin'
import { useI18n } from '../i18n'

export default defineComponent({
  name: 'AdminView',
  setup() {
    const { t } = useI18n()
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
        message.value = error instanceof Error ? error.message : t('admin.loadFailed')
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
        message.value = error instanceof Error ? error.message : t('admin.reviewFailed')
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
        message.value = error instanceof Error ? error.message : t('admin.roleFailed')
      }
    }

    onMounted(reload)
    return { pending, users, comments, loading, message, reload, review, changeRole, t }
  }
})
</script>

<style scoped>
.admin {
  max-width: 1000px;
  margin: 0 auto;
  padding: 20px;
  display: grid;
  gap: 16px;
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 18px;
  border: 1px solid var(--border-primary);
  background: linear-gradient(135deg, var(--bg-secondary), var(--bg-tertiary));
  padding: 14px 16px;
}

header h1 {
  margin: 0;
}

.panel {
  border: 1px solid var(--border-primary);
  border-radius: 16px;
  background: var(--bg-card);
  padding: 14px;
}

.panel h2 {
  margin: 0 0 10px;
}

ul {
  margin: 0;
  padding-left: 0;
  display: grid;
  gap: 10px;
}

li {
  list-style: none;
  display: grid;
  gap: 8px;
  border: 1px solid var(--border-primary);
  border-radius: 12px;
  padding: 10px;
  background: var(--bg-secondary);
}

.actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

input,
select {
  padding: 8px 10px;
  border: 1px solid var(--border-primary);
  border-radius: 10px;
  background: var(--bg-card);
  color: var(--text-primary);
}

button {
  padding: 8px 11px;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, var(--orchid), var(--orchid-dark));
  color: #fff;
  cursor: pointer;
}

button.danger {
  background: linear-gradient(135deg, #b91c1c, #dc2626);
}

.hint {
  margin: 0;
  color: var(--text-secondary);
}
</style>
