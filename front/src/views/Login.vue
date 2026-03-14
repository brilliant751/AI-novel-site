<template>
  <div class="login-root">
    <form class="card" @submit.prevent="onSubmit">
      <h2>{{ t('login.title') }}</h2>
      <label>{{ t('login.email') }}</label>
      <input v-model="email" type="email" required placeholder="you@example.com" />

      <label>{{ t('login.password') }}</label>
      <input v-model="password" type="password" required minlength="6" :placeholder="t('login.passwordHint')" />

      <button class="btn" type="submit" :disabled="loading">{{ t('login.submit') }}</button>
      <p class="muted">
        {{ t('login.noAccount') }}
        <RouterLink to="/register">{{ t('login.goRegister') }}</RouterLink>
      </p>
      <p v-if="error" class="error">{{ t('common.failed') }}: {{ error }}</p>
    </form>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { login, saveAuth } from '../services/auth'
import { useI18n } from '../i18n'

export default defineComponent({
  name: 'LoginView',
  components: { RouterLink },
  setup() {
    const { t } = useI18n()
    const router = useRouter()
    const route = useRoute()
    const email = ref('')
    const password = ref('')
    const loading = ref(false)
    const error = ref('')

    const onSubmit = async () => {
      loading.value = true
      error.value = ''
      try {
        const { token, user } = await login(email.value, password.value)
        saveAuth(token, user)
        const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
        await router.push(redirect)
      } catch (err) {
        error.value = err instanceof Error ? err.message : t('login.failed')
      } finally {
        loading.value = false
      }
    }

    return { email, password, loading, error, onSubmit, t }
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

input {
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
