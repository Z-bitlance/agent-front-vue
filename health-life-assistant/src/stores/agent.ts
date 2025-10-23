import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface AIRecommendation {
  id: string
  type: 'personalized_recommendation' | 'analysis_insight'
  category: 'diet' | 'exercise' | 'health' | 'lifestyle'
  title: string
  content: string
  reasoning: string
  priority: 'low' | 'medium' | 'high'
  confidence: number
  userData: any
  createdAt: string
  accepted?: boolean
  feedback?: string
}

export interface AgentInteraction {
  id: string
  agentType: 'recommendation' | 'analysis'
  userQuery: string
  agentResponse: string
  contextData: any
  tokensUsed?: number
  processingTime?: number
  createdAt: string
}

export const useAgentStore = defineStore('agent', () => {
  // AI推荐记录
  const recommendations = ref<AIRecommendation[]>([])
  const interactions = ref<AgentInteraction[]>([])

  // Agent状态
  const isProcessing = ref(false)
  const lastRecommendationTime = ref<string | null>(null)

  // 配置
  const agentConfig = ref({
    openaiApiKey: '', // 预留，实际使用时需要用户输入
    model: 'gpt-3.5-turbo',
    temperature: 0.7,
    maxTokens: 1000,
    apiKey:''
  })

  // 计算属性
  const latestRecommendations = computed(() =>
    recommendations.value
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10)
  )

  const recommendationsByCategory = computed(() => {
    const categories: Record<string, AIRecommendation[]> = {}
    recommendations.value.forEach(rec => {
      if (!categories[rec.category]) {
        categories[rec.category] = []
      }
      categories[rec.category].push(rec)
    })
    return categories
  })

  // 方法
  const addRecommendation = (recommendation: Omit<AIRecommendation, 'id' | 'createdAt'>) => {
    const newRec: AIRecommendation = {
      ...recommendation,
      id: `rec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString()
    }
    recommendations.value.push(newRec)
    lastRecommendationTime.value = newRec.createdAt

    // 持久化存储
    saveToStorage()
  }

  const updateRecommendation = (id: string, updates: Partial<AIRecommendation>) => {
    const index = recommendations.value.findIndex(r => r.id === id)
    if (index !== -1) {
      recommendations.value[index] = { ...recommendations.value[index], ...updates }
      saveToStorage()
    }
  }

  const addInteraction = (interaction: Omit<AgentInteraction, 'id' | 'createdAt'>) => {
    const newInteraction: AgentInteraction = {
      ...interaction,
      id: `int_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString()
    }
    interactions.value.push(newInteraction)
    saveToStorage()
  }

  const setProcessing = (processing: boolean) => {
    isProcessing.value = processing
  }

  const updateConfig = (config: Partial<typeof agentConfig.value>) => {
    agentConfig.value = { ...agentConfig.value, ...config }
    // 注意：API Key等敏感信息应该加密存储，这里仅为演示
    localStorage.setItem('agent-config', JSON.stringify(agentConfig.value))
  }

  const loadFromStorage = () => {
    const savedRecommendations = localStorage.getItem('ai-recommendations')
    const savedInteractions = localStorage.getItem('agent-interactions')
    const savedConfig = localStorage.getItem('agent-config')

    if (savedRecommendations) {
      recommendations.value = JSON.parse(savedRecommendations)
    }
    if (savedInteractions) {
      interactions.value = JSON.parse(savedInteractions)
    }
    if (savedConfig) {
      agentConfig.value = { ...agentConfig.value, ...JSON.parse(savedConfig) }
    }
  }

  const saveToStorage = () => {
    localStorage.setItem('ai-recommendations', JSON.stringify(recommendations.value))
    localStorage.setItem('agent-interactions', JSON.stringify(interactions.value))
  }

  const clearData = () => {
    recommendations.value = []
    interactions.value = []
    localStorage.removeItem('ai-recommendations')
    localStorage.removeItem('agent-interactions')
  }

  // 初始化时加载数据
  loadFromStorage()

  return {
    // 状态
    recommendations,
    interactions,
    isProcessing,
    lastRecommendationTime,
    agentConfig,

    // 计算属性
    latestRecommendations,
    recommendationsByCategory,

    // 方法
    addRecommendation,
    updateRecommendation,
    addInteraction,
    setProcessing,
    updateConfig,
    loadFromStorage,
    saveToStorage,
    clearData
  }
})
