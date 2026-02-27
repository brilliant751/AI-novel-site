<template>
  <div class="login-root">
    <form class="card" @submit.prevent="onSubmit">
      <h2>登录</h2>
      <label>邮箱</label>
      <input v-model="email" type="email" required placeholder="you@example.com" />

      <label>密码</label>
      <input v-model="password" type="password" required minlength="6" placeholder="至少 6 位" />

      <button class="btn" type="submit" :disabled="loading">{{ mode === 'login' ? '登录' : '注册并登录' }}</button>
      <p class="muted">{{ mode === 'login' ? '还没有账号？' : '已有账号？' }}
        <a href="#" @click.prevent="toggleMode">{{ mode === 'login' ? '去注册' : '去登录' }}</a>
      </p>
      <p v-if="error" class="error">失败：{{ error }}</p>
    </form>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from 'vue'
import { useRouter } from 'vue-router'
import { login, register, saveAuth } from '../services/auth'

export default defineComponent({
  name: 'LoginView',
  setup() {
    const router = useRouter()
    const email = ref('')
    const password = ref('')
    const mode = ref<'login' | 'register'>('login')
    const loading = ref(false)
    const error = ref<string | null>(null)

    const onSubmit = async () => {
      loading.value = true
      error.value = null
      try {
        const fn = mode.value === 'login' ? login : register
        const { token, user } = await fn(email.value, password.value)
        saveAuth(token, user)
        await router.push('/')
      } catch (e:any) {
        error.value = e?.message || 'unknown error'
      } finally {
        loading.value = false
      }
    }

    const toggleMode = () => {
      mode.value = mode.value === 'login' ? 'register' : 'login'
      error.value = null
    }

    return { email, password, mode, loading, error, onSubmit, toggleMode }
  }
})
</script>

<style scoped>
.login-root{
  min-height:100vh;
  display:flex;
  align-items:center;
  justify-content:center;
  background: linear-gradient(135deg,#f8fafc,#eef2ff);
  padding:20px;
}
.card{
  width:320px;
  background:#fff;
  padding:20px;
  border-radius:12px;
  box-shadow:0 16px 40px rgba(0,0,0,0.08);
  display:flex;
  flex-direction:column;
  gap:10px;
}
label{ font-size:0.95rem; color:#333; }
input{
  padding:10px;
  border-radius:8px;
  border:1px solid #e0e0e0;
}
.btn{
  padding:10px;
  border:none;
  border-radius:8px;
  background:#1f3bff;
  color:white;
  cursor:pointer;
}
.muted{ color:#666; font-size:0.9rem; }
.error{ color:#c00; }
</style>
