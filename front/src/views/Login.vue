<template>
  <div class="login-root">
    <form class="card" @submit.prevent="onSubmit">
      <h2>登录</h2>
      <label>邮箱</label>
      <input v-model="email" type="email" required placeholder="you@example.com" />

      <label>密码</label>
      <input v-model="password" type="password" required minlength="6" placeholder="至少 6 位" />

      <button class="btn" type="submit" :disabled="loading">登录</button>
      <p class="muted">
        没有账号？
        <RouterLink to="/register">去注册</RouterLink>
      </p>
      <p v-if="error" class="error">失败：{{ error }}</p>
    </form>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { login, saveAuth } from '../services/auth'

export default defineComponent({
  name: 'LoginView',
  components: { RouterLink },
  setup() {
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
        error.value = err instanceof Error ? err.message : '登录失败'
      } finally {
        loading.value = false
      }
    }

    return { email, password, loading, error, onSubmit }
  }
})
</script>

<style scoped>
.login-root { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px; background: #f5f7fb; }
.card { width: 320px; background: #fff; padding: 20px; border-radius: 12px; box-shadow: 0 16px 40px rgba(0, 0, 0, 0.08); display: flex; flex-direction: column; gap: 10px; }
label { font-size: 14px; color: #333; }
input { padding: 10px; border-radius: 8px; border: 1px solid #e0e0e0; }
.btn { padding: 10px; border: none; border-radius: 8px; background: #1f3bff; color: white; cursor: pointer; }
.muted { color: #666; font-size: 14px; }
.error { color: #c00; }
</style>
