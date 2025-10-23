// 多提供商AI客户端封装
// 支持OpenAI兼容的API格式

export interface AIConfig {
  apiKey: string
  model: string
  temperature: number
  maxTokens: number
  baseURL: string
  provider: string
}

export class AIClient {
  private config: AIConfig = {
    apiKey: '',
    model: 'gpt-3.5-turbo',
    temperature: 0.7,
    maxTokens: 1000,
    baseURL: 'https://api.openai.com/v1',
    provider: 'openai'
  }

  constructor() {
    this.loadConfig()
  }

  private loadConfig() {
    const saved = localStorage.getItem('ai-client-config')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        this.config = { ...this.config, ...parsed }
      } catch (e) {
        console.warn('Failed to parse AI config:', e)
      }
    }
  }

  private saveConfig() {
    localStorage.setItem('ai-client-config', JSON.stringify(this.config))
  }

  public updateConfig(config: Partial<AIConfig>) {
    this.config = { ...this.config, ...config }
    this.saveConfig()
  }

  public setApiKey(apiKey: string) {
    this.config.apiKey = apiKey
    this.saveConfig()
  }

  public async chat(messages: any[], options?: any): Promise<any> {
    if (!this.config.apiKey) {
      throw new Error('API Key not set. Please configure API key first.')
    }

    try {
      return await this.makeAPICall(messages, options)
    } catch (error) {
      console.error('AI Client Error:', error)
      throw error
    }
  }

  private async makeAPICall(messages: any[], options?: any): Promise<any> {
    const requestBody = {
      model: this.config.model,
      messages: this.formatMessages(messages),
      temperature: this.config.temperature,
      max_tokens: this.config.maxTokens,
      stream: false,
      ...options
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    }

    // 根据提供商设置不同的认证方式
    switch (this.config.provider) {
      case 'openai':
      case 'kimi':
      case 'zhipu':
        headers['Authorization'] = `Bearer ${this.config.apiKey}`
        break
      case 'baidu':
        // 百度千帆使用不同的认证方式
        headers['Authorization'] = `Bearer ${this.config.apiKey}`
        break
      case 'aliyun':
        headers['Authorization'] = `Bearer ${this.config.apiKey}`
        headers['X-DashScope-SSE'] = 'disable'
        break
      case 'tencent':
      case 'huawei':
      default:
        headers['Authorization'] = `Bearer ${this.config.apiKey}`
        break
    }

    const response = await fetch(`${this.config.baseURL}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody)
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
      throw new Error(`API Error: ${response.status} - ${errorData.error?.message || response.statusText}`)
    }

    const data = await response.json()

    return {
      content: data.choices?.[0]?.message?.content || '',
      usage: data.usage || { total_tokens: 0 },
      model: data.model || this.config.model,
      finish_reason: data.choices?.[0]?.finish_reason || 'stop'
    }
  }

  private formatMessages(messages: any[]): any[] {
    // 不同提供商可能需要不同的消息格式
    // 大部分兼容OpenAI格式
    return messages.map(msg => ({
      role: msg.role,
      content: msg.content
    }))
  }

  public isReady(): boolean {
    return this.config.apiKey !== '' && this.config.baseURL !== ''
  }

  public getConfig() {
    return {
      ...this.config,
      apiKey: this.config.apiKey ? '***' + this.config.apiKey.slice(-4) : ''
    }
  }

  public getProviderConfig(provider: string): Partial<AIConfig> {
    // 返回不同提供商的默认配置
    const configs: Record<string, Partial<AIConfig>> = {
      openai: {
        baseURL: 'https://api.openai.com/v1',
        model: 'gpt-3.5-turbo'
      },
      anthropic: {
        baseURL: 'https://api.anthropic.com/v1',
        model: 'claude-3-sonnet-20240229'
      },
      baidu: {
        baseURL: 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop/chat',
        model: 'ernie-bot-turbo'
      },
      aliyun: {
        baseURL: 'https://dashscope.aliyuncs.com/api/v1',
        model: 'qwen-turbo'
      },
      tencent: {
        baseURL: 'https://hunyuan.tencentcloudapi.com',
        model: 'hunyuan-turbo'
      },
      huawei: {
        baseURL: 'https://inference-modelarts.cn-north-4.myhuaweicloud.com',
        model: 'pangu-7b'
      },
      zhipu: {
        baseURL: 'https://open.bigmodel.cn/api/paas/v4',
        model: 'glm-4'
      },
      kimi: {
        baseURL: 'https://api.moonshot.cn/v1',
        model: 'moonshot-v1-8k'
      }
    }

    return configs[provider] || {}
  }
}

// 全局AI客户端实例
export const aiClient = new AIClient()

