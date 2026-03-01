<template>
  <div class="login-root">
    <form class="card" @submit.prevent="onSubmit">
      <h2>{{ t('register.title') }}</h2>
      <label>{{ t('register.email') }}</label>
      <input v-model="email" type="email" required placeholder="you@example.com" />

      <label>{{ t('register.password') }}</label>
      <input v-model="password" type="password" required minlength="6" :placeholder="t('register.passwordHint')" />

      <label>{{ t('register.role') }}</label>
      <select v-model="role">
        <option value="READER">{{ t('register.reader') }}</option>
        <option value="AUTHOR">{{ t('register.author') }}</option>
      </select>

      <button class="btn" type="submit" :disabled="loading">{{ t('register.submit') }}</button>
      <p class="muted">
        {{ t('register.hasAccount') }}
        <RouterLink to="/login">{{ t('register.goLogin') }}</RouterLink>
      </p>
      <p v-if="error" class="error">{{ t('common.failed') }}: {{ error }}</p>
    </form>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { register, saveAuth } from '../services/auth'
import type { UserRole } from '../services/auth'
import { useI18n } from '../i18n'

export default defineComponent({
  name: 'RegisterView',
  components: { RouterLink },
  setup() {
    const { t } = useI18n()
    const router = useRouter()
    const email = ref('')
    const password = ref('')
    const role = ref<UserRole>('READER')
    const loading = ref(false)
    const error = ref('')

    const onSubmit = async () => {
      loading.value = true
      error.value = ''
      try {
        const { token, user } = await register(email.value, password.value, role.value)
        saveAuth(token, user)
        await router.push('/')
      } catch (err) {
        error.value = err instanceof Error ? err.message : t('register.failed')
      } finally {
        loading.value = false
      }
    }

    return { email, password, role, loading, error, onSubmit, t }
  }
})
</script>

<style scoped>
.login-root { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px; background: #f5f7fb; }
.card { width: 320px; background: #fff; padding: 20px; border-radius: 12px; box-shadow: 0 16px 40px rgba(0, 0, 0, 0.08); display: flex; flex-direction: column; gap: 10px; }
label { font-size: 14px; color: #333; }
input, select { padding: 10px; border-radius: 8px; border: 1px solid #e0e0e0; }
.btn { padding: 10px; border: none; border-radius: 8px; background: #1f3bff; color: white; cursor: pointer; }
.muted { color: #666; font-size: 14px; }
.error { color: #c00; }
</style>
