<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  Setting,
  User,
  Key,
  Folder,
  InfoFilled,
  Download,
  Upload,
  Delete
} from '@element-plus/icons-vue'
import { useAgentStore } from '@/stores/agent'
import { aiClient } from '@/agents/aiClient'
import { databaseService } from '@/services/database'

// 路由
const router = useRouter()
const agentStore = useAgentStore()

// 当前选中的设置标签
const activeTab = ref('general')

// 通用设置
const generalSettings = reactive({
  theme: 'light',
  language: 'zh-CN',
  notifications: true,
  autoSync: false
})

// AI设置
const aiSettings = reactive({
  apiKey: '',
  model: 'gpt-3.5-turbo',
  temperature: 0.7,
  maxTokens: 1000
})

// 主题选项
const themeOptions = [
  { label: '浅色主题', value: 'light' },
  { label: '深色主题', value: 'dark' },
  { label: '自动', value: 'auto' }
]

// 语言选项
const languageOptions = [
  { label: '简体中文', value: 'zh-CN' },
  { label: 'English', value: 'en-US' }
]

// AI模型选项
const modelOptions = [
  { label: 'GPT-3.5 Turbo', value: 'gpt-3.5-turbo' },
  { label: 'GPT-4', value: 'gpt-4' },
  { label: 'GPT-4 Turbo', value: 'gpt-4-turbo' },
  { label: 'Qwen/Qwen3-30B-A3B-Instruct-2507', value: 'Qwen/Qwen3-30B-A3B-Instruct-2507' },
  
]

// 数据统计
const dataStats = ref({
  dietRecords: 156,
  exerciseRecords: 89,
  healthRecords: 42,
  totalSize: '2.3 MB'
})

// 保存设置
function saveSettings() {
  localStorage.setItem('generalSettings', JSON.stringify(generalSettings))
  localStorage.setItem('aiSettings', JSON.stringify(aiSettings))
  // 同步到 Agent 配置与 AI 客户端
  agentStore.updateConfig({
    apiKey: aiSettings.apiKey,
    model: aiSettings.model,
    temperature: aiSettings.temperature,
    maxTokens: aiSettings.maxTokens
  })
  if (aiSettings.apiKey) {
    aiClient.setApiKey(aiSettings.apiKey)
  }
  aiClient.updateConfig({
    model: aiSettings.model,
    temperature: aiSettings.temperature,
    maxTokens: aiSettings.maxTokens
  })
  ElMessage.success('设置保存成功')
}

// 重置设置
async function resetSettings() {
  try {
    await ElMessageBox.confirm('确定要重置所有设置吗？此操作不可恢复。', '确认重置', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    // 重置为默认值
    Object.assign(generalSettings, {
      theme: 'light',
      language: 'zh-CN',
      notifications: true,
      autoSync: false
    })

    Object.assign(aiSettings, {
      apiKey: '',
      model: 'gpt-3.5-turbo',
      temperature: 0.7,
      maxTokens: 1000
    })

    saveSettings()
    ElMessage.success('设置已重置')
  } catch {
    // 用户取消
  }
}

// 导出数据
async function exportData() {
  try {
    const json = await databaseService.exportData()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `health-assistant-data-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
    ElMessage.success('数据导出成功')
  } catch (e) {
    ElMessage.error('数据导出失败')
  }
}

// 导入数据
function importData() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json'
  input.onchange = (event) => {
    const file = (event.target as HTMLInputElement).files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const data = e.target?.result as string
          databaseService.importData(data)
            .then(() => ElMessage.success('数据导入成功'))
            .catch(() => ElMessage.error('数据导入失败'))
        } catch {
          ElMessage.error('数据格式错误')
        }
      }
      reader.readAsText(file)
    }
  }
  input.click()
}

// 清除所有数据
async function clearAllData() {
  try {
    await ElMessageBox.confirm('确定要清除所有数据吗？此操作不可恢复。', '确认清除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'error'
    })
    await databaseService.clearAllData()
    localStorage.clear()
    
    // 重置统计数据
    dataStats.value = {
      dietRecords: 0,
      exerciseRecords: 0,
      healthRecords: 0,
      totalSize: '0 KB'
    }

    ElMessage.success('所有数据已清除')
  } catch {
    // 用户取消
  }
}

// 验证API Key
function validateApiKey(value: string) {
  return value.length > 0 || 'API Key不能为空'
}

// 加载设置
async function loadSettings() {
  try {
    const savedGeneral = localStorage.getItem('generalSettings')
    const savedAI = localStorage.getItem('aiSettings')
    
    if (savedGeneral) {
      Object.assign(generalSettings, JSON.parse(savedGeneral))
    }
    
    if (savedAI) {
      Object.assign(aiSettings, JSON.parse(savedAI))
      // 同步到 Agent 与 AI 客户端
      if (aiSettings.apiKey) aiClient.setApiKey(aiSettings.apiKey)
      aiClient.updateConfig({
        model: aiSettings.model,
        temperature: aiSettings.temperature,
        maxTokens: aiSettings.maxTokens
      })
      agentStore.updateConfig({
        apiKey: aiSettings.apiKey,
        model: aiSettings.model,
        temperature: aiSettings.temperature,
        maxTokens: aiSettings.maxTokens
      })
    }
  } catch {
    // 加载失败，使用默认设置
  }
  // 加载数据统计
  try {
    const info = await databaseService.getStorageInfo()
    const totalBytes = Object.values(info).reduce((sum: number, anyInfo: any) => sum + (anyInfo as any).size, 0)
    dataStats.value = {
      dietRecords: info.foods?.count || 0,
      exerciseRecords: info.exercises?.count || 0,
      healthRecords: info.health_data?.count || 0,
      totalSize: totalBytes > 1024 * 1024 ? `${(totalBytes / (1024 * 1024)).toFixed(1)} MB` : `${(totalBytes / 1024).toFixed(1)} KB`
    }
  } catch {}
}

// 初始化
onMounted(() => {
  loadSettings()
})
</script>

<template>
  <div class="settings-container">
    <!-- 页面头部 -->
    <el-row :gutter="20" class="mb-20">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div class="card-header">
              <div>
                <h3 class="page-title">
                  <Setting class="title-icon" />
                  设置
                </h3>
                <p class="page-subtitle">个性化配置您的健康助手</p>
              </div>
            </div>
          </template>
        </el-card>
      </el-col>
    </el-row>

    <!-- 设置内容 -->
    <el-row :gutter="20">
      <el-col :span="24">
        <el-card>
          <el-tabs v-model="activeTab" class="settings-tabs">
            <!-- 通用设置 -->
            <el-tab-pane label="通用设置" name="general">
              <div class="settings-section">
                <h4 class="section-title">
                  <User class="section-icon" />
                  外观和行为
                </h4>
                
                <el-form :model="generalSettings" label-width="120px" class="settings-form">
                  <el-form-item label="主题设置">
                    <el-radio-group v-model="generalSettings.theme">
                      <el-radio 
                        v-for="theme in themeOptions"
                        :key="theme.value"
                        :label="theme.value"
                      >
                        {{ theme.label }}
                      </el-radio>
                    </el-radio-group>
                  </el-form-item>

                  <el-form-item label="语言设置">
                    <el-select v-model="generalSettings.language" style="width: 200px">
                      <el-option
                        v-for="lang in languageOptions"
                        :key="lang.value"
                        :label="lang.label"
                        :value="lang.value"
                      />
                    </el-select>
                  </el-form-item>

                  <el-form-item label="通知设置">
                    <el-switch
                      v-model="generalSettings.notifications"
                      active-text="开启通知"
                      inactive-text="关闭通知"
                    />
                  </el-form-item>

                  <el-form-item label="自动同步">
                    <el-switch
                      v-model="generalSettings.autoSync"
                      active-text="自动同步"
                      inactive-text="手动同步"
                    />
                  </el-form-item>
                </el-form>
              </div>
            </el-tab-pane>

            <!-- AI设置 -->
            <el-tab-pane label="AI设置" name="ai">
              <div class="settings-section">
                <h4 class="section-title">
                  <Key class="section-icon" />
                  AI配置
                </h4>

                <el-form :model="aiSettings" label-width="120px" class="settings-form">
                  <el-form-item 
                    label="API Key" 
                    :rules="[{ validator: (rule: any, value: any, callback: any) => {
                      const result = validateApiKey(value)
                      if (typeof result === 'string') {
                        callback(new Error(result))
                      } else {
                        callback()
                      }
                    }}]"
                  >
                    <el-input
                      v-model="aiSettings.apiKey"
                      type="password"
                      placeholder="请输入OpenAI API Key"
                      show-password
                      style="width: 300px"
                    />
                  </el-form-item>

                  <el-form-item label="AI模型">
                    <el-select v-model="aiSettings.model" style="width: 200px">
                      <el-option
                        v-for="model in modelOptions"
                        :key="model.value"
                        :label="model.label"
                        :value="model.value"
                      />
                    </el-select>
                  </el-form-item>

                  <el-form-item label="创造性">
                    <div class="slider-container">
                      <el-slider
                        v-model="aiSettings.temperature"
                        :min="0"
                        :max="1"
                        :step="0.1"
                        show-tooltip
                        style="width: 200px"
                      />
                      <span class="slider-label">{{ aiSettings.temperature }}</span>
                    </div>
                  </el-form-item>

                  <el-form-item label="最大输出">
                    <el-input-number
                      v-model="aiSettings.maxTokens"
                      :min="100"
                      :max="4000"
                      :step="100"
                      style="width: 150px"
                    />
                    <span class="input-suffix">tokens</span>
                  </el-form-item>
                </el-form>

                <el-alert
                  title="请确保API Key安全"
                  description="API Key将仅存储在本地，不会上传到服务器"
                  type="info"
                  :closable="false"
                  class="api-alert"
                />
              </div>
            </el-tab-pane>

            <!-- 数据管理 -->
            <el-tab-pane label="数据管理" name="data">
              <div class="settings-section">
                <h4 class="section-title">
                  <Folder class="section-icon" />
                  数据统计
                </h4>

                <div class="data-stats">
                  <div class="stat-item">
                    <div class="stat-label">饮食记录</div>
                    <div class="stat-value">{{ dataStats.dietRecords }} 条</div>
                  </div>
                  <div class="stat-item">
                    <div class="stat-label">运动记录</div>
                    <div class="stat-value">{{ dataStats.exerciseRecords }} 条</div>
                  </div>
                  <div class="stat-item">
                    <div class="stat-label">健康记录</div>
                    <div class="stat-value">{{ dataStats.healthRecords }} 条</div>
                  </div>
                  <div class="stat-item">
                    <div class="stat-label">存储空间</div>
                    <div class="stat-value">{{ dataStats.totalSize }}</div>
                  </div>
                </div>

                <h4 class="section-title">数据操作</h4>

                <div class="data-actions">
                  <el-button type="primary" :icon="Download" @click="exportData">
                    导出数据
                  </el-button>
                  <el-button type="success" :icon="Upload" @click="importData">
                    导入数据
                  </el-button>
                  <el-button type="danger" :icon="Delete" @click="clearAllData">
                    清除所有数据
                  </el-button>
                </div>
              </div>
            </el-tab-pane>

            <!-- 关于 -->
            <el-tab-pane label="关于" name="about">
              <div class="settings-section">
                <div class="about-content">
                  <div class="app-info">
                    <div class="app-icon-container">
                      <div class="app-icon">🏥</div>
                    </div>
                    <h3>健康生活助手</h3>
                    <p class="version">版本 1.0.0</p>
                    <p class="description">
                      一款专业的健康管理应用，帮助您记录饮食、运动和健康数据，
                      通过AI智能分析为您提供个性化的健康建议。
                    </p>
                  </div>

                  <div class="features">
                    <h4>主要功能</h4>
                    <ul>
                      <li>📊 饮食营养记录与分析</li>
                      <li>🏃‍♂️ 运动数据追踪</li>
                      <li>⚖️ 健康指标监控</li>
                      <li>🤖 AI智能健康建议</li>
                      <li>📈 数据可视化分析</li>
                    </ul>
                  </div>

                  <div class="tech-info">
                    <h4>技术信息</h4>
                    <ul>
                      <li>框架: Vue 3 + TypeScript</li>
                      <li>UI库: Element Plus</li>
                      <li>图表: Chart.js</li>
                      <li>AI: OpenAI GPT</li>
                    </ul>
                  </div>
                </div>
              </div>
            </el-tab-pane>
          </el-tabs>

          <!-- 操作按钮 -->
          <div class="settings-actions" v-if="activeTab !== 'about'">
            <el-button @click="resetSettings">重置设置</el-button>
            <el-button type="primary" @click="saveSettings">保存设置</el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.settings-container {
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

.settings-tabs {
  margin-top: 20px;
}

.settings-section {
  padding: 20px 0;
}

.section-title {
  margin: 0 0 20px 0;
  font-size: 18px;
  font-weight: 600;
  display: flex;
  align-items: center;
  color: #303133;
  border-bottom: 1px solid #e4e7ed;
  padding-bottom: 10px;
}

.section-icon {
  margin-right: 8px;
  font-size: 18px;
  color: #409eff;
}

.settings-form {
  max-width: 600px;
}

.slider-container {
  display: flex;
  align-items: center;
  gap: 16px;
}

.slider-label {
  font-size: 14px;
  color: #606266;
  min-width: 30px;
}

.input-suffix {
  margin-left: 8px;
  font-size: 14px;
  color: #909399;
}

.api-alert {
  margin-top: 20px;
}

.data-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.stat-item {
  text-align: center;
  padding: 20px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e9ecef;
}

.stat-label {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 24px;
  font-weight: 600;
  color: #409eff;
}

.data-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.about-content {
  max-width: 600px;
  margin: 0 auto;
}

.app-info {
  text-align: center;
  margin-bottom: 40px;
}

.app-icon-container {
  display: flex;
  justify-content: center;
  margin-bottom: 16px;
}

.app-icon {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: linear-gradient(135deg, #409eff, #67c23a);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.app-info h3 {
  margin: 0 0 8px 0;
  font-size: 28px;
  font-weight: 600;
}

.version {
  margin: 0 0 16px 0;
  color: #909399;
  font-size: 16px;
}

.description {
  margin: 0 0 30px 0;
  color: #606266;
  line-height: 1.6;
  font-size: 16px;
}

.features, .tech-info {
  margin-bottom: 30px;
}

.features h4, .tech-info h4 {
  margin: 0 0 16px 0;
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.features ul, .tech-info ul {
  margin: 0;
  padding-left: 20px;
  color: #606266;
}

.features li, .tech-info li {
  margin-bottom: 8px;
  line-height: 1.5;
}

.settings-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid #e4e7ed;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .page-title {
    font-size: 20px;
  }
  
  .data-stats {
    grid-template-columns: repeat(2, 1fr);
    gap: 15px;
  }
  
  .stat-item {
    padding: 15px;
  }
  
  .stat-value {
    font-size: 20px;
  }
  
  .data-actions {
    flex-direction: column;
  }
  
  .data-actions .el-button {
    width: 100%;
  }
  
  .settings-actions {
    flex-direction: column;
  }
  
  .settings-actions .el-button {
    width: 100%;
  }
  
  .app-icon {
    width: 60px;
    height: 60px;
    font-size: 30px;
  }
}

@media (max-width: 480px) {
  .data-stats {
    grid-template-columns: 1fr;
  }
  
  .settings-form {
    max-width: 100%;
  }
  
  .slider-container {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
}
</style>