import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useAppStore = defineStore('app', () => {
  // 应用状态
  const isInitialized = ref(false)
  const theme = ref('light')
  const language = ref('zh-CN')

  // 用户偏好设置
  const userPreferences = ref({
    notifications: true,
    soundEnabled: true,
    autoSync: false,
    units: 'metric' // metric or imperial
  })

  // 计算属性
  const isDarkMode = computed(() => theme.value === 'dark')

  // 方法
  const initializeApp = () => {
    // 从本地存储加载设置
    const savedPreferences = localStorage.getItem('health-app-preferences')
    if (savedPreferences) {
      userPreferences.value = { ...userPreferences.value, ...JSON.parse(savedPreferences) }
    }
    isInitialized.value = true
  }

  const updatePreferences = (preferences: Partial<typeof userPreferences.value>) => {
    userPreferences.value = { ...userPreferences.value, ...preferences }
    localStorage.setItem('health-app-preferences', JSON.stringify(userPreferences.value))
  }

  const toggleTheme = () => {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
  }

  return {
    // 状态
    isInitialized,
    theme,
    language,
    userPreferences,

    // 计算属性
    isDarkMode,

    // 方法
    initializeApp,
    updatePreferences,
    toggleTheme
  }
})




