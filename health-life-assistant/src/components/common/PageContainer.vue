<template>
  <div class="page-container">
    <slot />
  </div>
</template>

<script setup lang="ts">
// 通用页面容器组件
</script>

<style scoped>
.page-container {
  padding: 0;
  min-height: 100%;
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

.card-header {
  display: flex;
  align-items: center;
  font-weight: 500;
}

.header-icon {
  margin-right: 8px;
  font-size: 18px;
}

@media (max-width: 768px) {
  .page-container {
    padding: 0;
  }
}
</style>




