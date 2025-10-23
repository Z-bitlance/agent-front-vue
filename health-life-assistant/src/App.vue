<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAppStore } from './stores/app'
import { ElMessage } from 'element-plus'
import {
  Menu,
  Bell,
  House,
  Food,
  Trophy,
  Monitor,
  DataAnalysis,
  ChatDotRound as Robot,
  Setting
} from '@element-plus/icons-vue'
import { pwaHelper, installPWA } from './utils/pwa'

// 应用初始化
const appStore = useAppStore()
appStore.initializeApp()

// 路由相关
const router = useRouter()
const route = useRoute()

// 左侧抽屉状态
const leftDrawerOpen = ref(false)

// 导航菜单
const menuList = [
  {
    title: '首页',
    icon: 'house',
    route: '/',
    tab: 'home'
  },
  {
    title: '饮食记录',
    icon: 'food',
    route: '/diet',
    tab: 'diet'
  },
  {
    title: '运动管理',
    icon: 'trophy',
    route: '/exercise',
    tab: 'exercise'
  },
  {
    title: '健康数据',
    icon: 'monitor',
    route: '/health',
    tab: 'health'
  },
  {
    title: '数据分析',
    icon: 'data-analysis',
    route: '/analysis',
    tab: 'analysis'
  },
  {
    title: 'AI工作台',
    icon: 'robot',
    route: '/ai',
    tab: 'ai'
  },
  {
    title: '设置',
    icon: 'setting',
    route: '/settings',
    tab: 'settings'
  }
]

// 底部导航菜单（移动端显示的主要功能）
const bottomMenuList = menuList.slice(0, 5) // 只显示前5个主要功能

// 图标映射
const iconMap: Record<string, any> = {
  house: House,
  food: Food,
  trophy: Trophy,
  monitor: Monitor,
  'data-analysis': DataAnalysis,
  robot: Robot,
  setting: Setting
}

// 获取菜单图标组件
function getMenuIcon(iconName: string) {
  return iconMap[iconName] || House
}

// 处理菜单选择
function handleMenuSelect(index: string) {
  const menu = menuList.find(m => m.tab === index)
  if (menu) {
    router.push(menu.route)
  }
}

// 通知相关
const showNotificationDialog = ref(false)
const notifications = ref([
  {
    id: '1',
    type: 'schedule',
    title: '运动提醒',
    content: '您有一个跑步计划安排在今天下午6点',
    time: '2024-01-15 18:00',
    read: false
  },
  {
    id: '2',
    type: 'ai_suggestion',
    title: 'AI健康建议',
    content: '根据您的饮食记录，建议增加蛋白质摄入量',
    time: '2024-01-15 14:30',
    read: false
  }
])

// 处理通知点击
function handleNotificationClick() {
  showNotificationDialog.value = true
}

// 标记通知为已读
function markAsRead(id: string) {
  const notification = notifications.value.find(n => n.id === id)
  if (notification) {
    notification.read = true
  }
}

// 删除通知
function deleteNotification(id: string) {
  const index = notifications.value.findIndex(n => n.id === id)
  if (index > -1) {
    notifications.value.splice(index, 1)
  }
}

// 未读通知数量
const unreadCount = computed(() =>
  notifications.value.filter(n => !n.read).length
)

// PWA相关状态
const showInstallPrompt = ref(false)
const showUpdatePrompt = ref(false)
const isOnline = ref(navigator.onLine)

// PWA安装提示
function showPWAInstallPrompt() {
  if (pwaHelper.canInstall && !pwaHelper.installed) {
    showInstallPrompt.value = true
  }
}

// 隐藏安装提示
function hideInstallPrompt() {
  showInstallPrompt.value = false
}

// 处理PWA安装
async function handlePWAInstall() {
  const success = await installPWA()
  if (success) {
    ElMessage.success('应用安装成功！')
    hideInstallPrompt()
  } else {
    ElMessage.warning('安装已取消')
  }
}

// 处理PWA更新
async function handlePWAUpdate() {
  await pwaHelper.skipWaiting()
  showUpdatePrompt.value = false
  // 刷新页面以加载新版本
  window.location.reload()
}

// 监听PWA事件
function setupPWAListeners() {
  // 监听更新可用事件
  window.addEventListener('pwa-update-available', () => {
    showUpdatePrompt.value = true
  })

  // 监听网络状态
  pwaHelper.onNetworkChange((online) => {
    isOnline.value = online
    if (online) {
      ElMessage.success('网络已连接')
    } else {
      ElMessage.warning('网络已断开，进入离线模式')
    }
  })

  // 延迟显示安装提示
  setTimeout(showPWAInstallPrompt, 3000)
}

// 初始化PWA
setupPWAListeners()

</script>

<template>
  <el-container class="app-container">
    <!-- 顶部导航栏 -->
    <el-header class="app-header">
      <div class="header-left">
        <el-button
          type="text"
          :icon="Menu"
          @click="leftDrawerOpen = !leftDrawerOpen"
          class="menu-btn"
        />
        <h1 class="app-title">健康生活助手</h1>
      </div>
      <div class="header-right">
        <el-badge :value="unreadCount" :hidden="unreadCount === 0" class="notification-badge">
          <el-button type="text" :icon="Bell" @click="handleNotificationClick"/>
        </el-badge>
      </div>
    </el-header>

    <el-container>
      <!-- 左侧抽屉菜单 -->
      <el-aside 
        :width="leftDrawerOpen ? '250px' : '0px'" 
        class="app-aside"
      >
        <div v-show="leftDrawerOpen" class="sidebar-content">
          <div class="menu-header">功能菜单</div>
          <el-menu
            :default-active="route.name"
            class="sidebar-menu"
            @select="handleMenuSelect"
          >
            <el-menu-item
              v-for="menu in menuList"
              :key="menu.tab"
              :index="menu.tab"
            >
              <component :is="getMenuIcon(menu.icon)" class="menu-icon" />
              <template #title>{{ menu.title }}</template>
            </el-menu-item>
          </el-menu>
        </div>
      </el-aside>

      <!-- 主内容区域 -->
      <el-main class="app-main">
        <router-view />
      </el-main>
    </el-container>

    <!-- 底部导航栏 (移动端) -->
    <el-footer class="app-footer">
      <div class="bottom-nav">
        <div
          v-for="menu in bottomMenuList"
          :key="menu.tab"
          class="nav-item"
          :class="{ active: route.name === menu.tab }"
          @click="router.push(menu.route)"
        >
          <component :is="getMenuIcon(menu.icon)" class="nav-icon" />
          <span class="nav-label">{{ menu.title }}</span>
        </div>
      </div>
    </el-footer>
  </el-container>

  <!-- 通知对话框 -->
  <el-dialog
    v-model="showNotificationDialog"
    title="通知中心"
    width="500px"
    :before-close="() => showNotificationDialog = false"
  >
    <div class="notification-list">
      <div 
        v-for="notification in notifications"
        :key="notification.id"
        class="notification-item"
        :class="{ 'unread': !notification.read }"
      >
        <div class="notification-header">
          <h4 class="notification-title">{{ notification.title }}</h4>
          <div class="notification-actions">
            <el-button 
              v-if="!notification.read"
              type="primary" 
              size="small" 
              @click="markAsRead(notification.id)"
            >
              标记已读
            </el-button>
            <el-button 
              type="danger" 
              size="small"
              @click="deleteNotification(notification.id)"
            >
              删除
            </el-button>
          </div>
        </div>
        <p class="notification-content">{{ notification.content }}</p>
        <span class="notification-time">{{ notification.time }}</span>
      </div>

      <div v-if="notifications.length === 0" class="empty-notifications">
        <Bell class="empty-icon" />
        <p>暂无通知</p>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="showNotificationDialog = false">关闭</el-button>
      </div>
    </template>
  </el-dialog>

  <!-- PWA安装提示 -->
  <el-drawer
    v-model="showInstallPrompt"
    title="安装应用"
    size="400px"
    :before-close="hideInstallPrompt"
  >
    <div class="pwa-install-content">
      <div class="pwa-icon">
        <img src="/icons/icon-192x192.png" alt="App Icon" />
      </div>
      <h3>安装健康生活助手</h3>
      <p>将应用安装到您的设备，享受原生APP体验！</p>

      <div class="pwa-features">
        <div class="feature-item">
          <span class="feature-icon">⚡</span>
          <span>快速启动，无需打开浏览器</span>
        </div>
        <div class="feature-item">
          <span class="feature-icon">📱</span>
          <span>全屏体验，支持手势操作</span>
        </div>
        <div class="feature-item">
          <span class="feature-icon">🔄</span>
          <span>自动更新，始终保持最新</span>
        </div>
        <div class="feature-item">
          <span class="feature-icon">📶</span>
          <span>离线可用，支持数据缓存</span>
        </div>
      </div>

      <div class="pwa-actions">
        <el-button @click="hideInstallPrompt">稍后</el-button>
        <el-button type="primary" @click="handlePWAInstall">
          立即安装
        </el-button>
      </div>
    </div>
  </el-drawer>

  <!-- PWA更新提示 -->
  <el-dialog
    v-model="showUpdatePrompt"
    title="应用更新"
    width="400px"
    :close-on-click-modal="false"
    :show-close="false"
  >
    <div class="pwa-update-content">
      <div class="update-icon">🔄</div>
      <h3>发现新版本</h3>
      <p>应用有新版本可用，建议立即更新以获得更好的体验。</p>

      <div class="update-actions">
        <el-button @click="showUpdatePrompt = false">稍后</el-button>
        <el-button type="primary" @click="handlePWAUpdate">
          立即更新
        </el-button>
      </div>
    </div>
  </el-dialog>

  <!-- 网络状态指示器 -->
  <div v-if="!isOnline" class="network-status">
    <el-alert
      title="网络已断开"
      description="当前处于离线模式，部分功能可能受限"
      type="warning"
      :closable="false"
      show-icon
    />
  </div>
</template>

<style scoped>
.app-container {
  height: 100%;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-header {
  background: #409eff;
  color: white;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.header-left {
  display: flex;
  align-items: center;
}

.menu-btn {
  color: white !important;
  margin-right: 16px;
}

.menu-btn:hover {
  background: rgba(255, 255, 255, 0.1);
}

.app-title {
  margin: 0;
  font-size: 20px;
  font-weight: 500;
}

.header-right {
  display: flex;
  align-items: center;
}

.notification-badge .el-button {
  color: white !important;
}

.notification-badge .el-button:hover {
  background: rgba(255, 255, 255, 0.1);
}

.app-aside {
  background: #f5f5f5;
  transition: width 0.3s;
  overflow: hidden;
  border-right: 1px solid #e6e6e6;
}

.app-container > .el-container {
  flex: 1 1 auto;
  min-height: 0;
}

.sidebar-content {
  width: 250px;
  height: 100%;
  padding: 20px 0;
  overflow-y: auto;
  
}

.menu-header {
  padding: 0 20px 10px;
  font-size: 14px;
  color: #909399;
  font-weight: 500;
}

.sidebar-menu {
  border: none;
  background: transparent;
}

.sidebar-menu .el-menu-item {
  height: 48px;
  line-height: 48px;
  margin: 0 10px;
  border-radius: 6px;
}

.sidebar-menu .el-menu-item:hover {
  background: #ecf5ff;
  color: #409eff;
}

.sidebar-menu .el-menu-item.is-active {
  background: #409eff;
  color: white;
}

.menu-icon {
  margin-right: 8px;
  width: 18px;
  height: 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

:deep(.sidebar-menu .el-menu-item) {
  display: flex;
  align-items: center;
  gap: 8px;
}

:deep(.menu-icon svg) {
  width: 18px;
  height: 18px;
}

.app-main {
  padding: 20px;
  background: #f0f2f5;
  overflow-y: auto;
  flex: 1 1 auto;
  min-height: 0;
}

.app-footer {
  height: 60px;
  background: white;
  border-top: 1px solid #e6e6e6;
  padding: 0;
  display: block;
}

.bottom-nav {
  display: flex;
  height: 100%;
}

.nav-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #909399;
  transition: color 0.3s;
}

.nav-item:hover {
  color: #409eff;
}

.nav-item.active {
  color: #409eff;
}

.nav-icon {
  font-size: 20px;
  margin-bottom: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
}

:deep(.nav-icon svg) {
  width: 20px;
  height: 20px;
}

.nav-label {
  font-size: 12px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .app-aside {
    position: fixed;
    left: 0;
    top: 60px;
    bottom: 60px;
    z-index: 1000;
    box-shadow: 2px 0 8px rgba(0, 0, 0, 0.1);
  }
  
  .app-main {
    padding: 15px;
  }
  
  .app-footer {
    display: block;
  }
  
  .app-title {
    font-size: 18px;
  }
  
  .menu-btn {
    padding: 8px;
  }
}

@media (max-width: 480px) {
  .app-main {
    padding: 10px;
  }
  
  .app-title {
    font-size: 16px;
  }
  
  .nav-label {
    font-size: 11px;
  }
  
  .nav-icon {
    font-size: 18px;
  }
  
  .app-header {
    padding: 0 15px;
  }
}

@media (min-width: 769px) {
  .app-footer {
    display: none;
  }
}

/* 大屏幕优化 */
@media (min-width: 1200px) {
  .app-main {
    padding: 30px;
  }
  
  .sidebar-content {
    padding: 30px 0;
  }
}

/* 通知相关样式 */
.notification-list {
  max-height: 400px;
  overflow-y: auto;
}

.notification-item {
  padding: 16px;
  border-bottom: 1px solid #e4e7ed;
  transition: background-color 0.3s;
}

.notification-item:hover {
  background-color: #f5f7fa;
}

.notification-item.unread {
  background-color: #ecf5ff;
  border-left: 4px solid #409eff;
}

.notification-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 8px;
}

.notification-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.notification-actions {
  display: flex;
  gap: 8px;
}

.notification-content {
  margin: 0 0 8px 0;
  color: #606266;
  line-height: 1.5;
}

.notification-time {
  font-size: 12px;
  color: #c0c4cc;
}

.empty-notifications {
  text-align: center;
  padding: 40px;
  color: #909399;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-notifications p {
  margin: 0;
  font-size: 14px;
}

/* PWA相关样式 */
.pwa-install-content {
  padding: 20px;
  text-align: center;
}

.pwa-icon {
  margin-bottom: 20px;
}

.pwa-icon img {
  width: 80px;
  height: 80px;
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.pwa-install-content h3 {
  margin: 0 0 10px 0;
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.pwa-install-content p {
  margin: 0 0 20px 0;
  color: #606266;
  font-size: 14px;
}

.pwa-features {
  margin-bottom: 30px;
}

.feature-item {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
  padding: 8px;
  background: #f8f9fa;
  border-radius: 8px;
}

.feature-icon {
  margin-right: 12px;
  font-size: 18px;
}

.pwa-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
}

.pwa-update-content {
  text-align: center;
  padding: 20px;
}

.update-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.pwa-update-content h3 {
  margin: 0 0 10px 0;
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.pwa-update-content p {
  margin: 0 0 20px 0;
  color: #606266;
  font-size: 14px;
}

.update-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
}

.network-status {
  position: fixed;
  top: 60px;
  left: 0;
  right: 0;
  z-index: 1000;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

/* 移动端适配 */
@media (max-width: 768px) {
  .pwa-install-content {
    padding: 16px;
  }

  .pwa-features {
    margin-bottom: 20px;
  }

  .feature-item {
    padding: 12px;
  }

  .network-status {
    top: 56px;
  }
}
</style>
