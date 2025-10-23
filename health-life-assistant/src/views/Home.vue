<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAgentStore } from '@/stores/agent'
import { useDietStore } from '@/stores/diet'
import { useExerciseStore } from '@/stores/exercise'
import { recommendationAgent } from '@/agents/recommendationAgent'
import RecommendationCard from '@/components/ai/RecommendationCard.vue'
import { ElMessage } from 'element-plus'
import { 
  Food,
  Trophy,
  ChatDotRound,
  MagicStick,
  ScaleToOriginal,
  Timer
} from '@element-plus/icons-vue'

// 状态
const agentStore = useAgentStore()
const router = useRouter()
const dietStore = useDietStore()
const exerciseStore = useExerciseStore()

const today = computed(() => new Date().toISOString().split('T')[0])
const todayNutrition = computed(() => {
  const records = dietStore.records.filter(r => r.date === today.value)
  const totals = records.reduce((acc, r: any) => {
    const ratio = r.weight / 100
    acc.calories += (r.calories || 0) * ratio
    acc.protein += (r.protein || 0) * ratio
    acc.fat += (r.fat || 0) * ratio
    acc.carbs += (r.carbs || 0) * ratio
    return acc
  }, { calories: 0, protein: 0, fat: 0, carbs: 0 })
  return {
    calories: Math.round(totals.calories),
    protein: Math.round(totals.protein),
    fat: Math.round(totals.fat),
    carbs: Math.round(totals.carbs)
  }
})

const todayExercise = computed(() => {
  const records = exerciseStore.records.filter(r => r.date === today.value && r.completed)
  return {
    duration: records.reduce((sum, r) => sum + r.duration, 0),
    calories: records.reduce((sum, r) => sum + r.calories, 0)
  }
})

// 快捷操作功能
function goToDiet() {
  router.push('/diet')
  ElMessage.success('跳转到饮食记录页面')
}

function goToExercise() {
  router.push('/exercise')
  ElMessage.success('跳转到运动管理页面')
}

function goToHealth() {
  router.push('/health')
  ElMessage.success('跳转到健康数据页面')
}

const quickActions = [
  {
    title: '添加饮食',
    icon: Food,
    color: 'green',
    action: goToDiet
  },
  {
    title: '开始运动',
    icon: Trophy,
    color: 'orange',
    action: goToExercise
  },
  {
    title: '记录体重',
    icon: ScaleToOriginal,
    color: 'blue',
    action: goToHealth
  },
  {
    title: 'AI建议',
    icon: ChatDotRound,
    color: 'purple',
    action: () => generateAIRecommendation()
  }
]

// AI推荐相关
const isGeneratingRecommendation = ref(false)
const latestRecommendations = computed(() =>
  agentStore.latestRecommendations.slice(0, 3) // 显示最新的3条推荐
)

// 生成AI推荐
async function generateAIRecommendation() {
  if (isGeneratingRecommendation.value) return

  try {
    isGeneratingRecommendation.value = true

    // 这里应该获取用户的实际数据，暂时使用模拟数据
    const mockUserData = {
      diet: [],
      exercises: [],
      healthData: []
    }

    await recommendationAgent.generateRecommendation({
      type: 'health',
      userData: mockUserData,
      timeRange: '7天',
      specificGoal: '改善整体健康状况'
    })

  } catch (error) {
    console.error('生成推荐失败:', error)
    // 这里可以显示错误提示
  } finally {
    isGeneratingRecommendation.value = false
  }
}

// 计算今日目标达成进度
const nutritionProgress = computed(() => {
  const target = 2000 // 目标卡路里
  return Math.min((todayNutrition.value.calories / target) * 100, 100)
})

const exerciseProgress = computed(() => {
  const target = 60 // 目标运动分钟数
  return Math.min((todayExercise.value.duration / target) * 100, 100)
})

// 辅助函数
function getCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    diet: 'green',
    exercise: 'orange',
    health: 'blue',
    lifestyle: 'purple'
  }
  return colors[category] || 'grey'
}

function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    diet: '饮食',
    exercise: '运动',
    health: '健康',
    lifestyle: '生活方式'
  }
  return labels[category] || category
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 初始化数据
onMounted(() => {
  Promise.all([
    dietStore.loadAll(),
    exerciseStore.loadAll()
  ])
})

// AI推荐交互方法
function acceptRecommendation(id: string) {
  agentStore.updateRecommendation(id, { accepted: true })
}

function dismissRecommendation(id: string) {
  // 可以标记为已读或移除
  console.log('Dismissed recommendation:', id)
}

function handleRecommendationFeedback(id: string, feedback: { rating: number; text: string }) {
  agentStore.updateRecommendation(id, { 
    feedback: `评分: ${feedback.rating}/5, 反馈: ${feedback.text}` 
  })
}
</script>

<template>
  <div class="home-container">
    <!-- 欢迎头部 -->
    <el-row :gutter="20" class="mb-20">
      <el-col :span="24">
        <el-card class="welcome-card">
          <template #header>
            <div class="welcome-header">
              <h3>今日概览</h3>
              <p>保持健康的生活习惯</p>
            </div>
          </template>
        </el-card>
      </el-col>
    </el-row>

    <!-- 今日营养摄入和运动 -->
    <el-row :gutter="20" class="mb-20">
      <el-col :xs="24" :md="12">
        <el-card>
          <template #header>
            <div class="card-header">
              <Food class="header-icon" />
              <span>今日营养摄入</span>
            </div>
          </template>
          <div class="nutrition-content">
            <div class="nutrition-item">
              <el-progress
                :percentage="nutritionProgress"
                color="#67c23a"
                :stroke-width="8"
                class="mb-10"
              />
              <div class="nutrition-label">卡路里</div>
              <div class="nutrition-value">{{ todayNutrition.calories }}/2000</div>
            </div>
            <div class="nutrition-item">
              <div class="nutrition-label">蛋白质</div>
              <div class="nutrition-value protein">{{ todayNutrition.protein }}g</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :md="12">
        <el-card>
          <template #header>
            <div class="card-header">
              <Trophy class="header-icon" />
              <span>今日运动</span>
            </div>
          </template>
          <div class="exercise-content">
            <div class="exercise-item">
              <el-progress
                :percentage="exerciseProgress"
                color="#e6a23c"
                :stroke-width="8"
                class="mb-10"
              />
              <div class="exercise-label">时长</div>
              <div class="exercise-value">{{ todayExercise.duration }}/60 分钟</div>
            </div>
            <div class="exercise-item">
              <div class="exercise-label">消耗</div>
              <div class="exercise-value exercise">{{ todayExercise.calories }} 卡</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 快捷操作 -->
    <el-row :gutter="20" class="mb-20">
      <el-col :span="24">
        <el-card>
          <template #header>
            <span>快捷操作</span>
          </template>
          <el-row :gutter="15">
            <el-col
              v-for="action in quickActions"
              :key="action.title"
              :xs="12" :sm="6"
            >
              <div
                class="action-card"
                :class="`action-${action.color}`"
                @click="action.action"
              >
                <component :is="action.icon" class="action-icon" />
                <div class="action-title">{{ action.title }}</div>
              </div>
            </el-col>
          </el-row>
        </el-card>
      </el-col>
    </el-row>

    <!-- AI推荐区域 -->
    <el-row :gutter="20">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div class="card-header">
              <ChatDotRound class="header-icon" />
              <span>AI 智能推荐</span>
            </div>
          </template>
          
          <!-- AI推荐列表 -->
          <div v-if="latestRecommendations.length > 0" class="recommendations">
            <RecommendationCard
              v-for="recommendation in latestRecommendations"
              :key="recommendation.id"
              :recommendation="recommendation"
              class="mb-15"
              @accept="acceptRecommendation(recommendation.id)"
              @dismiss="dismissRecommendation(recommendation.id)"
              @feedback="handleRecommendationFeedback(recommendation.id, $event)"
            />
          </div>

          <!-- 无推荐时的提示 -->
          <div v-else-if="!isGeneratingRecommendation" class="no-recommendations">
            <ChatDotRound class="empty-icon" />
            <p>暂无AI推荐，点击下方按钮获取个性化建议</p>
          </div>

          <!-- 生成推荐按钮 -->
          <el-button
            type="primary"
            :loading="isGeneratingRecommendation"
            :disabled="!agentStore.agentConfig.apiKey"
            @click="generateAIRecommendation"
            :icon="MagicStick"
          >
            获取AI建议
          </el-button>

          <!-- API Key提示 -->
          <el-alert
            v-if="!agentStore.agentConfig.apiKey"
            title="请先在设置中配置OpenAI API Key"
            type="warning"
            :closable="false"
            class="mt-15"
          />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>


<style scoped>
.home-container {
  padding: 0;
}

.mb-20 {
  margin-bottom: 20px;
}

.mb-15 {
  margin-bottom: 15px;
}

.mb-10 {
  margin-bottom: 10px;
}

.mt-15 {
  margin-top: 15px;
}

.welcome-card {
  background: linear-gradient(135deg, #409eff, #67c23a);
  color: white;
}

.welcome-header h3 {
  margin: 0 0 8px 0;
  font-size: 24px;
  font-weight: 500;
}

.welcome-header p {
  margin: 0;
  opacity: 0.9;
  font-size: 14px;
}

.card-header {
  display: flex;
  align-items: center;
  font-weight: 500;
}

.header-icon {
  margin-right: 8px;
  font-size: 18px;
}

.nutrition-content, .exercise-content {
  display: flex;
  gap: 20px;
}

.nutrition-item, .exercise-item {
  flex: 1;
}

.nutrition-label, .exercise-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 4px;
}

.nutrition-value, .exercise-value {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
}

.nutrition-value.protein {
  color: #67c23a;
}

.exercise-value.exercise {
  color: #e6a23c;
}

.action-card {
  background: #f5f7fa;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 20px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  height: 100px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.action-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.action-green {
  background: #f0f9ff;
  border-color: #67c23a;
}

.action-green:hover {
  background: #e1f3d8;
}

.action-orange {
  background: #fef7f0;
  border-color: #e6a23c;
}

.action-orange:hover {
  background: #f5dab1;
}

.action-blue {
  background: #f0f7ff;
  border-color: #409eff;
}

.action-blue:hover {
  background: #d9ecff;
}

.action-purple {
  background: #f7f0ff;
  border-color: #909399;
}

.action-purple:hover {
  background: #e8d9ff;
}

.action-icon {
  font-size: 28px;
  margin-bottom: 8px;
  color: #409eff;
}

.action-green .action-icon {
  color: #67c23a;
}

.action-orange .action-icon {
  color: #e6a23c;
}

.action-purple .action-icon {
  color: #909399;
}

.action-title {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.recommendations {
  margin-bottom: 20px;
}

.no-recommendations {
  text-align: center;
  padding: 40px;
  color: #909399;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.no-recommendations p {
  margin: 0;
  font-size: 14px;
}

/* 平板设备 */
@media (max-width: 992px) {
  .home-container {
    padding: 0 10px;
  }
  
  .welcome-header h3 {
    font-size: 20px;
  }
  
  .nutrition-content, .exercise-content {
    gap: 15px;
  }
}

/* 手机设备 */
@media (max-width: 768px) {
  .nutrition-content, .exercise-content {
    flex-direction: column;
    gap: 15px;
  }
  
  .action-card {
    height: 80px;
    padding: 15px;
  }
  
  .action-icon {
    font-size: 24px;
  }
  
  .nutrition-value, .exercise-value {
    font-size: 18px;
  }
  
  .card-header {
    font-size: 16px;
  }
  
  .header-icon {
    font-size: 16px;
  }
}

/* 小屏手机设备 */
@media (max-width: 480px) {
  .mb-20 {
    margin-bottom: 15px;
  }
  
  .action-card {
    height: 70px;
    padding: 10px;
  }
  
  .action-icon {
    font-size: 20px;
    margin-bottom: 4px;
  }
  
  .action-title {
    font-size: 12px;
  }
  
  .welcome-header h3 {
    font-size: 18px;
  }
  
  .nutrition-value, .exercise-value {
    font-size: 16px;
  }
}
</style>
