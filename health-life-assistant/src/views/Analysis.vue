<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import PieChart from '@/components/charts/PieChart.vue'
import LineChart from '@/components/charts/LineChart.vue'
import BarChart from '@/components/charts/BarChart.vue'
import { 
  DataAnalysis,
  TrendCharts,
  PieChart as PieChartIcon,
  Histogram as BarChartIcon,
  Refresh
} from '@element-plus/icons-vue'
import { useDietStore } from '@/stores/diet'
import { useExerciseStore } from '@/stores/exercise'
import { useHealthStore } from '@/stores/health'

// stores
const dietStore = useDietStore()
const exerciseStore = useExerciseStore()
const healthStore = useHealthStore()

const selectedTimeRange = ref('week')
const timeRangeOptions = [
  { label: '本周', value: 'week' },
  { label: '本月', value: 'month' },
  { label: '本年', value: 'year' }
]

// 图表数据（使用computed动态生成）
const nutritionChartData = computed(() => {
  // 统计最近7天三大营养素总量
  const end = new Date().toISOString().split('T')[0]
  const start = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  const recent = dietStore.records.filter(r => r.date >= start && r.date <= end)
  let protein = 0, fat = 0, carbs = 0
  recent.forEach(r => {
    const ratio = (r as any).weight / 100
    protein += (r as any).protein * ratio
    fat += (r as any).fat * ratio
    carbs += (r as any).carbs * ratio
  })
  return {
    labels: ['蛋白质', '脂肪', '碳水化合物'],
    datasets: [{
      data: [Math.round(protein), Math.round(fat), Math.round(carbs)],
      backgroundColor: ['#4CAF50', '#FF9800', '#2196F3'],
      borderWidth: 0
    }]
  }
})

const weightTrendData = computed(() => {
  // 取最近30天体重
  const dates = [...healthStore.records]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30)
  return {
    labels: dates.map(d => d.date),
    datasets: [{
      label: '体重 (kg)',
      data: dates.map(d => d.weight),
      borderColor: '#4CAF50',
      backgroundColor: 'rgba(76, 175, 80, 0.1)',
      fill: true,
      tension: 0.3
    }]
  }
})

const exerciseTrendData = computed(() => {
  // 最近7天运动时长
  const end = new Date().toISOString().split('T')[0]
  const start = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  const recent = exerciseStore.records.filter(r => r.date >= start && r.date <= end && r.completed)
  const byDate: Record<string, number> = {}
  for (let i = 0; i < 7; i++) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    byDate[d] = 0
  }
  recent.forEach(r => { byDate[r.date] = (byDate[r.date] || 0) + r.duration })
  const labels = Object.keys(byDate).sort()
  return {
    labels,
    datasets: [{
      label: '运动时长 (分钟)',
      data: labels.map(d => byDate[d]),
      backgroundColor: '#FF9800'
    }]
  }
})

// 图表选项
const chartOptions = {
  pie: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const
      }
    }
  },
  line: {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: {
        beginAtZero: false
      }
    },
    plugins: {
      legend: {
        position: 'top' as const
      }
    }
  },
  bar: {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: {
        beginAtZero: true
      }
    },
    plugins: {
      legend: {
        position: 'top' as const
      }
    }
  }
}

async function loadAnalysisData() {
  await Promise.all([
    dietStore.loadAll(),
    exerciseStore.loadAll(),
    healthStore.loadAll()
  ])
}

async function refreshAnalysis() {
  await loadAnalysisData()
}

// 计算统计数据
const stats = computed(() => {
  const end = new Date().toISOString().split('T')[0]
  const start = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  const recentFood = dietStore.records.filter(r => r.date >= start && r.date <= end)
  const recentExercise = exerciseStore.records.filter(r => r.date >= start && r.date <= end && r.completed)
  if (recentFood.length === 0 && recentExercise.length === 0) return {}
  const daySet = new Set(recentExercise.map(r => r.date))
  // 简化热量估算：按记录提供的卡路里字段，乘以重量比例
  const caloriesPerDay: Record<string, number> = {}
  recentFood.forEach(r => {
    const ratio = (r as any).weight / 100
    caloriesPerDay[r.date] = (caloriesPerDay[r.date] || 0) + ((r as any).calories * ratio)
  })
  const caloriesList = Object.values(caloriesPerDay)
  const avgCalories = caloriesList.length > 0 ? caloriesList.reduce((a, b) => a + b, 0) / caloriesList.length : 0
  const totalExerciseTime = recentExercise.reduce((sum, item) => sum + item.duration, 0)
  const totalExerciseCalories = recentExercise.reduce((sum, item) => sum + item.calories, 0)
  return {
    avgCalories: Math.round(avgCalories),
    totalExerciseTime,
    totalExerciseCalories,
    exerciseDays: daySet.size
  }
})

// 初始化
onMounted(() => {
  loadAnalysisData()
})
</script>

<template>
  <div class="analysis-container">
    <!-- 页面头部 -->
    <el-row :gutter="20" class="mb-20">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div class="card-header">
              <div>
                <h3 class="page-title">
                  <DataAnalysis class="title-icon" />
                  数据分析
                </h3>
                <p class="page-subtitle">可视化分析您的健康数据和趋势</p>
              </div>
              <div style="display: flex; gap: 8px; align-items: center;">
                <el-select
                  v-model="selectedTimeRange"
                  placeholder="选择时间范围"
                  style="width: 120px"
                >
                  <el-option
                    v-for="option in timeRangeOptions"
                    :key="option.value"
                    :label="option.label"
                    :value="option.value"
                  />
                </el-select>
                <el-button :icon="Refresh" circle @click="refreshAnalysis" />
              </div>
            </div>
          </template>
        </el-card>
      </el-col>
    </el-row>

    <!-- 统计概览 -->
    <el-row :gutter="20" class="mb-20">
      <el-col :xs="24" :sm="6">
        <el-card class="stat-card stat-green">
          <div class="stat-content">
            <div class="stat-icon-container">
              🍎
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.avgCalories || 0 }}</div>
              <div class="stat-label">平均每日卡路里</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="6">
        <el-card class="stat-card stat-orange">
          <div class="stat-content">
            <div class="stat-icon-container">
              ⏱️
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.totalExerciseTime || 0 }}</div>
              <div class="stat-label">总运动时长 (分钟)</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="6">
        <el-card class="stat-card stat-blue">
          <div class="stat-content">
            <div class="stat-icon-container">
              🔥
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.totalExerciseCalories || 0 }}</div>
              <div class="stat-label">总消耗卡路里</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="6">
        <el-card class="stat-card stat-purple">
          <div class="stat-content">
            <div class="stat-icon-container">
              📅
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.exerciseDays || 0 }}</div>
              <div class="stat-label">运动天数</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="20" class="mb-20">
      <!-- 营养构成饼图 -->
      <el-col :xs="24" :md="12">
        <el-card>
          <template #header>
            <div class="chart-header">
              <PieChartIcon class="chart-icon" />
              <span>营养构成分析</span>
            </div>
          </template>
          <div class="chart-container">
            <PieChart 
              :data="nutritionChartData" 
              :options="chartOptions.pie"
              :height="300"
            />
          </div>
        </el-card>
      </el-col>

      <!-- 体重趋势图 -->
      <el-col :xs="24" :md="12">
        <el-card>
          <template #header>
            <div class="chart-header">
              <TrendCharts class="chart-icon" />
              <span>体重变化趋势</span>
            </div>
          </template>
          <div class="chart-container">
            <LineChart 
              :data="weightTrendData" 
              :options="chartOptions.line"
              :height="300"
            />
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 运动频率柱状图 -->
    <el-row :gutter="20" class="mb-20">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div class="chart-header">
              <BarChartIcon class="chart-icon" />
              <span>运动频率分析</span>
            </div>
          </template>
          <div class="chart-container">
            <BarChart 
              :data="exerciseTrendData" 
              :options="chartOptions.bar"
              :height="300"
            />
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 健康洞察 -->
    <el-row :gutter="20">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div class="chart-header">
              <DataAnalysis class="chart-icon" />
              <span>健康洞察</span>
            </div>
          </template>

          <div class="insights-list">
            <div class="insight-item">
              <div class="insight-icon success">
                📈
              </div>
              <div class="insight-content">
                <h4>体重稳步下降</h4>
                <p>过去四周体重平均下降0.5kg/周，保持良好的减重节奏</p>
              </div>
            </div>

            <div class="insight-item">
              <div class="insight-icon warning">
                🍖
              </div>
              <div class="insight-content">
                <h4>蛋白质摄入不足</h4>
                <p>每日平均蛋白质摄入量为85g，建议增加到100-120g</p>
              </div>
            </div>

            <div class="insight-item">
              <div class="insight-icon info">
                💪
              </div>
              <div class="insight-content">
                <h4>运动强度可提升</h4>
                <p>建议增加有氧运动时间，或尝试更高强度的训练</p>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.analysis-container {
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

.stat-purple {
  background: linear-gradient(135deg, #9c27b0, #ba68c8);
  color: white;
}

.stat-content {
  display: flex;
  align-items: center;
  padding: 20px;
}

.stat-icon-container {
  font-size: 32px;
  margin-right: 16px;
  opacity: 0.9;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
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

.chart-header {
  display: flex;
  align-items: center;
  font-weight: 500;
}

.chart-icon {
  margin-right: 8px;
  font-size: 18px;
}

.chart-container {
  height: 300px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 洞察列表容器占位，保留以便后续样式扩展 */

.insight-item {
  display: flex;
  align-items: flex-start;
  padding: 16px;
  border-left: 4px solid #e4e7ed;
  background: #fafafa;
  margin-bottom: 16px;
  border-radius: 0 8px 8px 0;
}

.insight-icon {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
  font-size: 20px;
  flex-shrink: 0;
}

.insight-icon.success {
  background: #f0f9ff;
  border-left-color: #67c23a;
}

.insight-icon.warning {
  background: #fef7f0;
  border-left-color: #e6a23c;
}

.insight-icon.info {
  background: #f0f9ff;
  border-left-color: #409eff;
}

.insight-content h4 {
  margin: 0 0 8px 0;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.insight-content p {
  margin: 0;
  font-size: 14px;
  color: #606266;
  line-height: 1.5;
}

/* 响应式设计 */
@media (max-width: 992px) {
  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
}

@media (max-width: 768px) {
  .page-title {
    font-size: 20px;
  }
  
  .stat-content {
    padding: 16px;
  }
  
  .stat-icon-container {
    font-size: 24px;
    width: 36px;
    height: 36px;
    margin-right: 12px;
  }
  
  .stat-value {
    font-size: 20px;
  }
  
  .insight-item {
    padding: 12px;
  }
  
  .insight-icon {
    width: 32px;
    height: 32px;
    font-size: 16px;
    margin-right: 12px;
  }
}

@media (max-width: 480px) {
  .chart-container {
    height: 250px;
  }
  
  .insight-content h4 {
    font-size: 14px;
  }
  
  .insight-content p {
    font-size: 12px;
  }
}
</style>