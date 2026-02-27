<template>
  <header class="navbar">
    <div class="left">
      <div class="brand" @click="go('bookshelf')">NovelSite</div>
      <nav class="nav">
        <button :class="{active: active==='bookshelf'}" @click="go('bookshelf')">书架</button>
        <button :class="{active: active==='rankings'}" @click="go('rankings')">排行榜</button>
        <button :class="{active: active==='search'}" @click="go('search')">搜索</button>
        <button :class="{active: active==='categories'}" @click="go('categories')">分类</button>
        <button :class="{active: active==='favorites'}" @click="go('favorites')">收藏</button>
      </nav>
    </div>

    <div class="right">
      <div v-if="user" class="account" @click.stop="toggleDropdown" ref="acctRef">
        <span class="avatar">{{ user.email }}</span>
        <svg class="caret" width="12" height="12" viewBox="0 0 24 24"><path fill="currentColor" d="M7 10l5 5 5-5z"/></svg>
        <div v-if="open" class="dropdown" @click.stop>
          <ul>
            <li @click="toPersonal">个人信息</li>
            <li @click="logout">登出</li>
          </ul>
        </div>
      </div>
      <button v-else class="btn" @click="goLogin">登录</button>
    </div>
  </header>
</template>

<script lang="ts">
import { defineComponent, onMounted, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import { clearAuth, getUser } from '../services/auth'
export default defineComponent({
  name: 'NavBar',
  props: {
    active: { type: String as () => 'bookshelf'|'rankings'|'search'|'categories'|'favorites', required: false, default: 'bookshelf' }
  },
  emits: ['navigate'],
  setup(props, { emit }) {
    const router = useRouter()
    const open = ref(false)
    const acctRef = ref<HTMLElement | null>(null)
    const user = ref(getUser())

    const go = (name: typeof props.active) => {
      emit('navigate', name)
      open.value = false
    }

    const toggleDropdown = () => { open.value = !open.value }

    const onBodyClick = (e: MouseEvent) => {
      // 关闭下拉（点击外部）
      if (!acctRef.value) return
      if (!acctRef.value.contains(e.target as Node)) open.value = false
    }

    const toPersonal = () => {
      router.push({ name: 'Personal' })
    }

    const logout = () => {
      clearAuth()
      user.value = null
      open.value = false
    }

    const goLogin = () => router.push({ name: 'Login' })

    onMounted(() => window.addEventListener('click', onBodyClick))
    onBeforeUnmount(() => window.removeEventListener('click', onBodyClick))

    return { open, acctRef, go, toggleDropdown, toPersonal, logout, user, goLogin }
  }
})
</script>

<style scoped>
.navbar{
  display:flex;
  align-items:center;
  justify-content:space-between;
  padding:12px 20px;
  background: linear-gradient(90deg,#ffffff,#fbfbfb);
  border-bottom: 1px solid #eee;
  gap:12px;
  position: sticky;
  top: 0;
  z-index: 40;
}
.left{ display:flex; align-items:center; gap:16px; }
.brand{
  font-weight:800;
  font-size:1.15rem;
  cursor:pointer;
}
.nav button{
  background:transparent;
  border: none;
  padding:8px 12px;
  margin-right:6px;
  border-radius:8px;
  cursor:pointer;
  font-size:0.95rem;
}
.nav button.active {
  background:#f2f5ff;
  color:#1f3bff;
  box-shadow: inset 0 -2px 0 rgba(31,59,255,0.08);
}
.right{ display:flex; align-items:center; gap:12px; }
.account{
  position:relative;
  display:flex;
  align-items:center;
  gap:8px;
  padding:6px 10px;
  border-radius:14px;
  border: 1px solid #eee;
  cursor:pointer;
  user-select:none;
}
.avatar{ font-size:0.9rem; }
.caret{ opacity:0.7; transform:translateY(1px); }

.dropdown{
  position:absolute;
  right:0;
  margin-top:8px;
  background:white;
  border:1px solid #e6e6e6;
  border-radius:8px;
  box-shadow: 0 8px 24px rgba(16,24,40,0.08);
  overflow:hidden;
  min-width:140px;
}
.dropdown ul{ list-style:none; margin:0; padding:6px 0; }
.dropdown li{
  padding:10px 14px;
  cursor:pointer;
  font-size:0.95rem;
}
.dropdown li:hover{ background:#f6f7ff; }
.btn{
  padding:8px 12px;
  border-radius:8px;
  border:1px solid #e0e0e0;
  background:#fff;
  cursor:pointer;
}
</style>
