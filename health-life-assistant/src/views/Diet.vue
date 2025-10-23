<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  Food,
  Plus,
  Edit,
  Delete,
  Clock,
  ScaleToOriginal
} from '@element-plus/icons-vue'
import { useDietStore } from '@/stores/diet'

// 路由
const router = useRouter()

// 使用 Pinia store
const dietStore = useDietStore()
// 状态管理
const showAddDialog = ref(false)
const isEditMode = ref(false)
const editingRecordId = ref<string>('')

// 表单数据
const foodForm = reactive({
  name: '',
  weight: 0,
  calories: 0,
  protein: 0,
  fat: 0,
  carbs: 0,
  mealType: 'breakfast',
  time: '08:00',
  date: new Date().toISOString().split('T')[0]
})

// 餐型选项
const mealTypes = [
  { label: '早餐', value: 'breakfast' },
  { label: '午餐', value: 'lunch' },
  { label: '晚餐', value: 'dinner' },
  { label: '加餐', value: 'snack' }
]

// 预设食品数据（扩充）
const presetFoods = [
  { name: '白米饭', calories: 116, protein: 2.6, fat: 0.3, carbs: 25.9 },
  { name: '糙米饭', calories: 111, protein: 2.6, fat: 0.9, carbs: 23 },
  { name: '馒头', calories: 223, protein: 7.6, fat: 1, carbs: 46.6 },
  { name: '鸡胸肉', calories: 165, protein: 31, fat: 3.6, carbs: 0 },
  { name: '牛里脊', calories: 250, protein: 26, fat: 15, carbs: 0 },
  { name: '三文鱼', calories: 208, protein: 20, fat: 13, carbs: 0 },
  { name: '西兰花', calories: 34, protein: 2.8, fat: 0.4, carbs: 7 },
  { name: '菠菜', calories: 23, protein: 2.9, fat: 0.4, carbs: 3.6 },
  { name: '香蕉', calories: 89, protein: 1.1, fat: 0.3, carbs: 23 },
  { name: '苹果', calories: 52, protein: 0.3, fat: 0.2, carbs: 14 },
  { name: '牛奶', calories: 42, protein: 3.4, fat: 1, carbs: 5 },
  { name: '酸奶', calories: 72, protein: 3.5, fat: 3.5, carbs: 5 },
  { name: '鸡蛋', calories: 155, protein: 13, fat: 11, carbs: 1.1 },
  { name: '燕麦', calories: 379, protein: 13.2, fat: 6.5, carbs: 67.7 }
]

// 常用食品（保存用户自定义）
const customFoods = ref<any[]>([])

function loadCustomFoods() {
  try {
    const raw = localStorage.getItem('custom-foods')
    customFoods.value = raw ? JSON.parse(raw) : []
  } catch {
    customFoods.value = []
  }
}

function saveCustomFood(food: any) {
  const list = [...customFoods.value]
  const exists = list.find((f) => f.name === food.name)
  if (!exists) {
    list.unshift({ name: food.name, calories: food.calories, protein: food.protein, fat: food.fat, carbs: food.carbs })
  } else {
    Object.assign(exists, { calories: food.calories, protein: food.protein, fat: food.fat, carbs: food.carbs })
  }
  customFoods.value = list.slice(0, 30)
  localStorage.setItem('custom-foods', JSON.stringify(customFoods.value))
}

// 列表数据（仅显示今日）
const today = computed(() => new Date().toISOString().split('T')[0])
const foodRecords = computed(() =>
  dietStore.records.filter(r => r.date === today.value)
)

// 添加或更新食品记录
async function addFoodRecord() {
  // 验证表单
  if (!foodForm.name || foodForm.weight <= 0) {
    ElMessage.warning('请填写完整的食品信息')
    return
  }

  if (isEditMode.value) {
    // 编辑模式：更新现有记录
    await dietStore.update(editingRecordId.value, {
      ...foodForm,
      date: foodForm.date || new Date().toISOString().split('T')[0]
    } as any)
    ElMessage.success('更新食品记录成功')
  } else {
    // 新增模式：创建新记录
    await dietStore.add({
      ...foodForm,
      date: new Date().toISOString().split('T')[0]
    } as any)
    ElMessage.success('添加食品记录成功')
    // 保存为常用标签
    saveCustomFood(foodForm)
  }

  // 重置表单和状态
  resetForm()
  showAddDialog.value = false
  isEditMode.value = false
  editingRecordId.value = ''
}

// 删除食品记录
async function deleteFoodRecord(id: string) {
  try {
    await ElMessageBox.confirm('确定要删除这条记录吗？', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await dietStore.remove(id)
    ElMessage.success('删除食品记录成功')
  } catch {
    // 用户取消删除
  }
}

// 编辑食品记录
function editFoodRecord(id: string) {
  const record = dietStore.records.find(r => r.id === id)
  if (record) {
    Object.assign(foodForm, record)
    isEditMode.value = true
    editingRecordId.value = id
    showAddDialog.value = true
    ElMessage.info('编辑食品记录')
  }
}

// 开始新增
function startAddNew() {
  isEditMode.value = false
  editingRecordId.value = ''
  resetForm()
  showAddDialog.value = true
}

// 选择预设食品
function selectPresetFood(food: any) {
  foodForm.name = food.name
  foodForm.calories = food.calories
  foodForm.protein = food.protein
  foodForm.fat = food.fat
  foodForm.carbs = food.carbs
}

function selectCustomFood(food: any) {
  selectPresetFood(food)
}

// 重置表单
function resetForm() {
  Object.assign(foodForm, {
    name: '',
    weight: 0,
    calories: 0,
    protein: 0,
    fat: 0,
    carbs: 0,
    mealType: 'breakfast',
    time: '08:00'
  })
}

// 获取餐型标签
function getMealTypeLabel(value: string) {
  return mealTypes.find(t => t.value === value)?.label || value
}

// 获取餐型颜色
function getMealTypeColor(value: string) {
  const colors: Record<string, string> = {
    breakfast: 'warning',
    lunch: 'success', 
    dinner: 'primary',
    snack: 'info'
  }
  return colors[value] || 'info'
}

// 初始化
onMounted(() => {
  dietStore.loadAll()
  loadCustomFoods()
})
</script>

<template>
  <div class="diet-container">
    <!-- 页面头部 -->
    <el-row :gutter="20" class="mb-20">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div class="card-header">
              <div>
                <h3 class="page-title">饮食记录</h3>
                <p class="page-subtitle">记录每日饮食，追踪营养摄入</p>
              </div>
              <el-button 
                type="primary" 
                :icon="Plus"
                @click="startAddNew"
              >
                添加饮食
              </el-button>
            </div>
          </template>
        </el-card>
      </el-col>
    </el-row>

    <!-- 饮食记录列表 -->
    <el-row :gutter="20">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div class="card-header">
              <Food class="header-icon" />
              <span>今日饮食记录</span>
            </div>
          </template>

          <!-- 记录列表 -->
          <div v-if="foodRecords.length > 0" class="food-records">
            <div 
              v-for="record in foodRecords" 
              :key="record.id"
              class="food-record-item"
            >
              <div class="record-icon">
                <Food />
              </div>
              <div class="record-content">
                <div class="record-name">
                  {{ record.name }}
                  <el-tag 
                    :type="getMealTypeColor(record.mealType)"
                    size="small"
                    class="meal-tag"
                  >
                    {{ getMealTypeLabel(record.mealType) }}
                  </el-tag>
                </div>
                <div class="record-details">
                  {{ record.weight }}g | {{ record.calories }} 卡路里
                </div>
                <div class="record-meta">
                  <Clock class="meta-icon" />
                  {{ record.time }} | {{ record.date }}
                </div>
              </div>
              <div class="record-actions">
                <el-button 
                  type="primary" 
                  :icon="Edit" 
                  circle 
                  size="small"
                  @click="editFoodRecord(record.id)"
                />
                <el-button 
                  type="danger" 
                  :icon="Delete" 
                  circle 
                  size="small"
                  @click="deleteFoodRecord(record.id)"
                />
              </div>
            </div>
          </div>

          <!-- 空状态 -->
          <div v-else class="empty-state">
            <Food class="empty-icon" />
            <h4>暂无饮食记录</h4>
            <p>点击上方按钮添加您的第一条饮食记录</p>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 添加/编辑饮食对话框 -->
    <el-dialog
      v-model="showAddDialog"
      :title="isEditMode ? '编辑饮食记录' : '添加饮食记录'"
      width="500px"
      :before-close="() => { showAddDialog = false; resetForm(); isEditMode = false; editingRecordId = ''; }"
    >
      <!-- 快速选择预设食品 -->
      <div class="preset-foods">
        <h4>快速选择</h4>
        <div class="preset-grid">
          <el-button
            v-for="food in presetFoods"
            :key="food.name"
            size="small"
            @click="selectPresetFood(food)"
            class="preset-btn"
          >
            {{ food.name }}
          </el-button>
        </div>
      </div>

      <div class="preset-foods">
        <h4>常用</h4>
        <div class="preset-grid">
          <el-button
            v-for="food in customFoods"
            :key="'custom-'+food.name"
            size="small"
            @click="selectCustomFood(food)"
            class="preset-btn"
            type="success"
            plain
          >
            {{ food.name }}
          </el-button>
        </div>
      </div>

      <el-divider />

      <!-- 食品表单 -->
      <el-form :model="foodForm" label-width="80px">
        <el-form-item label="食品名称" required>
          <el-input v-model="foodForm.name" placeholder="请输入食品名称" />
        </el-form-item>

        <el-form-item label="重量(g)" required>
          <el-input-number 
            v-model="foodForm.weight" 
            :min="0" 
            :precision="1"
            style="width: 100%"
          />
        </el-form-item>

        <el-row :gutter="10">
          <el-col :span="12">
            <el-form-item label="卡路里">
              <el-input-number 
                v-model="foodForm.calories" 
                :min="0" 
                :precision="1"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="蛋白质(g)">
              <el-input-number 
                v-model="foodForm.protein" 
                :min="0" 
                :precision="1"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="10">
          <el-col :span="12">
            <el-form-item label="脂肪(g)">
              <el-input-number 
                v-model="foodForm.fat" 
                :min="0" 
                :precision="1"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="碳水(g)">
              <el-input-number 
                v-model="foodForm.carbs" 
                :min="0" 
                :precision="1"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="餐型">
          <el-select v-model="foodForm.mealType" style="width: 100%">
            <el-option
              v-for="type in mealTypes"
              :key="type.value"
              :label="type.label"
              :value="type.value"
            />
          </el-select>
        </el-form-item>

        <el-row :gutter="10">
          <el-col :span="12">
            <el-form-item label="时间">
              <el-time-picker
                v-model="foodForm.time"
                format="HH:mm"
                value-format="HH:mm"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="() => { showAddDialog = false; resetForm(); isEditMode = false; editingRecordId = ''; }">
            取消
          </el-button>
          <el-button type="primary" @click="addFoodRecord">
            {{ isEditMode ? '更新' : '添加' }}
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.diet-container {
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

/* 列表容器占位，保留以便后续样式扩展 */

.food-record-item {
  display: flex;
  align-items: center;
  padding: 16px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  margin-bottom: 12px;
  transition: all 0.3s;
}

.food-record-item:hover {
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

.meal-tag {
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

.preset-foods {
  margin-bottom: 20px;
}

.preset-foods h4 {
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
  
  .food-record-item {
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
}
</style>