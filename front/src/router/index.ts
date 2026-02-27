import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import Login from '../views/Login.vue'
import Register from '../views/Register.vue'
import Books from '../views/Books.vue'
import Reader from '../views/Reader.vue'
import TOC from '../views/TOC.vue'
import Profile from '../views/Profile.vue'
import AuthorEditor from '../views/AuthorEditor.vue'
import Admin from '../views/Admin.vue'
import Ranking from '../views/Ranking.vue'
import CategoryBooks from '../views/CategoryBooks.vue'
import { getToken, getUser } from '../services/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'Home', component: Home },
    { path: '/books', name: 'Books', component: Books },
    { path: '/login', name: 'Login', component: Login },
    { path: '/register', name: 'Register', component: Register },
    { path: '/profile', name: 'Profile', component: Profile, meta: { requiresAuth: true } },
    { path: '/personal', redirect: '/profile' },
    { path: '/author/new', name: 'AuthorNew', component: AuthorEditor, meta: { requiresAuth: true, roles: ['AUTHOR', 'ADMIN'] } },
    { path: '/author/edit/:id', name: 'AuthorEdit', component: AuthorEditor, meta: { requiresAuth: true, roles: ['AUTHOR', 'ADMIN'] }, props: true },
    { path: '/admin', name: 'Admin', component: Admin, meta: { requiresAuth: true, roles: ['ADMIN'] } },
    { path: '/ranking', name: 'Ranking', component: Ranking },
    { path: '/categories/:id', name: 'CategoryBooks', component: CategoryBooks, props: true },
    { path: '/reader/:id', name: 'Reader', component: Reader, props: true },
    { path: '/reader/:id/toc', name: 'TOC', component: TOC }
  ]
})

router.beforeEach((to) => {
  const needsAuth = Boolean(to.meta.requiresAuth)
  const roles = Array.isArray(to.meta.roles) ? to.meta.roles.map(String) : []
  const token = getToken()
  const user = getUser()

  if (needsAuth && !token) {
    return { name: 'Login', query: { redirect: to.fullPath } }
  }
  if (roles.length > 0 && (!user || !roles.includes(user.role))) {
    return { name: 'Home' }
  }
  return true
})

export default router
