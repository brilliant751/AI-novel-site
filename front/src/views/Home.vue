<template>
  <div class="page-root">
    <NavBar :active="active" @navigate="onNavigate" />
    <main class="main-container">
      <transition name="fade" mode="out-in">
        <component :is="activeComponent" :key="active" />
      </transition>
    </main>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed, ref } from 'vue'
import NavBar from '../components/NavBar.vue'
import Bookshelf from '../components/Bookshelf.vue'
import Rankings from '../components/Rankings.vue'
import SearchPage from '../components/SearchPage.vue'
import Categories from '../components/Categories.vue'
import Favorites from '../components/Favorites.vue'

export default defineComponent({
  name: 'HomeView',
  components: { NavBar, Bookshelf, Rankings, SearchPage, Categories, Favorites },
  setup() {
    const active = ref<'bookshelf'|'rankings'|'search'|'categories'|'favorites'>('bookshelf')

    const activeComponent = computed(() => {
      switch (active.value) {
        case 'bookshelf': return Bookshelf
        case 'rankings': return Rankings
        case 'search': return SearchPage
        case 'categories': return Categories
        case 'favorites': return Favorites
      }
    })

    const onNavigate = (name: typeof active.value) => {
      active.value = name
    }

    return { active, activeComponent, onNavigate }
  }
})
</script>

<style scoped>
.page-root {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #fafafa;
}

.main-container {
  max-width: 1100px;
  margin: 20px auto;
  width: 100%;
  padding: 16px;
  box-sizing: border-box;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 6px 20px rgba(0,0,0,0.04);
}

/* 简单淡入过渡 */
.fade-enter-active, .fade-leave-active {
  transition: opacity .25s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
