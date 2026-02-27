<template>
  <div class="profile">
    <header>
      <h1>个人中心</h1>
      <p v-if="me">{{ me.email }} · {{ me.role }}</p>
    </header>

    <section class="panel">
      <h2>个人资料</h2>
      <form @submit.prevent="saveProfile" class="form">
        <input v-model="nickname" placeholder="昵称" />
        <input v-model="avatarUrl" placeholder="头像 URL" />
        <textarea v-model="bio" rows="3" placeholder="个人简介" />
        <button type="submit" :disabled="saving">保存资料</button>
      </form>
      <p v-if="message" class="message">{{ message }}</p>
    </section>

    <section class="panel" v-if="me && (me.role === 'AUTHOR' || me.role === 'ADMIN')">
      <h2>我的发布</h2>
      <ul v-if="published.length">
        <li v-for="book in published" :key="book.id">
          <div>{{ book.title }} · {{ book.reviewStatus }}</div>
          <RouterLink :to="`/author/edit/${book.id}`">编辑</RouterLink>
        </li>
      </ul>
      <p v-else>暂无发布作品</p>
    </section>

    <section class="panel">
      <h2>我的收藏</h2>
      <ul v-if="favorites.length">
        <li v-for="book in favorites" :key="book.id">
          <RouterLink :to="`/reader/${book.id}`">{{ book.title }}</RouterLink>
        </li>
      </ul>
      <p v-else>暂无收藏</p>
    </section>
  </div>
</template>

<script lang="ts">
import { defineComponent, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { clearAuth } from '../services/auth'
import { getMe, getMyFavorites, getMyPublished, updateProfile } from '../services/users'
import type { BookListItem } from '../services/books'
import type { FavoriteBook } from '../services/favorites'

export default defineComponent({
  name: 'ProfileView',
  components: { RouterLink },
  setup() {
    const me = ref<Awaited<ReturnType<typeof getMe>> | null>(null)
    const published = ref<BookListItem[]>([])
    const favorites = ref<FavoriteBook[]>([])
    const nickname = ref('')
    const avatarUrl = ref('')
    const bio = ref('')
    const saving = ref(false)
    const message = ref('')

    const load = async () => {
      try {
        me.value = await getMe()
        nickname.value = me.value.profile?.nickname || ''
        avatarUrl.value = me.value.profile?.avatarUrl || ''
        bio.value = me.value.profile?.bio || ''
        favorites.value = await getMyFavorites()
        if (me.value.role === 'AUTHOR' || me.value.role === 'ADMIN') {
          published.value = await getMyPublished()
        }
      } catch (error) {
        clearAuth()
      }
    }

    const saveProfile = async () => {
      saving.value = true
      message.value = ''
      try {
        await updateProfile({
          nickname: nickname.value,
          avatarUrl: avatarUrl.value,
          bio: bio.value
        })
        message.value = '已保存'
        await load()
      } catch (error) {
        message.value = error instanceof Error ? error.message : '保存失败'
      } finally {
        saving.value = false
      }
    }

    onMounted(load)

    return {
      me,
      published,
      favorites,
      nickname,
      avatarUrl,
      bio,
      saving,
      message,
      saveProfile
    }
  }
})
</script>

<style scoped>
.profile { max-width: 960px; margin: 0 auto; padding: 20px; display: grid; gap: 16px; }
.panel { border: 1px solid #ececec; border-radius: 12px; background: #fff; padding: 14px; }
.form { display: grid; gap: 10px; }
input, textarea { padding: 8px 10px; border-radius: 8px; border: 1px solid #ddd; }
button { width: fit-content; padding: 8px 12px; border: none; border-radius: 8px; background: #1f3bff; color: #fff; cursor: pointer; }
ul { margin: 0; padding-left: 16px; display: grid; gap: 8px; }
.message { margin: 6px 0 0; color: #0a7a2f; }
</style>
