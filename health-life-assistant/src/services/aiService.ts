// AI服务 - 实现真实的API调用
export interface AIModelConfig {
  id: string
  name: string
  provider: 'openai' | 'anthropic' | 'custom'
  baseUrl: string
  apiKey: string
  model: string
  temperature: number
  maxTokens: number
  enabled: boolean
  description?: string
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface AIResponse {
  content: string
  tokensUsed: number
  model: string
  finishReason: string
}

export class AIService {
  private models: Map<string, AIModelConfig> = new Map()

  // 添加模型配置
  addModel(config: AIModelConfig) {
    this.models.set(config.id, config)
  }

  // 移除模型配置
  removeModel(id: string) {
    this.models.delete(id)
  }

  // 获取模型配置
  getModel(id: string): AIModelConfig | undefined {
    return this.models.get(id)
  }

  // 获取所有启用的模型
  getEnabledModels(): AIModelConfig[] {
    return Array.from(this.models.values()).filter(m => m.enabled)
  }

  // 发送聊天消息
  async chat(modelId: string, messages: ChatMessage[], options?: {
    temperature?: number
    maxTokens?: number
  }): Promise<AIResponse> {
    const model = this.getModel(modelId)
    if (!model) {
      throw new Error(`Model ${modelId} not found`)
    }

    if (!model.enabled) {
      throw new Error(`Model ${modelId} is disabled`)
    }

    try {
      const response = await this.makeAPICall(model, messages, options)
      return response
    } catch (error) {
      console.error('AI API call failed:', error)
      throw error
    }
  }

  // 实际的API调用
  private async makeAPICall(
    model: AIModelConfig, 
    messages: ChatMessage[], 
    options?: { temperature?: number; maxTokens?: number }
  ): Promise<AIResponse> {
    const requestBody = {
      model: model.model,
      messages: messages,
      temperature: options?.temperature ?? model.temperature,
      max_tokens: options?.maxTokens ?? model.maxTokens,
      stream: false
    }

    const response = await fetch(`${model.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${model.apiKey}`
      },
      body: JSON.stringify(requestBody)
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
      throw new Error(`API Error: ${response.status} - ${errorData.error?.message || response.statusText}`)
    }

    const data = await response.json()
    
    return {
      content: data.choices[0]?.message?.content || '',
      tokensUsed: data.usage?.total_tokens || 0,
      model: model.model,
      finishReason: data.choices[0]?.finish_reason || 'stop'
    }
  }

  // 获取用户健康数据（从 IndexedDB/localforage）
  async getUserHealthData(): Promise<any> {
    try {
      const [dietData, exerciseData, healthData] = await Promise.all([
        await import('./dietService').then(m => m.dietService.getAllFoodRecords()),
        await import('./exerciseService').then(m => m.exerciseService.getAllExerciseRecords()),
        await import('./healthService').then(m => m.healthService.getAllHealthRecords())
      ])

      return {
        diet: dietData,
        exercise: exerciseData,
        health: healthData,
        summary: {
          totalDietRecords: dietData.length,
          totalExerciseRecords: exerciseData.length,
          totalHealthRecords: healthData.length,
          lastUpdated: new Date().toISOString()
        }
      }
    } catch (error) {
      console.error('Failed to get user health data:', error)
      return {
        diet: [],
        exercise: [],
        health: [],
        summary: {
          totalDietRecords: 0,
          totalExerciseRecords: 0,
          totalHealthRecords: 0,
          lastUpdated: new Date().toISOString()
        }
      }
    }
  }

  // 创建带用户数据的消息
  async createMessageWithUserData(userPrompt: string, includeUserData: boolean = false): Promise<ChatMessage[]> {
    const messages: ChatMessage[] = []

    // 系统提示词
    messages.push({
      role: 'system',
      content: '你是一个专业的健康分析AI助手。你可以基于用户的健康数据（包括饮食记录、运动记录和健康指标）提供个性化的健康建议和分析。请用简洁、专业、易懂的语言回复用户。'
    })

    // 如果需要，注入用户数据
    if (includeUserData) {
      const userData = await this.getUserHealthData()
      const userDataMessage = this.formatUserDataForPrompt(userData)
      messages.push({
        role: 'system',
        content: userDataMessage
      })
    }

    // 用户消息
    messages.push({
      role: 'user',
      content: userPrompt
    })

    return messages
  }

  // 格式化用户数据为提示词
  private formatUserDataForPrompt(userData: any): string {
    let prompt = '用户健康数据概览：\n\n'

    // 饮食数据摘要
    if (userData.diet.length > 0) {
      prompt += '饮食记录：\n'
      const recentDiet = userData.diet.slice(-7) // 最近7条记录
      recentDiet.forEach((item: any) => {
        prompt += `- ${item.name}: ${item.weight}g, ${item.calories}卡路里, 蛋白质${item.protein}g, 脂肪${item.fat}g, 碳水${item.carbs}g (${item.mealType}, ${item.date})\n`
      })
      prompt += '\n'
    }

    // 运动数据摘要
    if (userData.exercise.length > 0) {
      prompt += '运动记录：\n'
      const recentExercise = userData.exercise.slice(-7) // 最近7条记录
      recentExercise.forEach((item: any) => {
        prompt += `- ${item.name}: ${item.duration}分钟, 消耗${item.calories}卡路里, 强度${item.intensity} (${item.date})\n`
      })
      prompt += '\n'
    }

    // 健康指标摘要
    if (userData.health.length > 0) {
      prompt += '健康指标：\n'
      const recentHealth = userData.health.slice(-5) // 最近5条记录
      recentHealth.forEach((item: any) => {
        prompt += `- 体重${item.weight}kg, BMI${item.bmi}, 体脂率${item.bodyFat}%, 肌肉量${item.muscleMass}kg (${item.date})\n`
      })
      prompt += '\n'
    }

    prompt += `数据统计：总共${userData.summary.totalDietRecords}条饮食记录，${userData.summary.totalExerciseRecords}条运动记录，${userData.summary.totalHealthRecords}条健康记录。\n\n请基于以上数据进行分析和建议。`

    return prompt
  }

  // 健康数据分析
  async analyzeHealthData(modelId: string): Promise<AIResponse> {
    const userData = await this.getUserHealthData()
    
    const analysisPrompt = `请对用户的健康数据进行全面分析，包括：

1. 整体健康状况评估
2. 饮食习惯分析（营养均衡性、热量摄入等）
3. 运动习惯分析（频率、强度、类型等）
4. 健康指标趋势（体重、BMI、体脂率变化）
5. 存在的健康风险或问题
6. 具体改进建议和行动计划

请提供详细、实用的分析报告。`

    const messages = await this.createMessageWithUserData(analysisPrompt, true)
    return this.chat(modelId, messages)
  }

  // 个性化建议生成
  async generatePersonalizedRecommendation(modelId: string, type: 'diet' | 'exercise' | 'health'): Promise<AIResponse> {
    const typeMap = {
      diet: '饮食营养',
      exercise: '运动健身',
      health: '健康管理'
    }

    const prompt = `基于用户的当前${typeMap[type]}数据，请提供3-5条具体的个性化建议。每条建议应该包括：
1. 具体的行动建议
2. 建议的原因和科学依据
3. 实施的具体步骤
4. 预期的效果

请确保建议切实可行，适合用户当前的情况。`

    const messages = await this.createMessageWithUserData(prompt, true)
    return this.chat(modelId, messages)
  }
}

// 创建全局AI服务实例
export const aiService = new AIService()

// 默认模型配置
export const defaultModels: AIModelConfig[] = [
  {
    id: 'gpt-3.5-turbo',
    name: 'GPT-3.5 Turbo',
    provider: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-3.5-turbo',
    temperature: 0.7,
    maxTokens: 2000,
    enabled: false,
    description: '快速响应，适合日常对话和简单分析'
  },
  {
    id: 'gpt-4',
    name: 'GPT-4',
    provider: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4',
    temperature: 0.7,
    maxTokens: 4000,
    enabled: false,
    description: '更强的推理能力，适合复杂的健康分析'
  },
  {
    id: 'gpt-4-turbo',
    name: 'GPT-4 Turbo',
    provider: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4-turbo-preview',
    temperature: 0.7,
    maxTokens: 4000,
    enabled: false,
    description: '最新的GPT-4模型，响应更快，成本更低'
  }
]

// 初始化默认模型
defaultModels.forEach(model => {
  aiService.addModel(model)
})

