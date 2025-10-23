<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  icon: string
  value: string | number
  label: string
  subtitle?: string
  color?: string
  iconSize?: string
  valueSize?: 'sm' | 'md' | 'lg'
}

const props = withDefaults(defineProps<Props>(), {
  subtitle: '',
  color: 'primary',
  iconSize: '2rem',
  valueSize: 'md'
})

const cardClass = computed(() => {
  return `stat-card stat-${props.color}`
})

const iconClass = computed(() => {
  return `stat-icon icon-${props.color}`
})

const valueClass = computed(() => {
  const sizeMap = {
    sm: 'text-lg',
    md: 'text-2xl', 
    lg: 'text-3xl'
  }
  return `stat-value ${sizeMap[props.valueSize]} text-${props.color}`
})
</script>

<template>
  <el-card :class="cardClass" shadow="hover">
    <div class="stat-content">
      <div class="stat-icon-container">
        <i :class="`el-icon-${icon} ${iconClass}`" :style="{ fontSize: iconSize }" />
      </div>
      <div class="stat-info">
        <div :class="valueClass">{{ value }}</div>
        <div class="stat-label">{{ label }}</div>
        <div v-if="subtitle" class="stat-subtitle">{{ subtitle }}</div>
      </div>
    </div>
  </el-card>
</template>

<style scoped>
.stat-card {
  border: none;
  overflow: hidden;
  transition: all 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
}

.stat-primary {
  background: linear-gradient(135deg, #409eff, #66b1ff);
  color: white;
}

.stat-success {
  background: linear-gradient(135deg, #67c23a, #85ce61);
  color: white;
}

.stat-warning {
  background: linear-gradient(135deg, #e6a23c, #f2b95b);
  color: white;
}

.stat-danger {
  background: linear-gradient(135deg, #f56c6c, #f89898);
  color: white;
}

.stat-info {
  background: linear-gradient(135deg, #909399, #b1b3b8);
  color: white;
}

.stat-content {
  display: flex;
  align-items: center;
  padding: 20px;
}

.stat-icon-container {
  margin-right: 16px;
  opacity: 0.9;
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-weight: 600;
  margin-bottom: 4px;
}

.text-lg {
  font-size: 18px;
}

.text-2xl {
  font-size: 24px;
}

.text-3xl {
  font-size: 30px;
}

.stat-label {
  font-size: 14px;
  opacity: 0.9;
  margin-bottom: 2px;
}

.stat-subtitle {
  font-size: 12px;
  opacity: 0.8;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .stat-content {
    padding: 16px;
  }
  
  .stat-icon-container {
    margin-right: 12px;
  }
  
  .text-3xl {
    font-size: 24px;
  }
  
  .text-2xl {
    font-size: 20px;
  }
  
  .text-lg {
    font-size: 16px;
  }
  
  .stat-label {
    font-size: 13px;
  }
  
  .stat-subtitle {
    font-size: 11px;
  }
}

@media (max-width: 480px) {
  .stat-content {
    padding: 12px;
    flex-direction: column;
    text-align: center;
  }
  
  .stat-icon-container {
    margin-right: 0;
    margin-bottom: 8px;
  }
}
</style>