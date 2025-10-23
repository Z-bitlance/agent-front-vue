<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { aiClient } from '@/agents/aiClient'
import { 
  ChatDotRound as Robot,
  Plus,
  Setting,
  ChatDotRound,
  Edit,
  Delete,
  Promotion as Send,
  Refresh,
  User,
  DataBoard
} from '@element-plus/icons-vue'

// AI模型配置接口
interface AIModelConfig {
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

// 会话消息接口
interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: string
  modelUsed?: string
  tokensUsed?: number
}

// 会话接口
interface Conversation {
  id: string
  title: string
  modelId: string
  messages: ChatMessage[]
  createdAt: string
  updatedAt: string
}

// 状态管理
const activeTab = ref('chat')
const currentConversationId = ref<string>('')
const showModelDialog = ref(false)
const showPromptDialog = ref(false)
const isEditingModel = ref(false)
const editingModelId = ref('')

// AI模型配置 - 从localStorage加载
const aiModels = ref<AIModelConfig[]>([])

// 会话列表 - 从localStorage加载
const conversations = ref<Conversation[]>([])

// 表单数据
const modelForm = reactive<Partial<AIModelConfig>>({
  name: '',
  provider: 'openai',
  baseUrl: 'https://api.openai.com/v1',
  apiKey: '',
  model: '',
  temperature: 0.7,
  maxTokens: 2000,
  enabled: true,
  description: ''
})

const chatInput = ref('')
const isGenerating = ref(false)

// 提示词模板 - 从localStorage加载
const promptTemplates = ref<any[]>([])

// 提示词编辑相关状态
const showPromptEditDialog = ref(false)
const isEditingPrompt = ref(false)
const editingPromptId = ref('')
const promptForm = reactive({
  name: '',
  content: ''
})

// 计算属性
const enabledModels = computed(() => aiModels.value.filter(m => m.enabled))
const currentConversation = computed(() => 
  conversations.value.find(c => c.id === currentConversationId.value)
)
const currentMessages = computed(() => 
  currentConversation.value?.messages || []
)

// 模型配置相关函数
function openAddModelDialog() {
  isEditingModel.value = false
  editingModelId.value = ''
  resetModelForm()
  showModelDialog.value = true
}

function onProviderChange(provider: string) {
  // 当提供商改变时，自动填充默认配置
  const defaultConfig = aiClient.getProviderConfig(provider)
  if (defaultConfig.baseURL) {
    modelForm.baseUrl = defaultConfig.baseURL
  }
  if (defaultConfig.model) {
    modelForm.model = defaultConfig.model
  }
}

// 数据加载和保存
function loadData() {
  // 加载AI模型配置
  const savedModels = localStorage.getItem('ai-models')
  if (savedModels) {
    aiModels.value = JSON.parse(savedModels)
  } else {
    // 初始化默认模型
    aiModels.value = [
      {
        id: '1',
        name: 'GPT-3.5 Turbo',
        provider: 'openai',
        baseUrl: 'https://api.openai.com/v1',
        apiKey: '',
        model: 'gpt-3.5-turbo',
        temperature: 0.7,
        maxTokens: 2000,
        enabled: false,
        description: '快速响应的对话模型'
      }
    ]
    saveData()
  }

  // 加载会话
  const savedConversations = localStorage.getItem('ai-conversations')
  if (savedConversations) {
    conversations.value = JSON.parse(savedConversations)
  } else {
    // 初始化默认会话
    conversations.value = [
      {
        id: '1',
        title: '健康分析助手',
        modelId: '',
        messages: [
          {
            id: '1',
            role: 'system',
            content: '你是一个专业的健康分析助手，可以基于用户的健康数据提供个性化建议。',
            timestamp: new Date().toISOString()
          }
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ]
    saveData()
  }

  // 加载提示词模板
  const savedPrompts = localStorage.getItem('ai-prompt-templates')
  if (savedPrompts) {
    promptTemplates.value = JSON.parse(savedPrompts)
  } else {
    // 初始化默认提示词
    promptTemplates.value = [
      {
        id: '1',
        name: '健康数据分析',
        content: '请基于用户的以下健康数据进行分析：\n\n{userData}\n\n请提供：\n1. 当前健康状况评估\n2. 存在的健康风险\n3. 改进建议'
      },
      {
        id: '2',
        name: '饮食建议',
        content: '根据用户的饮食记录：\n\n{dietData}\n\n请提供：\n1. 营养成分分析\n2. 膳食结构评估\n3. 改进建议'
      },
      {
        id: '3',
        name: '运动计划',
        content: '基于用户的运动历史：\n\n{exerciseData}\n\n请制定：\n1. 个性化运动计划\n2. 强度建议\n3. 注意事项'
      }
    ]
    saveData()
  }
}

function saveData() {
  localStorage.setItem('ai-models', JSON.stringify(aiModels.value))
  localStorage.setItem('ai-conversations', JSON.stringify(conversations.value))
  localStorage.setItem('ai-prompt-templates', JSON.stringify(promptTemplates.value))
}

function editModel(model: AIModelConfig) {
  isEditingModel.value = true
  editingModelId.value = model.id
  Object.assign(modelForm, model)
  showModelDialog.value = true
}

function saveModel() {
  if (!modelForm.name || !modelForm.apiKey || !modelForm.model || !modelForm.baseUrl) {
    ElMessage.warning('请填写完整的模型配置')
    return
  }

  if (isEditingModel.value) {
    // 编辑现有模型
    const index = aiModels.value.findIndex(m => m.id === editingModelId.value)
    if (index > -1) {
      aiModels.value[index] = { ...modelForm, id: editingModelId.value } as AIModelConfig
      ElMessage.success('模型配置更新成功')
    }
  } else {
    // 添加新模型
    const newModel: AIModelConfig = {
      ...modelForm,
      id: Date.now().toString()
    } as AIModelConfig
    aiModels.value.push(newModel)
    ElMessage.success('模型配置添加成功')
  }

  saveData()
  showModelDialog.value = false
  resetModelForm()
}

async function deleteModel(id: string) {
  try {
    await ElMessageBox.confirm('确定要删除这个模型配置吗？', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const index = aiModels.value.findIndex(m => m.id === id)
    if (index > -1) {
      aiModels.value.splice(index, 1)
      saveData()
      ElMessage.success('模型配置删除成功')
    }
  } catch {
    // 用户取消
  }
}

function resetModelForm() {
  Object.assign(modelForm, {
    name: '',
    provider: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: '',
    temperature: 0.7,
    maxTokens: 2000,
    enabled: true,
    description: ''
  })
}

// 会话相关函数
function createNewConversation() {
  const newConv: Conversation = {
    id: Date.now().toString(),
    title: '新对话',
    modelId: enabledModels.value[0]?.id || '',
    messages: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
  conversations.value.unshift(newConv)
  currentConversationId.value = newConv.id
  saveData()
}

function selectConversation(id: string) {
  currentConversationId.value = id
}

async function deleteConversation(id: string) {
  try {
    await ElMessageBox.confirm('确定要删除这个对话吗？', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const index = conversations.value.findIndex(c => c.id === id)
    if (index > -1) {
      conversations.value.splice(index, 1)
      if (currentConversationId.value === id) {
        currentConversationId.value = conversations.value[0]?.id || ''
      }
      saveData()
      ElMessage.success('对话删除成功')
    }
  } catch {
    // 用户取消
  }
}

// 聊天相关函数
async function sendMessage() {
  if (!chatInput.value.trim()) return
  if (!currentConversation.value) {
    ElMessage.warning('请先选择或创建一个对话')
    return
  }

  const userMessage: ChatMessage = {
    id: Date.now().toString(),
    role: 'user',
    content: chatInput.value,
    timestamp: new Date().toISOString()
  }

  currentConversation.value.messages.push(userMessage)
  const userInput = chatInput.value
  chatInput.value = ''
  isGenerating.value = true

  try {
    // 获取当前选择的模型配置
    const selectedModel = aiModels.value.find(m => m.id === currentConversation.value?.modelId)
    if (!selectedModel || !selectedModel.apiKey) {
      throw new Error('请先选择并配置AI模型')
    }

    // 更新AI客户端配置
    aiClient.updateConfig({
      apiKey: selectedModel.apiKey,
      model: selectedModel.model,
      temperature: selectedModel.temperature,
      maxTokens: selectedModel.maxTokens,
      baseURL: selectedModel.baseUrl,
      provider: selectedModel.provider
    })

    if (!aiClient.isReady()) {
      throw new Error('AI服务未配置，请先在模型管理中填写API Key')
    }

    const response = await aiClient.chat([
      { role: 'system', content: '你是一个专业的健康分析AI助手。' },
      { role: 'user', content: userInput }
    ])
    const assistantMessage: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: response.content,
      timestamp: new Date().toISOString(),
      modelUsed: selectedModel.name,
      tokensUsed: response.usage?.total_tokens || 0
    }

    currentConversation.value.messages.push(assistantMessage)
    currentConversation.value.updatedAt = new Date().toISOString()
    saveData()

    ElMessage.success('消息发送成功')
  } catch (error: any) {
    ElMessage.error(error.message || '消息发送失败')
  } finally {
    isGenerating.value = false
  }
}

function usePromptTemplate(template: any) {
  chatInput.value = template.content
  showPromptDialog.value = false
}

// 提示词模板管理函数
function openAddPromptDialog() {
  isEditingPrompt.value = false
  editingPromptId.value = ''
  resetPromptForm()
  showPromptEditDialog.value = true
}

function editPrompt(template: any) {
  isEditingPrompt.value = true
  editingPromptId.value = template.id
  Object.assign(promptForm, template)
  showPromptEditDialog.value = true
}

function savePrompt() {
  if (!promptForm.name || !promptForm.content) {
    ElMessage.warning('请填写完整的提示词信息')
    return
  }

  if (isEditingPrompt.value) {
    // 编辑现有提示词
    const index = promptTemplates.value.findIndex(p => p.id === editingPromptId.value)
    if (index > -1) {
      promptTemplates.value[index] = { ...promptForm, id: editingPromptId.value }
      ElMessage.success('提示词模板更新成功')
    }
  } else {
    // 添加新提示词
    const newPrompt = {
      ...promptForm,
      id: Date.now().toString()
    }
    promptTemplates.value.push(newPrompt)
    ElMessage.success('提示词模板添加成功')
  }

  saveData()
  showPromptEditDialog.value = false
  resetPromptForm()
}

async function deletePrompt(id: string) {
  try {
    await ElMessageBox.confirm('确定要删除这个提示词模板吗？', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const index = promptTemplates.value.findIndex(p => p.id === id)
    if (index > -1) {
      promptTemplates.value.splice(index, 1)
      saveData()
      ElMessage.success('提示词模板删除成功')
    }
  } catch {
    // 用户取消
  }
}

function resetPromptForm() {
  Object.assign(promptForm, {
    name: '',
    content: ''
  })
}

// 用户数据获取（真实数据）
import { aiService } from '@/services/aiService'
async function getUserHealthData() {
  return aiService.getUserHealthData()
}

async function runHealthAnalysis() {
  try {
    // 获取当前选择的模型配置
    const selectedModel = aiModels.value.find(m => m.id === currentConversation.value?.modelId)
    if (!selectedModel || !selectedModel.apiKey) {
      throw new Error('请先选择并配置AI模型')
    }

    // 更新AI客户端配置
    aiClient.updateConfig({
      apiKey: selectedModel.apiKey,
      model: selectedModel.model,
      temperature: selectedModel.temperature,
      maxTokens: selectedModel.maxTokens,
      baseURL: selectedModel.baseUrl,
      provider: selectedModel.provider
    })

    if (!aiClient.isReady()) {
      throw new Error('AI服务未配置，请先在模型管理中填写API Key')
    }

    const userData = await getUserHealthData()
    const messages = [
      { role: 'system', content: '你是一个专业的健康分析AI助手。' },
      { role: 'system', content: `用户数据: ${JSON.stringify(userData).slice(0, 4000)}` },
      { role: 'user', content: '请基于上述数据进行全面健康分析，并给出具体建议。' }
    ]
    const response = await aiClient.chat(messages)
    if (currentConversation.value) {
    const assistantMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'assistant',
      content: response.content,
      timestamp: new Date().toISOString(),
      modelUsed: selectedModel.name,
      tokensUsed: response.usage?.total_tokens || 0
    }
    currentConversation.value.messages.push(assistantMessage)
    currentConversation.value.updatedAt = new Date().toISOString()
    saveData()
    }
  } catch (e: any) {
    ElMessage.error(e.message || '健康分析失败')
  }
}

// 综合健康建议：注入数据 + 统一提示词
async function runComprehensiveAdvice() {
  try {
    const selectedModel = aiModels.value.find(m => m.id === currentConversation.value?.modelId)
    if (!selectedModel || !selectedModel.apiKey) {
      throw new Error('请先选择并配置AI模型')
    }

    aiClient.updateConfig({
      apiKey: selectedModel.apiKey,
      model: selectedModel.model,
      temperature: selectedModel.temperature,
      maxTokens: selectedModel.maxTokens,
      baseURL: selectedModel.baseUrl,
      provider: selectedModel.provider
    })

    if (!aiClient.isReady()) {
      throw new Error('AI服务未配置，请先在模型管理中填写API Key')
    }

    const userData = await getUserHealthData()
    const prompt = `请基于以下用户数据给出系统性的综合健康建议，覆盖饮食营养、运动健身、作息与医疗养生（如中医调理/体检建议）等方面：\n\n${JSON.stringify(userData).slice(0, 4000)}\n\n输出结构：\n1) 饮食建议（3-5条）\n2) 运动建议（3-5条）\n3) 生活方式与作息建议（3-5条）\n4) 健康风险与体检/就医建议（必要时）\n5) 一周可执行行动清单（按日）`

    const response = await aiClient.chat([
      { role: 'system', content: '你是一个专业的健康分析AI助手。' },
      { role: 'user', content: prompt }
    ])

    if (currentConversation.value) {
      const assistantMessage: ChatMessage = {
        id: Date.now().toString(),
        role: 'assistant',
        content: response.content,
        timestamp: new Date().toISOString(),
        modelUsed: selectedModel.name,
        tokensUsed: response.usage?.total_tokens || 0
      }
      currentConversation.value.messages.push(assistantMessage)
      currentConversation.value.updatedAt = new Date().toISOString()
      saveData()
    }
  } catch (e: any) {
    ElMessage.error(e.message || '综合建议生成失败')
  }
}

async function injectUserData() {
  try {
    const userData = await getUserHealthData()
    const contextMessage = `用户数据上下文：\n\n饮食记录：${JSON.stringify(userData.diet.slice(-20), null, 2)}\n\n运动记录：${JSON.stringify(userData.exercise.slice(-20), null, 2)}\n\n健康数据：${JSON.stringify(userData.health.slice(-20), null, 2)}`
    
    if (currentConversation.value) {
      const contextMsg: ChatMessage = {
        id: Date.now().toString(),
        role: 'system',
        content: contextMessage,
        timestamp: new Date().toISOString()
      }
      currentConversation.value.messages.push(contextMsg)
      ElMessage.success('用户数据已注入对话上下文')
    }
  } catch (error) {
    ElMessage.error('获取用户数据失败')
  }
}

// 初始化
onMounted(() => {
  loadData()
  if (conversations.value.length > 0) {
    currentConversationId.value = conversations.value[0].id
  }
})
</script>

<template>
  <div class="ai-workspace">
    <!-- 页面头部 -->
    <el-row :gutter="20" class="mb-20">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div class="card-header">
              <div>
                <h3 class="page-title">
                  <Robot class="title-icon" />
                  AI工作台
                </h3>
                <p class="page-subtitle">智能健康分析与对话助手</p>
              </div>
            </div>
          </template>
        </el-card>
      </el-col>
    </el-row>

    <!-- 主要内容 -->
    <el-row :gutter="20">
      <el-col :span="24">
        <el-card>
          <el-tabs v-model="activeTab" class="ai-tabs">
            <!-- 对话界面 -->
            <el-tab-pane label="智能对话" name="chat">
              <el-row :gutter="20" style="height: 600px;">
                <!-- 会话列表 -->
                <el-col :xs="24" :sm="6" class="conversation-sidebar">
                  <div class="sidebar-header">
                    <h4>对话列表</h4>
                    <el-button type="primary" :icon="Plus" size="small" @click="createNewConversation">
                      新对话
                    </el-button>
                  </div>
                  
                  <div class="conversation-list">
                    <div 
                      v-for="conv in conversations"
                      :key="conv.id"
                      class="conversation-item"
                      :class="{ active: currentConversationId === conv.id }"
                      @click="selectConversation(conv.id)"
                    >
                      <div class="conv-title">{{ conv.title }}</div>
                      <div class="conv-meta">{{ conv.messages.length }} 条消息</div>
                      <el-button 
                        type="danger" 
                        :icon="Delete" 
                        size="small" 
                        circle 
                        class="delete-btn"
                        @click.stop="deleteConversation(conv.id)"
                      />
                    </div>
                  </div>
                </el-col>

                <!-- 聊天区域 -->
                <el-col :xs="24" :sm="18" class="chat-area">
                  <div class="chat-header">
                    <h4>{{ currentConversation?.title || '选择对话' }}</h4>
                    <div class="chat-actions">
                      <el-button :icon="DataBoard" size="small" @click="injectUserData">
                        注入用户数据
                      </el-button>
                      <el-button :icon="Refresh" size="small" @click="runHealthAnalysis">
                        健康分析
                      </el-button>
                    <el-button :icon="Send" size="small" type="primary" @click="runComprehensiveAdvice">
                      综合建议
                    </el-button>
                      <el-button :icon="ChatDotRound" size="small" @click="showPromptDialog = true">
                        提示词模板
                      </el-button>
                    </div>
                  </div>

                  <div class="messages-container">
                    <div 
                      v-for="message in currentMessages"
                      :key="message.id"
                      class="message"
                      :class="message.role"
                    >
                      <div class="message-avatar">
                        <User v-if="message.role === 'user'" />
                        <Robot v-else />
                      </div>
                      <div class="message-content">
                        <div class="message-text">{{ message.content }}</div>
                        <div class="message-meta">
                          {{ new Date(message.timestamp).toLocaleString() }}
                          <span v-if="message.tokensUsed" class="tokens">
                            · {{ message.tokensUsed }} tokens
                          </span>
                        </div>
                      </div>
                    </div>

                    <div v-if="isGenerating" class="message assistant generating">
                      <div class="message-avatar">
                        <Robot />
                      </div>
                      <div class="message-content">
                        <div class="typing-indicator">
                          <span></span>
                          <span></span>
                          <span></span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div class="chat-input">
                    <el-input
                      v-model="chatInput"
                      type="textarea"
                      :rows="3"
                      placeholder="输入您的问题..."
                      @keyup.ctrl.enter="sendMessage"
                    />
                    <el-button 
                      type="primary" 
                      :icon="Send"
                      :loading="isGenerating"
                      @click="sendMessage"
                    >
                      发送
                    </el-button>
                  </div>
                </el-col>
              </el-row>
            </el-tab-pane>

            <!-- 模型管理 -->
            <el-tab-pane label="模型管理" name="models">
              <div class="models-header">
                <h4>AI模型配置</h4>
                <el-button type="primary" :icon="Plus" @click="openAddModelDialog">
                  添加模型
                </el-button>
              </div>

              <div class="models-grid">
                <div 
                  v-for="model in aiModels"
                  :key="model.id"
                  class="model-card"
                  :class="{ disabled: !model.enabled }"
                >
                  <div class="model-header">
                    <h5>{{ model.name }}</h5>
                    <div class="model-actions">
                      <el-switch v-model="model.enabled" />
                      <el-button type="primary" :icon="Edit" size="small" @click="editModel(model)" />
                      <el-button type="danger" :icon="Delete" size="small" @click="deleteModel(model.id)" />
                    </div>
                  </div>
                  <div class="model-details">
                    <p><strong>Provider:</strong> {{ model.provider }}</p>
                    <p><strong>Model:</strong> {{ model.model }}</p>
                    <p><strong>Temperature:</strong> {{ model.temperature }}</p>
                    <p><strong>Max Tokens:</strong> {{ model.maxTokens }}</p>
                    <p v-if="model.description" class="model-desc">{{ model.description }}</p>
                  </div>
                </div>
              </div>
            </el-tab-pane>

            <!-- 提示词管理 -->
            <el-tab-pane label="提示词库" name="prompts">
              <div class="models-header">
                <h4>提示词模板管理</h4>
                <el-button type="primary" :icon="Plus" @click="openAddPromptDialog">
                  添加模板
                </el-button>
              </div>

              <div class="prompts-grid">
                <div
                  v-for="template in promptTemplates"
                  :key="template.id"
                  class="prompt-card"
                >
                  <div class="prompt-header">
                    <h5>{{ template.name }}</h5>
                    <div class="prompt-actions">
                      <el-button type="primary" size="small" @click="usePromptTemplate(template)">
                        使用
                      </el-button>
                      <el-button type="warning" size="small" @click="editPrompt(template)">
                        编辑
                      </el-button>
                      <el-button type="danger" size="small" @click="deletePrompt(template.id)">
                        删除
                      </el-button>
                    </div>
                  </div>
                  <pre class="prompt-content">{{ template.content }}</pre>
                </div>
              </div>
            </el-tab-pane>
          </el-tabs>
        </el-card>
      </el-col>
    </el-row>

    <!-- 模型配置对话框 -->
    <el-dialog
      v-model="showModelDialog"
      :title="isEditingModel ? '编辑模型' : '添加模型'"
      width="600px"
    >
      <el-form :model="modelForm" label-width="120px">
        <el-form-item label="模型名称" required>
          <el-input v-model="modelForm.name" placeholder="如：GPT-4" />
        </el-form-item>

        <el-form-item label="提供商">
          <el-select v-model="modelForm.provider" style="width: 100%" placeholder="选择或输入提供商" filterable allow-create default-first-option @change="onProviderChange">
            <el-option label="OpenAI" value="openai" />
            <el-option label="Anthropic" value="anthropic" />
            <el-option label="百度千帆" value="baidu" />
            <el-option label="阿里云" value="aliyun" />
            <el-option label="腾讯云" value="tencent" />
            <el-option label="华为云" value="huawei" />
            <el-option label="智谱GLM" value="zhipu" />
            <el-option label="月之暗面Kimi" value="kimi" />
            <el-option label="其他" value="custom" />
          </el-select>
        </el-form-item>

        <el-form-item label="Base URL" required>
          <el-input v-model="modelForm.baseUrl" placeholder="https://api.openai.com/v1" />
        </el-form-item>

        <el-form-item label="API Key" required>
          <el-input 
            v-model="modelForm.apiKey" 
            type="password" 
            show-password
            placeholder="输入API密钥"
          />
        </el-form-item>

        <el-form-item label="模型名称" required>
          <el-input v-model="modelForm.model" placeholder="gpt-3.5-turbo" />
        </el-form-item>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="Temperature">
              <el-input-number 
                v-model="modelForm.temperature" 
                :min="0" 
                :max="2" 
                :step="0.1"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="Max Tokens">
              <el-input-number 
                v-model="modelForm.maxTokens" 
                :min="100" 
                :max="8000"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="描述">
          <el-input 
            v-model="modelForm.description" 
            type="textarea" 
            :rows="2"
            placeholder="模型描述（可选）"
          />
        </el-form-item>

        <el-form-item label="启用">
          <el-switch v-model="modelForm.enabled" />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="showModelDialog = false">取消</el-button>
          <el-button type="primary" @click="saveModel">保存</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 提示词选择对话框 -->
    <el-dialog v-model="showPromptDialog" title="选择提示词模板" width="500px">
      <div class="template-list">
        <div
          v-for="template in promptTemplates"
          :key="template.id"
          class="template-item"
          @click="usePromptTemplate(template)"
        >
          <h5>{{ template.name }}</h5>
          <p>{{ template.content.substring(0, 100) }}...</p>
        </div>
      </div>
    </el-dialog>

    <!-- 提示词编辑对话框 -->
    <el-dialog
      v-model="showPromptEditDialog"
      :title="isEditingPrompt ? '编辑提示词模板' : '添加提示词模板'"
      width="600px"
    >
      <el-form :model="promptForm" label-width="80px">
        <el-form-item label="模板名称" required>
          <el-input v-model="promptForm.name" placeholder="如：健康数据分析" />
        </el-form-item>

        <el-form-item label="模板内容" required>
          <el-input
            v-model="promptForm.content"
            type="textarea"
            :rows="8"
            placeholder="输入提示词模板内容..."
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="showPromptEditDialog = false">取消</el-button>
          <el-button type="primary" @click="savePrompt">{{ isEditingPrompt ? '更新' : '添加' }}</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.ai-workspace {
  padding: 0;
}

.mb-20 {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.page-title {
  margin: 0 0 4px 0;
  font-size: 24px;
  font-weight: 600;
  display: flex;
  align-items: center;
}

.title-icon {
  margin-right: 8px;
  font-size: 24px;
}

.page-subtitle {
  margin: 0;
  color: #909399;
  font-size: 14px;
}

.ai-tabs {
  margin-top: 20px;
}

/* 对话界面样式 */
.conversation-sidebar {
  border-right: 1px solid #e4e7ed;
  height: 600px;
  overflow-y: auto;
}

.sidebar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #e4e7ed;
}

.sidebar-header h4 {
  margin: 0;
  font-size: 16px;
}

.conversation-list {
  padding: 16px;
}

.conversation-item {
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 8px;
  cursor: pointer;
  position: relative;
  transition: background-color 0.3s;
}

.conversation-item:hover {
  background-color: #f5f7fa;
}

.conversation-item.active {
  background-color: #ecf5ff;
  border: 1px solid #409eff;
}

.conv-title {
  font-weight: 500;
  margin-bottom: 4px;
}

.conv-meta {
  font-size: 12px;
  color: #909399;
}

.delete-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  opacity: 0;
  transition: opacity 0.3s;
}

.conversation-item:hover .delete-btn {
  opacity: 1;
}

.chat-area {
  display: flex;
  flex-direction: column;
  height: 600px;
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #e4e7ed;
}

.chat-header h4 {
  margin: 0;
  font-size: 16px;
}

.chat-actions {
  display: flex;
  gap: 8px;
}

.messages-container {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.message {
  display: flex;
  margin-bottom: 16px;
  align-items: flex-start;
}

.message.user {
  justify-content: flex-end;
}

.message.user .message-content {
  background-color: #409eff;
  color: white;
  margin-right: 8px;
}

.message.assistant .message-content {
  background-color: #f5f7fa;
  margin-left: 8px;
}

.message-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: #e4e7ed;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  flex-shrink: 0;
}

.message-content {
  max-width: 70%;
  padding: 12px 16px;
  border-radius: 12px;
}

.message-text {
  line-height: 1.5;
  white-space: pre-wrap;
}

.message-meta {
  font-size: 12px;
  margin-top: 8px;
  opacity: 0.7;
}

.tokens {
  color: #67c23a;
}

.chat-input {
  padding: 16px;
  border-top: 1px solid #e4e7ed;
  display: flex;
  gap: 12px;
}

.chat-input .el-textarea {
  flex: 1;
}

/* 模型管理样式 */
.models-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.models-header h4 {
  margin: 0;
  font-size: 18px;
}

.models-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 20px;
}

.model-card {
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 20px;
  transition: all 0.3s;
}

.model-card:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.model-card.disabled {
  opacity: 0.6;
  background-color: #f5f7fa;
}

.model-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.model-header h5 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.model-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.model-details p {
  margin: 8px 0;
  font-size: 14px;
}

.model-desc {
  color: #606266;
  font-style: italic;
  margin-top: 12px;
}

/* 提示词库样式 */
.prompts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
}

.prompt-card {
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 16px;
  transition: all 0.3s;
}

.prompt-card:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.prompt-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.prompt-header h5 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.prompt-actions {
  display: flex;
  gap: 8px;
}

.prompt-content {
  background-color: #f5f7fa;
  padding: 12px;
  border-radius: 4px;
  font-size: 12px;
  line-height: 1.4;
  white-space: pre-wrap;
  max-height: 120px;
  overflow-y: auto;
}

/* 模板列表样式 */
.template-list {
  max-height: 400px;
  overflow-y: auto;
}

.template-item {
  padding: 16px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  margin-bottom: 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.template-item:hover {
  background-color: #f5f7fa;
  border-color: #409eff;
}

.template-item h5 {
  margin: 0 0 8px 0;
  font-size: 14px;
  font-weight: 600;
}

.template-item p {
  margin: 0;
  font-size: 12px;
  color: #606266;
}

/* 打字效果 */
.typing-indicator {
  display: flex;
  align-items: center;
  gap: 4px;
}

.typing-indicator span {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #909399;
  animation: typing 1.4s infinite ease-in-out;
}

.typing-indicator span:nth-child(2) {
  animation-delay: 0.2s;
}

.typing-indicator span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes typing {
  0%, 80%, 100% {
    transform: scale(0.8);
    opacity: 0.5;
  }
  40% {
    transform: scale(1);
    opacity: 1;
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .conversation-sidebar {
    border-right: none;
    border-bottom: 1px solid #e4e7ed;
    height: auto;
    margin-bottom: 16px;
  }
  
  .chat-area {
    height: 400px;
  }
  
  .models-grid {
    grid-template-columns: 1fr;
  }
  
  .prompts-grid {
    grid-template-columns: 1fr;
  }
  
  .message-content {
    max-width: 85%;
  }
  
  .chat-input {
    flex-direction: column;
  }
}
</style>
