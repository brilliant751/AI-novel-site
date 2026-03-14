<script setup lang="ts">
import { RouterView } from 'vue-router';
import { useI18n, type Locale } from './i18n';

const { locale, setLocale, t } = useI18n();

const onLocaleChange = (event: Event) => {
  const target = event.target as HTMLSelectElement;
  const value = target.value === 'zh' ? 'zh' : 'en';
  setLocale(value as Locale);
};
</script>

<template>
  <div class="app-shell">
    <div class="lang-switch">
      <label for="lang-select">{{ t('app.language') }}</label>
      <select id="lang-select" :value="locale" @change="onLocaleChange">
        <option value="en">{{ t('app.english') }}</option>
        <option value="zh">{{ t('app.chinese') }}</option>
      </select>
    </div>
    <RouterView />
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
}

.lang-switch {
  position: fixed;
  bottom: 12px;
  right: 12px;
  z-index: 50;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid var(--border-primary);
  border-radius: 12px;
  background: rgba(11, 18, 32, 0.88);
  box-shadow: var(--shadow-md);
  backdrop-filter: blur(8px);
  font-size: 12px;
  color: var(--text-secondary);
}

.lang-switch select {
  border: 1px solid var(--border-primary);
  border-radius: 8px;
  padding: 4px 6px;
  background: var(--bg-secondary);
  color: var(--text-primary);
}
</style>
