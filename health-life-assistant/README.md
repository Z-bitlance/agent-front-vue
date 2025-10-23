# 🏥 健康生活助手 - PWA版本

一个功能完整的健康管理Progressive Web App，具有离线功能和原生应用体验。

## ✨ 主要特性

### 📱 PWA功能
- ✅ **离线使用** - 支持离线访问和数据缓存
- ✅ **应用安装** - 可以安装到桌面和主屏幕
- ✅ **推送通知** - 支持健康提醒和AI建议推送
- ✅ **自动更新** - 应用自动检测和更新新版本
- ✅ **原生体验** - 全屏运行，支持手势操作

### 🏃‍♂️ 核心功能
- 📊 **饮食记录** - 详细记录每日营养摄入
- 💪 **运动管理** - 追踪运动时长和消耗卡路里
- ⚖️ **健康数据** - 体重、BMI、体脂率等指标监控
- 🤖 **AI助手** - 智能健康分析和个性化建议
- 📈 **数据分析** - 可视化健康趋势和统计图表

## 🚀 快速开始

### 在手机上安装

1. **确保开发服务器运行：**
   ```bash
   cd /Users/zhanghaofan/ChangSha_WorkData/self-project/agent-front-vue/health-life-assistant
   npm install
   npm run dev -- --host 0.0.0.0
   ```

2. **在手机浏览器中访问：**
   ```
   http://10.10.8.14:5173/
   ```

3. **安装到设备：**
   - 点击浏览器菜单 → **"添加到主屏幕"**
   - 或者点击应用内的安装提示

### 离线使用

应用安装后，即使网络断开也能：
- ✅ 查看已缓存的健康记录
- ✅ 浏览本地数据分析
- ✅ 使用离线AI助手
- ✅ 查看应用设置

## 📋 系统要求

### 浏览器支持
- ✅ Chrome 70+
- ✅ Firefox 68+
- ✅ Safari 12.1+
- ✅ Edge 79+

### 设备支持
- 📱 **Android** - Chrome, Samsung Internet
- 🍎 **iOS** - Safari
- 💻 **桌面** - Chrome, Firefox, Edge, Safari

## 🔧 技术栈

- **前端框架**: Vue 3 + TypeScript
- **UI组件库**: Element Plus
- **状态管理**: Pinia
- **路由**: Vue Router
- **图表**: Chart.js
- **PWA**: Service Worker + Web App Manifest
- **构建工具**: Vite

## 📁 项目结构

```
health-life-assistant/
├── public/
│   ├── manifest.json          # PWA配置文件
│   ├── sw.js                  # Service Worker
│   ├── offline.html           # 离线页面
│   └── icons/                 # 应用图标
├── src/
│   ├── views/                 # 页面组件
│   │   ├── AI/               # AI工作台
│   │   ├── Diet.vue          # 饮食记录
│   │   ├── Exercise.vue      # 运动管理
│   │   ├── Health.vue        # 健康数据
│   │   ├── Analysis.vue      # 数据分析
│   │   └── Settings.vue      # 设置
│   ├── components/           # 可复用组件
│   ├── stores/               # 状态管理
│   ├── utils/                # 工具函数
│   │   └── pwa.ts           # PWA工具
│   └── services/            # 服务层
│       └── aiService.ts     # AI服务
├── capacitor.config.ts       # Capacitor配置
└── package.json
```

## 🎯 PWA特性详解

### Service Worker
- **缓存策略**: 网络优先 + 缓存优先
- **离线页面**: 优雅的离线体验
- **后台同步**: 数据自动同步
- **推送通知**: 健康提醒推送

### Web App Manifest
- **应用图标**: 多尺寸图标支持
- **启动画面**: 自定义启动体验
- **快捷方式**: 快速访问常用功能
- **显示模式**: 全屏/独立运行

### 缓存管理
- **静态资源**: JS/CSS/图片等静态文件
- **动态数据**: 用户健康记录和分析数据
- **API响应**: AI接口响应缓存

## 🔄 更新机制

1. **自动检测**: Service Worker检测新版本
2. **后台下载**: 静默下载更新文件
3. **用户提示**: 显示更新可用通知
4. **一键更新**: 用户确认后立即应用

## 📊 数据管理

### 本地存储
- **IndexedDB**: 大量数据存储
- **LocalStorage**: 配置和偏好设置
- **Cache API**: 文件和资源缓存

### 同步机制
- **增量同步**: 只同步变更数据
- **冲突解决**: 智能合并冲突
- **离线支持**: 离线操作，网络恢复后同步

## 🤖 AI功能

### 支持模型
- OpenAI GPT-3.5 Turbo
- OpenAI GPT-4
- OpenAI GPT-4 Turbo
- 自定义模型支持

### 功能特性
- **上下文感知**: 自动注入用户健康数据
- **个性化建议**: 基于个人数据的定制建议
- **多轮对话**: 支持连续对话
- **数据分析**: 智能健康趋势分析

## 🛠️ 开发指南

### 环境设置
```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 预览构建结果
npm run preview
```

### PWA开发
```bash
# 检查PWA配置
npm run pwa-check

# 生成图标
npm run generate-icons

# 测试Service Worker
npm run test-sw
```

## 📞 技术支持

如遇到问题，请检查：
1. 浏览器是否支持PWA
2. HTTPS环境（生产环境必需）
3. Service Worker是否正确注册
4. 网络连接状态

## 📄 许可证

本项目采用 MIT 许可证。

---

**🎉 享受您的健康生活助手吧！**