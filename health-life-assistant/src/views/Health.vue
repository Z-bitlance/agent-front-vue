<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  Monitor,
  Plus,
  Edit,
  Delete,
  Calendar,
  TrendCharts,
  ScaleToOriginal
} from '@element-plus/icons-vue'
import { useHealthStore } from '@/stores/health'

// 路由
const router = useRouter()

// 使用 Pinia store
const healthStore = useHealthStore()
// 状态管理
const showAddDialog = ref(false)
const isEditMode = ref(false)
const editingRecordId = ref<string>('')

// 表单数据
const healthForm = reactive({
  weight: 0 as number,
  height: 0 as number,
  bodyFat: 0 as number,
  muscleMass: 0 as number,
  date: new Date().toISOString().split('T')[0]
})

// 列表数据
const healthRecords = computed(() => healthStore.records)

// BMI 计算
const calculatedBMI = computed(() => {
  if (healthForm.weight > 0 && healthForm.height > 0) {
    const heightInMeters = healthForm.height / 100
    return (healthForm.weight / (heightInMeters * heightInMeters)).toFixed(1)
  }
  return '0.0'
})

// BMI 状态
const bmiStatus = computed(() => {
  const bmi = parseFloat(calculatedBMI.value)
  if (bmi < 18.5) return { text: '偏瘦', color: 'info' }
  if (bmi < 24) return { text: '正常', color: 'success' }
  if (bmi < 28) return { text: '超重', color: 'warning' }
  return { text: '肥胖', color: 'danger' }
})

// 添加健康记录
async function addHealthRecord() {
  if (healthForm.weight <= 0 || healthForm.height <= 0) {
    ElMessage.warning('请填写完整的健康数据')
    return
  }

  if (isEditMode.value) {
    // 编辑模式：更新现有记录
    await healthStore.update(editingRecordId.value, {
      ...healthForm,
      bmi: parseFloat(calculatedBMI.value)
    } as any)
    ElMessage.success('更新健康记录成功')
  } else {
    // 新增模式：创建新记录
    await healthStore.add({
      ...healthForm
    } as any)
    ElMessage.success('添加健康记录成功')
  }

  // 重置表单和状态
  resetForm()
  showAddDialog.value = false
  isEditMode.value = false
  editingRecordId.value = ''
}

// 删除健康记录
async function deleteHealthRecord(id: string) {
  try {
    await ElMessageBox.confirm('确定要删除这条记录吗？', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await healthStore.remove(id)
    ElMessage.success('删除健康记录成功')
  } catch {
    // 用户取消删除
  }
}

// 编辑健康记录
function editHealthRecord(id: string) {
  const record = healthStore.records.find(r => r.id === id)
  if (record) {
    Object.assign(healthForm, record)
    isEditMode.value = true
    editingRecordId.value = id
    showAddDialog.value = true
    ElMessage.info('编辑健康记录')
  }
}

// 开始新增
function startAddNew() {
  isEditMode.value = false
  editingRecordId.value = ''
  resetForm()
  showAddDialog.value = true
}

// 重置表单
function resetForm() {
  Object.assign(healthForm, {
    weight: 0,
    height: 0,
    bodyFat: 0,
    muscleMass: 0,
    date: new Date().toISOString().split('T')[0]
  })
}

// 获取BMI等级颜色
function getBMILevelColor(bmi: number) {
  if (bmi < 18.5) return 'info'
  if (bmi < 24) return 'success'
  if (bmi < 28) return 'warning'
  return 'danger'
}

// 计算统计数据
const healthStats = computed(() => {
  if (!healthStore.summary.latest) return null
  const latest = healthStore.summary.latest
  const weightChange = healthStore.summary.weightChange?.toFixed ? (healthStore.summary.weightChange as number).toFixed(1) : (healthStore.summary.weightChange ?? 0)
  const bmiChange = healthStore.summary.bmiChange?.toFixed ? (healthStore.summary.bmiChange as number).toFixed(1) : (healthStore.summary.bmiChange ?? 0)
  return { latest, weightChange, bmiChange }
})

// 初始化
onMounted(() => {
  healthStore.loadAll()
})
</script>

<template>
  <div class="health-container">
    <!-- 页面头部 -->
    <el-row :gutter="20" class="mb-20">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div class="card-header">
              <div>
                <h3 class="page-title">健康数据</h3>
                <p class="page-subtitle">记录身体指标，监控健康状况</p>
              </div>
              <el-button 
                type="primary" 
                :icon="Plus"
                @click="startAddNew"
              >
                记录数据
              </el-button>
            </div>
          </template>
        </el-card>
      </el-col>
    </el-row>

    <!-- 健康统计 -->
    <el-row :gutter="20" class="mb-20" v-if="healthStats">
      <el-col :xs="24" :sm="8">
        <el-card class="stat-card stat-blue">
          <div class="stat-content">
            <ScaleToOriginal class="stat-icon" />
            <div class="stat-info">
              <div class="stat-value">{{ healthStats.latest.weight }}kg</div>
              <div class="stat-label">
                当前体重 
                <span class="stat-change" :class="{ 'positive': Number(healthStats.weightChange) > 0, 'negative': Number(healthStats.weightChange) < 0 }">
                  ({{ Number(healthStats.weightChange) > 0 ? '+' : '' }}{{ healthStats.weightChange }})
                </span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="8">
        <el-card class="stat-card stat-green">
          <div class="stat-content">
            <TrendCharts class="stat-icon" />
            <div class="stat-info">
              <div class="stat-value">{{ healthStats.latest.bmi }}</div>
              <div class="stat-label">
                BMI指数
                <span class="stat-change" :class="{ 'positive': Number(healthStats.bmiChange) > 0, 'negative': Number(healthStats.bmiChange) < 0 }">
                  ({{ Number(healthStats.bmiChange) > 0 ? '+' : '' }}{{ healthStats.bmiChange }})
                </span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="8">
        <el-card class="stat-card stat-orange">
          <div class="stat-content">
            <Monitor class="stat-icon" />
            <div class="stat-info">
              <div class="stat-value">{{ healthStats.latest.bodyFat }}%</div>
              <div class="stat-label">体脂率</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 健康记录列表 -->
    <el-row :gutter="20">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div class="card-header">
              <Monitor class="header-icon" />
              <span>健康记录</span>
            </div>
          </template>

          <!-- 记录列表 -->
          <div v-if="healthRecords.length > 0" class="health-records">
            <div 
              v-for="record in healthRecords" 
              :key="record.id"
              class="health-record-item"
            >
              <div class="record-icon">
                <Monitor />
              </div>
              <div class="record-content">
                <div class="record-name">
                  健康记录
                  <el-tag 
                    :type="getBMILevelColor(record.bmi)"
                    size="small"
                    class="bmi-tag"
                  >
                    BMI {{ record.bmi }}
                  </el-tag>
                </div>
                <div class="record-details">
                  体重: {{ record.weight }}kg | 身高: {{ record.height }}cm
                </div>
                <div class="record-meta">
                  体脂率: {{ record.bodyFat }}% | 肌肉量: {{ record.muscleMass }}kg
                </div>
                <div class="record-date">
                  <Calendar class="meta-icon" />
                  {{ record.date }}
                </div>
              </div>
              <div class="record-actions">
                <el-button 
                  type="primary" 
                  :icon="Edit" 
                  circle 
                  size="small"
                  @click="editHealthRecord(record.id)"
                />
                <el-button 
                  type="danger" 
                  :icon="Delete" 
                  circle 
                  size="small"
                  @click="deleteHealthRecord(record.id)"
                />
              </div>
            </div>
          </div>

          <!-- 空状态 -->
          <div v-else class="empty-state">
            <Monitor class="empty-icon" />
            <h4>暂无健康记录</h4>
            <p>点击上方按钮记录您的第一条健康数据</p>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 添加/编辑健康数据对话框 -->
    <el-dialog
      v-model="showAddDialog"
      :title="isEditMode ? '编辑健康数据' : '记录健康数据'"
      width="500px"
      :before-close="() => { showAddDialog = false; resetForm(); isEditMode = false; editingRecordId = ''; }"
    >
      <!-- 健康表单 -->
      <el-form :model="healthForm" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="体重(kg)" required>
              <el-input-number 
                v-model="healthForm.weight" 
                :min="0" 
                :precision="1"
                :step="0.1"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="身高(cm)" required>
              <el-input-number 
                v-model="healthForm.height" 
                :min="0" 
                :precision="0"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="体脂率(%)">
              <el-input-number 
                v-model="healthForm.bodyFat" 
                :min="0" 
                :max="50"
                :precision="1"
                :step="0.1"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="肌肉量(kg)">
              <el-input-number 
                v-model="healthForm.muscleMass" 
                :min="0" 
                :precision="1"
                :step="0.1"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="记录日期">
          <el-date-picker
            v-model="healthForm.date"
            type="date"
            placeholder="选择日期"
            value-format="YYYY-MM-DD"
            style="width: 100%"
          />
        </el-form-item>

        <!-- BMI计算结果 -->
        <el-form-item label="BMI指数">
          <div class="bmi-result">
            <span class="bmi-value">{{ calculatedBMI }}</span>
            <el-tag :type="bmiStatus.color" class="bmi-status">
              {{ bmiStatus.text }}
            </el-tag>
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="() => { showAddDialog = false; resetForm(); isEditMode = false; editingRecordId = ''; }">
            取消
          </el-button>
          <el-button type="primary" @click="addHealthRecord">
            {{ isEditMode ? '更新' : '记录' }}
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.health-container {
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
}

.page-subtitle {
  margin: 0;
  color: #909399;
  font-size: 14px;
}

.header-icon {
  margin-right: 8px;
  font-size: 18px;
}

.stat-card {
  border: none;
  overflow: hidden;
}

.stat-blue {
  background: linear-gradient(135deg, #409eff, #66b1ff);
  color: white;
}

.stat-green {
  background: linear-gradient(135deg, #67c23a, #85ce61);
  color: white;
}

.stat-orange {
  background: linear-gradient(135deg, #e6a23c, #f2b95b);
  color: white;
}

.stat-content {
  display: flex;
  align-items: center;
  padding: 20px;
}

.stat-icon {
  font-size: 32px;
  margin-right: 16px;
  opacity: 0.9;
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 24px;
  font-weight: 600;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 14px;
  opacity: 0.9;
}

.stat-change {
  font-size: 12px;
  margin-left: 4px;
}

.stat-change.positive {
  color: #f56c6c;
}

.stat-change.negative {
  color: #67c23a;
}

/* 列表容器占位，保留以便后续样式扩展 */

.health-record-item {
  display: flex;
  align-items: center;
  padding: 16px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  margin-bottom: 12px;
  transition: all 0.3s;
}

.health-record-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.record-icon {
  width: 40px;
  height: 40px;
  background: #f0f9ff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
  color: #409eff;
  font-size: 18px;
}

.record-content {
  flex: 1;
}

.record-name {
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 4px;
  display: flex;
  align-items: center;
}

.bmi-tag {
  margin-left: 8px;
}

.record-details {
  color: #606266;
  font-size: 14px;
  margin-bottom: 4px;
}

.record-meta {
  color: #909399;
  font-size: 12px;
  margin-bottom: 4px;
}

.record-date {
  color: #909399;
  font-size: 12px;
  display: flex;
  align-items: center;
}

.meta-icon {
  margin-right: 4px;
  font-size: 12px;
}

.record-actions {
  display: flex;
  gap: 8px;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #909399;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-state h4 {
  margin: 0 0 8px 0;
  font-size: 18px;
}

.empty-state p {
  margin: 0;
  font-size: 14px;
}

.bmi-result {
  display: flex;
  align-items: center;
  gap: 12px;
}

.bmi-value {
  font-size: 18px;
  font-weight: 600;
  color: #409eff;
}

.bmi-status {
  font-size: 12px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  
  .health-record-item {
    padding: 12px;
  }
  
  .record-icon {
    width: 32px;
    height: 32px;
    margin-right: 12px;
    font-size: 16px;
  }
  
  .record-name {
    font-size: 14px;
  }
  
  .stat-content {
    padding: 16px;
  }
  
  .stat-icon {
    font-size: 24px;
    margin-right: 12px;
  }
  
  .stat-value {
    font-size: 20px;
  }
}

@media (max-width: 480px) {
  .page-title {
    font-size: 20px;
  }
  
  .record-actions {
    flex-direction: column;
    gap: 4px;
  }
  
  .bmi-result {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
}
</style>