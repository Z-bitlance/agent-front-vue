<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  ChatDotRound,
  Star,
  Check,
  Close,
  MoreFilled
} from '@element-plus/icons-vue'

// 定义推荐类型
interface Recommendation {
  id: string
  type: string
  title: string
  content: string
  reasoning: string
  priority: 'low' | 'medium' | 'high'
  category: string
  createdAt: string
  accepted?: boolean
  feedback?: string
}

// Props
interface Props {
  recommendation: Recommendation
}

const props = defineProps<Props>()

// Emits
interface Emits {
  (e: 'accept'): void
  (e: 'dismiss'): void
  (e: 'feedback', feedback: { rating: number; text: string }): void
}

const emit = defineEmits<Emits>()

// 状态
const showFeedbackDialog = ref(false)
const feedbackRating = ref(5)
const feedbackText = ref('')

// 获取类别颜色
function getCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    diet: 'success',
    exercise: 'warning',
    health: 'primary',
    lifestyle: 'info'
  }
  return colors[category] || 'info'
}

// 获取类别标签
function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    diet: '饮食',
    exercise: '运动',
    health: '健康',
    lifestyle: '生活方式'
  }
  return labels[category] || category
}

// 获取优先级颜色
function getPriorityColor(priority: string): string {
  const colors: Record<string, string> = {
    low: 'info',
    medium: 'warning',
    high: 'danger'
  }
  return colors[priority] || 'info'
}

// 获取优先级标签
function getPriorityLabel(priority: string): string {
  const labels: Record<string, string> = {
    low: '低',
    medium: '中',
    high: '高'
  }
  return labels[priority] || priority
}

// 处理采纳
function handleAccept() {
  emit('accept')
  ElMessage.success('已采纳该建议')
}

// 处理忽略
function handleDismiss() {
  emit('dismiss')
  ElMessage.info('已忽略该建议')
}

// 提供反馈
function handleFeedback() {
  showFeedbackDialog.value = true
}

// 提交反馈
function submitFeedback() {
  if (feedbackRating.value < 1 || feedbackRating.value > 5) {
    ElMessage.warning('请选择1-5星的评分')
    return
  }

  const feedback = {
    rating: feedbackRating.value,
    text: feedbackText.value
  }

  emit('feedback', feedback)
  showFeedbackDialog.value = false
  feedbackRating.value = 5
  feedbackText.value = ''
  ElMessage.success('反馈提交成功')
}

// 格式化时间
function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}
</script>

<template>
  <el-card class="recommendation-card" :class="{ 'accepted': recommendation.accepted }">
    <template #header>
      <div class="card-header">
        <div class="header-left">
          <el-tag 
            :type="getCategoryColor(recommendation.category)"
            size="small"
            class="category-tag"
          >
            {{ getCategoryLabel(recommendation.category) }}
          </el-tag>
          
          <el-tag 
            :type="getPriorityColor(recommendation.priority)"
            size="small"
            class="priority-tag"
          >
            优先级: {{ getPriorityLabel(recommendation.priority) }}
          </el-tag>
        </div>

        <div class="header-right">
          <el-dropdown>
            <el-button type="text" :icon="MoreFilled" circle />
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleAccept" :icon="Check">
                  采纳建议
                </el-dropdown-item>
                <el-dropdown-item @click="handleFeedback" :icon="Star">
                  提供反馈
                </el-dropdown-item>
                <el-dropdown-item @click="handleDismiss" :icon="Close">
                  忽略
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>
    </template>

    <div class="recommendation-content">
      <h4 class="recommendation-title">{{ recommendation.title }}</h4>
      
      <p class="recommendation-text">{{ recommendation.content }}</p>
      
      <div v-if="recommendation.reasoning" class="recommendation-reasoning">
        <ChatDotRound class="reasoning-icon" />
        <span class="reasoning-label">分析依据:</span>
        <span class="reasoning-text">{{ recommendation.reasoning }}</span>
      </div>

      <div class="recommendation-meta">
        <span class="created-time">{{ formatDate(recommendation.createdAt) }}</span>
      </div>
    </div>

    <template #footer v-if="!recommendation.accepted">
      <div class="card-actions">
        <el-button 
          size="small"
          @click="handleDismiss"
        >
          忽略
        </el-button>
        <el-button 
          type="primary" 
          size="small"
          @click="handleAccept"
        >
          采纳建议
        </el-button>
      </div>
    </template>

    <!-- 反馈对话框 -->
    <el-dialog
      v-model="showFeedbackDialog"
      title="提供反馈"
      width="400px"
    >
      <div class="feedback-form">
        <div class="feedback-item">
          <label class="feedback-label">评分 (1-5星):</label>
          <el-rate
            v-model="feedbackRating"
            :max="5"
            allow-half
            show-text
            text-template="{value} 星"
          />
        </div>

        <div class="feedback-item">
          <label class="feedback-label">详细反馈:</label>
          <el-input
            v-model="feedbackText"
            type="textarea"
            :rows="4"
            placeholder="请描述您对这个建议的看法..."
            maxlength="500"
            show-word-limit
          />
        </div>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="showFeedbackDialog = false">取消</el-button>
          <el-button type="primary" @click="submitFeedback">提交反馈</el-button>
        </div>
      </template>
    </el-dialog>
  </el-card>
</template>


<style scoped>
.recommendation-card {
  transition: all 0.3s ease;
  border: 1px solid #e4e7ed;
}

.recommendation-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.recommendation-card.accepted {
  background: #f0f9ff;
  border-color: #409eff;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-left {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.category-tag, .priority-tag {
  font-size: 12px;
}

.header-right {
  display: flex;
  align-items: center;
}

.recommendation-content {
  padding: 0;
}

.recommendation-title {
  margin: 0 0 12px 0;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.recommendation-text {
  margin: 0 0 16px 0;
  color: #606266;
  line-height: 1.6;
  font-size: 14px;
}

.recommendation-reasoning {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  background: #f8f9fa;
  padding: 12px;
  border-radius: 6px;
  margin-bottom: 16px;
  border-left: 3px solid #409eff;
}

.reasoning-icon {
  color: #409eff;
  font-size: 16px;
  margin-top: 2px;
  flex-shrink: 0;
}

.reasoning-label {
  font-weight: 500;
  color: #409eff;
  font-size: 12px;
  min-width: fit-content;
}

.reasoning-text {
  color: #606266;
  font-size: 12px;
  line-height: 1.5;
}

.recommendation-meta {
  display: flex;
  justify-content: flex-end;
  align-items: center;
}

.created-time {
  color: #c0c4cc;
  font-size: 12px;
}

.card-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.feedback-form {
  space-y: 20px;
}

.feedback-item {
  margin-bottom: 20px;
}

.feedback-label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #303133;
  font-size: 14px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .header-left {
    width: 100%;
  }
  
  .header-right {
    align-self: flex-end;
  }
  
  .recommendation-title {
    font-size: 14px;
  }
  
  .recommendation-text {
    font-size: 13px;
  }
  
  .reasoning-text {
    font-size: 11px;
  }
  
  .card-actions {
    flex-direction: column;
  }
  
  .card-actions .el-button {
    width: 100%;
  }
}

@media (max-width: 480px) {
  .recommendation-reasoning {
    flex-direction: column;
    gap: 4px;
  }
  
  .reasoning-icon {
    align-self: flex-start;
  }
}
</style>