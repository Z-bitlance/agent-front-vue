// 推荐Agent - 基于用户数据提供个性化健康建议

import { aiClient } from './aiClient'
import { aiService } from '@/services/aiService'
import { useAgentStore } from '@/stores/agent'

export interface UserData {
  diet: any[]
  exercises: any[]
  healthData: any[]
  preferences?: any
}

export interface RecommendationContext {
  type: 'diet' | 'exercise' | 'health' | 'lifestyle'
  userData: UserData
  timeRange?: string
  specificGoal?: string
}

export class RecommendationAgent {
  private store = useAgentStore()

  async generateRecommendation(context: RecommendationContext): Promise<any> {
    // 同步AI工作台模型配置：从 localStorage 读取启用的模型
    try {
      const savedModels = localStorage.getItem('ai-models')
      if (savedModels) {
        const models = JSON.parse(savedModels) as Array<any>
        const selected = models.find((m) => m.enabled && m.apiKey)
        if (selected) {
          aiClient.updateConfig({
            apiKey: selected.apiKey,
            model: selected.model,
            temperature: selected.temperature,
            maxTokens: selected.maxTokens,
            baseURL: selected.baseUrl,
            provider: selected.provider
          })
        }
      }
    } catch {}

    if (!aiClient.isReady()) {
      throw new Error('AI服务未配置，请先在AI工作台中设置模型与API Key')
    }

    const startTime = Date.now()
    this.store.setProcessing(true)

    try {
      // 注入真实用户数据（若未提供则自动获取）
      let enrichedContext = context
      if (!context.userData ||
          (!context.userData.diet?.length && !context.userData.exercises?.length && !context.userData.healthData?.length)) {
        const userData = await aiService.getUserHealthData()
        enrichedContext = { ...context, userData: { diet: userData.diet, exercises: userData.exercise, healthData: userData.health } as any }
      }

      // 构建提示词
      const prompt = this.buildRecommendationPrompt(enrichedContext)

      // 调用AI
      const response = await aiClient.chat([
        {
          role: 'system',
          content: this.getSystemPrompt(enrichedContext.type)
        },
        {
          role: 'system',
          content: await this.getUserDataSystemContext()
        },
        {
          role: 'user',
          content: prompt
        }
      ])

      const processingTime = Date.now() - startTime

      // 记录交互
      this.store.addInteraction({
        agentType: 'recommendation',
        userQuery: `Generate ${context.type} recommendation`,
        agentResponse: response.content,
        contextData: context,
        tokensUsed: response.usage?.total_tokens,
        processingTime
      })

      // 解析并存储推荐
      const recommendation = this.parseRecommendation(response.content, enrichedContext)

      this.store.addRecommendation(recommendation)

      return recommendation

    } catch (error) {
      console.error('Recommendation generation failed:', error)
      throw error
    } finally {
      this.store.setProcessing(false)
    }
  }

  private async getUserDataSystemContext(): Promise<string> {
    try {
      const data = await aiService.getUserHealthData()
      const slim = {
        diet: data.diet.slice(-20),
        exercise: data.exercise.slice(-20),
        health: data.health.slice(-10)
      }
      return `用户数据（最近记录，供参考）：\n${JSON.stringify(slim).slice(0, 6000)}`
    } catch {
      return '用户数据不可用。'
    }
  }

  private buildRecommendationPrompt(context: RecommendationContext): string {
    const { type, userData, timeRange, specificGoal } = context

    let prompt = `基于以下用户数据，为用户生成${this.getTypeLabel(type)}方面的个性化建议：\n\n`

    // 添加饮食数据
    if (userData.diet && userData.diet.length > 0) {
      prompt += `饮食记录（最近${timeRange || '7天'}）：\n`
      userData.diet.slice(-10).forEach((item: any) => {
        prompt += `- ${item.name}: ${item.calories}卡, ${item.protein}g蛋白质, ${item.fat}g脂肪, ${item.carbs}g碳水\n`
      })
      prompt += '\n'
    }

    // 添加运动数据
    if (userData.exercises && userData.exercises.length > 0) {
      prompt += `运动记录（最近${timeRange || '7天'}）：\n`
      userData.exercises.slice(-10).forEach((item: any) => {
        prompt += `- ${item.name}: ${item.duration}分钟, 消耗${item.calories}卡\n`
      })
      prompt += '\n'
    }

    // 添加健康数据
    if (userData.healthData && userData.healthData.length > 0) {
      prompt += `健康数据：\n`
      const latest = userData.healthData[userData.healthData.length - 1]
      prompt += `- 体重: ${latest.weight}kg, BMI: ${latest.bmi}, 体脂率: ${latest.bodyFat}%\n`
      prompt += '\n'
    }

    if (specificGoal) {
      prompt += `用户目标：${specificGoal}\n\n`
    }

    prompt += `请提供具体、可执行的建议，包括原因解释和实施步骤。`

    return prompt
  }

  private getSystemPrompt(type: string): string {
    const basePrompt = `你是一个专业的健康顾问，擅长根据用户的饮食、运动和健康数据提供个性化的建议。
请确保建议：
1. 科学合理，基于可靠的健康知识
2. 具体可执行，有明确的实施步骤
3. 考虑用户的当前状况和历史数据
4. 鼓励积极的健康习惯
5. 建议要温和渐进，避免过度要求`

    switch (type) {
      case 'diet':
        return basePrompt + '\n重点关注营养均衡、饮食习惯优化和健康饮食建议。'
      case 'exercise':
        return basePrompt + '\n重点关注运动计划制定、运动强度调整和运动习惯培养。'
      case 'health':
        return basePrompt + '\n重点关注整体健康状况改善、生活方式优化和健康指标管理。'
      case 'lifestyle':
        return basePrompt + '\n重点关注日常习惯、作息规律和身心健康平衡。'
      default:
        return basePrompt
    }
  }

  private parseRecommendation(content: string, context: RecommendationContext) {
    // 简单的解析逻辑，实际可以更复杂
    return {
      type: 'personalized_recommendation' as const,
      category: context.type,
      title: `${this.getTypeLabel(context.type)}建议`,
      content: content,
      reasoning: '基于用户数据分析生成的个性化建议',
      priority: 'medium' as const,
      confidence: 0.8, // 可以基于AI响应质量计算
      userData: context.userData
    }
  }

  private getTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      diet: '饮食',
      exercise: '运动',
      health: '健康',
      lifestyle: '生活方式'
    }
    return labels[type] || type
  }
}

// 全局推荐Agent实例
export const recommendationAgent = new RecommendationAgent()
