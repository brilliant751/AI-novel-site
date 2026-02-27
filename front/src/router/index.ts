// src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import Personal from '../views/Personal.vue'
import Reader from '../views/Reader.vue' // 新增阅读器路由
import TOC from '../views/TOC.vue' // 新增目录路由
import Books from '../views/Books.vue'
import Login from '../views/Login.vue'

const routes = [
  { path: '/', name: 'Home', component: Home },
  { path: '/login', name: 'Login', component: Login },
  { path: '/personal', name: 'Personal', component: Personal },
  { path: '/reader/:id', name: 'Reader', component: Reader, props: true },
  { path: '/reader/:id/toc', name: 'TOC', component: TOC },
  { path: '/books', name: 'Books', component: Books }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

export default router
