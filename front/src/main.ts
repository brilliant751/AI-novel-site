import { createApp } from 'vue'
import App from './App.vue'
import router from './router/index.ts'
import './assets/css/theme.css'
import './assets/css/shared.css'
import './style.css'

createApp(App).use(router).mount('#app')
