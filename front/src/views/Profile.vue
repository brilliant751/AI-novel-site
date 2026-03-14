<template>
  <div class="profile">
    <header>
      <h1>{{ t('profile.title') }}</h1>
      <p v-if="me">{{ me.email }} · {{ me.role }}</p>
    </header>

    <section class="panel">
      <h2>{{ t('profile.profileInfo') }}</h2>
      <form @submit.prevent="saveProfile" class="form">
        <input v-model="nickname" :placeholder="t('profile.nickname')" />
        <input v-model="avatarUrl" :placeholder="t('profile.avatar')" />
        <textarea v-model="bio" rows="3" :placeholder="t('profile.bio')" />
        <button type="submit" :disabled="saving">{{ t('profile.saveProfile') }}</button>
      </form>
      <p v-if="message" class="message">{{ message }}</p>
    </section>

    <section class="panel" v-if="me && (me.role === 'AUTHOR' || me.role === 'ADMIN')">
      <h2>{{ t('profile.myPublished') }}</h2>
      <ul v-if="published.length">
        <li v-for="book in published" :key="book.id">
          <div>{{ book.title }} · {{ book.reviewStatus }}</div>
          <RouterLink :to="`/author/edit/${book.id}`">{{ t('common.edit') }}</RouterLink>
        </li>
      </ul>
      <p v-else>{{ t('profile.noPublished') }}</p>
    </section>

    <section class="panel">
      <h2>{{ t('profile.myFavorites') }}</h2>
      <ul v-if="favorites.length">
        <li v-for="book in favorites" :key="book.id">
          <RouterLink :to="`/reader/${book.id}`">{{ book.title }}</RouterLink>
        </li>
      </ul>
      <p v-else>{{ t('profile.noFavorites') }}</p>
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
import { useI18n } from '../i18n'

export default defineComponent({
  name: 'ProfileView',
  components: { RouterLink },
  setup() {
    const { t } = useI18n()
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
        message.value = t('profile.saved')
        await load()
      } catch (error) {
        message.value = error instanceof Error ? error.message : t('profile.saveFailed')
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
      t,
      saveProfile
    }
  }
})
</script>

<style scoped>
.profile {
  max-width: 980px;
  margin: 0 auto;
  padding: 20px;
  display: grid;
  gap: 16px;
}

header {
  border-radius: 18px;
  border: 1px solid var(--border-primary);
  background: linear-gradient(135deg, var(--bg-secondary), var(--bg-tertiary));
  padding: 14px 16px;
}

header h1 {
  margin: 0;
}

header p {
  margin: 8px 0 0;
  color: var(--text-secondary);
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

.form {
  display: grid;
  gap: 10px;
}

input,
textarea {
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--border-primary);
  background: var(--bg-secondary);
  color: var(--text-primary);
}

button {
  width: fit-content;
  padding: 9px 14px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(135deg, var(--orchid), var(--orchid-dark));
  color: #fff;
  cursor: pointer;
}

ul {
  margin: 0;
  padding-left: 0;
  display: grid;
  gap: 8px;
}

li {
  list-style: none;
  border: 1px solid var(--border-primary);
  border-radius: 12px;
  padding: 10px;
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: center;
  background: var(--bg-secondary);
}

.message {
  margin: 10px 0 0;
  color: #86efac;
}
</style>
