import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      // 以 /api 开头的请求全部转发到后端
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true
        // 如果你的后端不是以 /api 为前缀，可用 rewrite 去掉前缀：
        // rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  }
})
