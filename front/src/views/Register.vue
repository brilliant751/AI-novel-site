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
.login-root {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.card {
  width: min(360px, 100%);
  background: linear-gradient(145deg, rgba(30, 41, 59, 0.9), rgba(26, 35, 50, 0.96));
  border: 1px solid var(--border-primary);
  border-radius: 20px;
  box-shadow: var(--shadow-lg);
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

h2 {
  margin: 0 0 4px;
}

label {
  font-size: 13px;
  color: var(--text-secondary);
}

input,
select {
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--border-primary);
  background: var(--bg-secondary);
  color: var(--text-primary);
}

.btn {
  margin-top: 6px;
  padding: 10px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(135deg, var(--orchid), var(--orchid-dark));
  color: white;
  cursor: pointer;
  transition: transform .18s ease, box-shadow .18s ease;
}

.btn:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-glow);
}

.muted {
  color: var(--text-secondary);
  font-size: 14px;
  margin: 0;
}

.error {
  margin: 0;
  color: #fecaca;
}
</style>
