<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  title?: string
  subtitle?: string
  color?: string
  elevated?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  subtitle: '',
  color: '',
  elevated: false
})

const cardClass = computed(() => {
  const classes = []
  if (props.color) {
    classes.push(`bg-${props.color}`)
  }
  if (props.elevated) {
    classes.push('elevated')
  }
  return classes.join(' ')
})
</script>

<template>
  <el-card :class="cardClass" :shadow="elevated ? 'always' : 'hover'">
    <template #header v-if="title || subtitle || $slots.header">
      <slot name="header">
        <div class="card-header">
          <h4 v-if="title" class="card-title">{{ title }}</h4>
          <p v-if="subtitle" class="card-subtitle">{{ subtitle }}</p>
        </div>
      </slot>
    </template>

    <div class="card-content">
      <slot name="content">
        <slot />
      </slot>
    </div>

    <template #footer v-if="$slots.actions">
      <div class="card-actions">
        <slot name="actions" />
      </div>
    </template>
  </el-card>
</template>

<style scoped>
.card-header {
  margin: 0;
}

.card-title {
  margin: 0 0 4px 0;
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.card-subtitle {
  margin: 0;
  font-size: 14px;
  color: #909399;
}

.card-content {
  padding: 0;
}

.card-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.elevated {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15) !important;
}

/* 背景色变体 */
.bg-primary {
  background: linear-gradient(135deg, #409eff, #66b1ff);
  color: white;
}

.bg-success {
  background: linear-gradient(135deg, #67c23a, #85ce61);
  color: white;
}

.bg-warning {
  background: linear-gradient(135deg, #e6a23c, #f2b95b);
  color: white;
}

.bg-danger {
  background: linear-gradient(135deg, #f56c6c, #f89898);
  color: white;
}

.bg-info {
  background: linear-gradient(135deg, #909399, #b1b3b8);
  color: white;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .card-title {
    font-size: 16px;
  }
  
  .card-subtitle {
    font-size: 13px;
  }
  
  .card-actions {
    flex-direction: column;
  }
  
  .card-actions .el-button {
    width: 100%;
  }
}
</style>