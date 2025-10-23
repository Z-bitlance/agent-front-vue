<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  Trophy,
  Plus,
  Edit,
  Delete,
  Timer,
  Calendar,
  Lightning
} from '@element-plus/icons-vue'
import { useExerciseStore } from '@/stores/exercise'
import { useHealthStore } from '@/stores/health'

// 路由
const router = useRouter()

// 使用 Pinia store
const exerciseStore = useExerciseStore()
const healthStore = useHealthStore()
// 状态管理
const showAddDialog = ref(false)
const isEditMode = ref(false)
const editingRecordId = ref<string>('')

// 表单数据
const exerciseForm = reactive({
  name: '',
  type: 'cardio',
  duration: 0,
  calories: 0,
  intensity: 'medium'
})

// 运动类型选项
const exerciseTypes = [
  { label: '有氧运动', value: 'cardio' },
  { label: '力量训练', value: 'strength' },
  { label: '瑜伽', value: 'yoga' },
  { label: '球类运动', value: 'ball' },
  { label: '其他', value: 'other' }
]

// 强度选项
const intensityOptions = [
  { label: '低强度', value: 'low' },
  { label: '中强度', value: 'medium' },
  { label: '高强度', value: 'high' }
]

// 预设运动数据（扩充，附带MET值）
const presetExercises = [
  { name: '跑步(中速)', type: 'cardio', met: 9.8 },
  { name: '跑步(慢速)', type: 'cardio', met: 7.0 },
  { name: '骑行(中速)', type: 'cardio', met: 8.0 },
  { name: '骑行(轻松)', type: 'cardio', met: 5.5 },
  { name: '游泳(自由泳)', type: 'cardio', met: 8.0 },
  { name: '游泳(蛙泳)', type: 'cardio', met: 10.0 },
  { name: '健步走', type: 'cardio', met: 3.8 },
  { name: '跳绳', type: 'cardio', met: 12.0 },
  { name: '举重(一般)', type: 'strength', met: 6.0 },
  { name: '深蹲训练', type: 'strength', met: 5.5 },
  { name: '瑜伽', type: 'yoga', met: 3.0 },
  { name: '普拉提', type: 'yoga', met: 3.5 },
  { name: '篮球', type: 'ball', met: 8.0 },
  { name: '足球', type: 'ball', met: 7.0 },
  { name: '羽毛球', type: 'ball', met: 6.0 }
]

// 常用运动（保存用户自定义）
const customExercises = ref<any[]>([])

function loadCustomExercises() {
  try {
    const raw = localStorage.getItem('custom-exercises')
    customExercises.value = raw ? JSON.parse(raw) : []
  } catch {
    customExercises.value = []
  }
}

function saveCustomExercise(ex: any) {
  const list = [...customExercises.value]
  const exists = list.find((f) => f.name === ex.name)
  if (!exists) {
    list.unshift({ name: ex.name, type: ex.type })
  } else {
    Object.assign(exists, { type: ex.type })
  }
  customExercises.value = list.slice(0, 30)
  localStorage.setItem('custom-exercises', JSON.stringify(customExercises.value))
}

// 基于用户体征与时长的卡路里计算（MET公式）
function getUserMetrics() {
  const last = healthStore.records[0]
  const weight = (last as any)?.weight ?? 80
  return { weight }
}

function inferMetByName(name: string, type: string) {
  const found = presetExercises.find(e => e.name === name)
  if (found) return found.met
  const typeDefault: Record<string, number> = {
    cardio: 6.0, strength: 5.0, yoga: 3.0, ball: 6.0, other: 4.0
  }
  return typeDefault[type] || 4.0
}

function intensityMultiplier(value: string) {
  const map: Record<string, number> = { low: 0.85, medium: 1, high: 1.2 }
  return map[value] || 1
}

function computeCalories() {
  const { weight } = getUserMetrics()
  const met = inferMetByName(exerciseForm.name, exerciseForm.type) * intensityMultiplier(exerciseForm.intensity)
  const duration = Math.max(0, Number(exerciseForm.duration) || 0)
  const calories = Math.round((met * 3.5 * weight / 200) * duration)
  exerciseForm.calories = calories
}

// 列表数据（仅今日）
const today = computed(() => new Date().toISOString().split('T')[0])
const exerciseRecords = computed(() =>
  exerciseStore.records.filter(r => r.date === today.value)
)

// 添加或更新运动记录
async function addExerciseRecord() {
  if (!exerciseForm.name || exerciseForm.duration <= 0) {
    ElMessage.warning('请填写完整的运动信息')
    return
  }

  if (isEditMode.value) {
    // 编辑模式：更新现有记录
    await exerciseStore.updateRecord(editingRecordId.value, {
      ...exerciseForm,
      completed: true
    } as any)
    ElMessage.success('更新运动记录成功')
  } else {
    // 新增模式：创建新记录
    await exerciseStore.addRecord({
      ...exerciseForm,
      date: new Date().toISOString().split('T')[0],
      completed: true
    } as any)
    ElMessage.success('添加运动记录成功')
    // 保存为常用
    saveCustomExercise(exerciseForm)
  }

  // 重置表单和状态
  resetForm()
  showAddDialog.value = false
  isEditMode.value = false
  editingRecordId.value = ''
}

// 删除运动记录
async function deleteExerciseRecord(id: string) {
  try {
    await ElMessageBox.confirm('确定要删除这条记录吗？', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await exerciseStore.removeRecord(id)
    ElMessage.success('删除运动记录成功')
  } catch {
    // 用户取消删除
  }
}

// 编辑运动记录
function editExerciseRecord(id: string) {
  const record = exerciseStore.records.find(r => r.id === id)
  if (record) {
    Object.assign(exerciseForm, record)
    isEditMode.value = true
    editingRecordId.value = id
    showAddDialog.value = true
    ElMessage.info('编辑运动记录')
  }
}

// 开始新增
function startAddNew() {
  isEditMode.value = false
  editingRecordId.value = ''
  resetForm()
  showAddDialog.value = true
}

// 选择预设运动
function selectPresetExercise(exercise: any) {
  exerciseForm.name = exercise.name
  exerciseForm.type = exercise.type
  computeCalories()
}

// 重置表单
function resetForm() {
  Object.assign(exerciseForm, {
    name: '',
    type: 'cardio',
    duration: 0,
    calories: 0,
    intensity: 'medium'
  })
}

// 获取运动类型标签
function getExerciseTypeLabel(value: string) {
  return exerciseTypes.find(t => t.value === value)?.label || value
}

// 获取强度标签
function getIntensityLabel(value: string) {
  return intensityOptions.find(t => t.value === value)?.label || value
}

// 获取运动类型颜色
function getExerciseTypeColor(value: string) {
  const colors: Record<string, string> = {
    cardio: 'danger',
    strength: 'warning',
    yoga: 'success',
    ball: 'primary',
    other: 'info'
  }
  return colors[value] || 'info'
}

// 获取强度颜色
function getIntensityColor(value: string) {
  const colors: Record<string, string> = {
    low: 'success',
    medium: 'warning', 
    high: 'danger'
  }
  return colors[value] || 'info'
}

// 今日统计
const todayStats = computed(() => {
  const todayRecords = exerciseRecords.value
  return {
    totalDuration: todayRecords.reduce((sum, r) => sum + r.duration, 0),
    totalCalories: todayRecords.reduce((sum, r) => sum + r.calories, 0),
    exerciseCount: todayRecords.length
  }
})

// 初始化
onMounted(() => {
  exerciseStore.loadAll()
  healthStore.loadAll()
  loadCustomExercises()
})

import { watch } from 'vue'
watch(() => [exerciseForm.name, exerciseForm.type, exerciseForm.intensity, exerciseForm.duration], computeCalories, { deep: true })
</script>

<template>
  <div class="exercise-container">
    <!-- 页面头部 -->
    <el-row :gutter="20" class="mb-20">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div class="card-header">
              <div>
                <h3 class="page-title">运动管理</h3>
                <p class="page-subtitle">记录运动数据，提升身体素质</p>
              </div>
              <el-button 
                type="primary" 
                :icon="Plus"
                @click="startAddNew"
              >
                开始运动
              </el-button>
            </div>
          </template>
        </el-card>
      </el-col>
    </el-row>

    <!-- 今日统计 -->
    <el-row :gutter="20" class="mb-20">
      <el-col :xs="24" :sm="8">
        <el-card class="stat-card stat-green">
          <div class="stat-content">
            <Timer class="stat-icon" />
            <div class="stat-info">
              <div class="stat-value">{{ todayStats.totalDuration }}</div>
              <div class="stat-label">总时长(分钟)</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="8">
        <el-card class="stat-card stat-orange">
          <div class="stat-content">
            <Lightning class="stat-icon" />
            <div class="stat-info">
              <div class="stat-value">{{ todayStats.totalCalories }}</div>
              <div class="stat-label">消耗卡路里</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="8">
        <el-card class="stat-card stat-blue">
          <div class="stat-content">
            <Calendar class="stat-icon" />
            <div class="stat-info">
              <div class="stat-value">{{ todayStats.exerciseCount }}</div>
              <div class="stat-label">运动次数</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 运动记录列表 -->
    <el-row :gutter="20">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div class="card-header">
              <Trophy class="header-icon" />
              <span>运动记录</span>
            </div>
          </template>

          <!-- 记录列表 -->
          <div v-if="exerciseRecords.length > 0" class="exercise-records">
            <div 
              v-for="record in exerciseRecords" 
              :key="record.id"
              class="exercise-record-item"
            >
              <div class="record-icon">
                <Trophy />
              </div>
              <div class="record-content">
                <div class="record-name">
                  {{ record.name }}
                  <el-tag 
                    :type="getExerciseTypeColor(record.type)"
                    size="small"
                    class="type-tag"
                  >
                    {{ getExerciseTypeLabel(record.type) }}
                  </el-tag>
                  <el-tag 
                    :type="getIntensityColor(record.intensity)"
                    size="small"
                    class="intensity-tag"
                  >
                    {{ getIntensityLabel(record.intensity) }}
                  </el-tag>
                </div>
                <div class="record-details">
                  {{ record.duration }}分钟 | {{ record.calories }} 卡路里
                </div>
                <div class="record-meta">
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
                  @click="editExerciseRecord(record.id)"
                />
                <el-button 
                  type="danger" 
                  :icon="Delete" 
                  circle 
                  size="small"
                  @click="deleteExerciseRecord(record.id)"
                />
              </div>
            </div>
          </div>

          <!-- 空状态 -->
          <div v-else class="empty-state">
            <Trophy class="empty-icon" />
            <h4>暂无运动记录</h4>
            <p>点击上方按钮开始您的第一次运动</p>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 添加/编辑运动对话框 -->
    <el-dialog
      v-model="showAddDialog"
      :title="isEditMode ? '编辑运动记录' : '添加运动记录'"
      width="500px"
      :before-close="() => { showAddDialog = false; resetForm(); isEditMode = false; editingRecordId = ''; }"
    >
      <!-- 快速选择预设运动 -->
      <div class="preset-exercises">
        <h4>快速选择</h4>
        <div class="preset-grid">
          <el-button
            v-for="exercise in presetExercises"
            :key="exercise.name"
            size="small"
            @click="selectPresetExercise(exercise)"
            class="preset-btn"
          >
            {{ exercise.name }}
          </el-button>
        </div>
      </div>

      <div class="preset-exercises">
        <h4>常用</h4>
        <div class="preset-grid">
          <el-button
            v-for="exercise in customExercises"
            :key="'custom-'+exercise.name"
            size="small"
            @click="selectPresetExercise(exercise)"
            class="preset-btn"
            type="success"
            plain
          >
            {{ exercise.name }}
          </el-button>
        </div>
      </div>

      <el-divider />

      <!-- 运动表单 -->
      <el-form :model="exerciseForm" label-width="80px">
        <el-form-item label="运动名称" required>
          <el-input v-model="exerciseForm.name" placeholder="请输入运动名称" />
        </el-form-item>

        <el-form-item label="运动类型">
          <el-select v-model="exerciseForm.type" style="width: 100%">
            <el-option
              v-for="type in exerciseTypes"
              :key="type.value"
              :label="type.label"
              :value="type.value"
            />
          </el-select>
        </el-form-item>

        <el-row :gutter="10">
          <el-col :span="12">
            <el-form-item label="时长(分钟)" required>
              <el-input-number 
                v-model="exerciseForm.duration" 
                :min="0" 
                :precision="0"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="消耗卡路里">
              <el-input-number 
                v-model="exerciseForm.calories" 
                :min="0" 
                :precision="0"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="运动强度">
          <el-select v-model="exerciseForm.intensity" style="width: 100%">
            <el-option
              v-for="intensity in intensityOptions"
              :key="intensity.value"
              :label="intensity.label"
              :value="intensity.value"
            />
          </el-select>
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="() => { showAddDialog = false; resetForm(); isEditMode = false; editingRecordId = ''; }">
            取消
          </el-button>
          <el-button type="primary" @click="addExerciseRecord">
            {{ isEditMode ? '更新' : '添加' }}
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.exercise-container {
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

.stat-green {
  background: linear-gradient(135deg, #67c23a, #85ce61);
  color: white;
}

.stat-orange {
  background: linear-gradient(135deg, #e6a23c, #f2b95b);
  color: white;
}

.stat-blue {
  background: linear-gradient(135deg, #409eff, #66b1ff);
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

/* 列表容器占位，保留以便后续样式扩展 */

.exercise-record-item {
  display: flex;
  align-items: center;
  padding: 16px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  margin-bottom: 12px;
  transition: all 0.3s;
}

.exercise-record-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.record-icon {
  width: 40px;
  height: 40px;
  background: #fff7e6;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
  color: #e6a23c;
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
  flex-wrap: wrap;
  gap: 8px;
}

.type-tag, .intensity-tag {
  margin-left: 0;
}

.record-details {
  color: #606266;
  font-size: 14px;
  margin-bottom: 4px;
}

.record-meta {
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

.preset-exercises {
  margin-bottom: 20px;
}

.preset-exercises h4 {
  margin: 0 0 12px 0;
  font-size: 16px;
}

.preset-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  gap: 8px;
}

.preset-btn {
  width: 100%;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  
  .exercise-record-item {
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
  
  .preset-grid {
    grid-template-columns: repeat(auto-fill, minmax(60px, 1fr));
    gap: 6px;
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
  
  .record-name {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }
}
</style>