// PWA 工具函数
export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
}

export class PWAHelper {
  private deferredPrompt: BeforeInstallPromptEvent | null = null;
  private isInstalled = false;

  constructor() {
    this.init();
  }

  private init() {
    // 检查是否已经安装
    this.isInstalled = window.matchMedia('(display-mode: standalone)').matches ||
                      (window.navigator as any).standalone === true;

    // 监听安装提示事件
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e;
      console.log('PWA install prompt ready');
    });

    // 监听成功安装事件
    window.addEventListener('appinstalled', () => {
      this.isInstalled = true;
      this.deferredPrompt = null;
      console.log('PWA installed successfully');
    });

    // 注册Service Worker
    this.registerServiceWorker();
  }

  // 注册Service Worker
  private async registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/'
        });

        console.log('Service Worker registered successfully:', registration);

        // 处理更新
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                // 有新版本可用
                this.showUpdateNotification();
              }
            });
          }
        });

        // 监听消息
        navigator.serviceWorker.addEventListener('message', (event) => {
          console.log('Message from SW:', event.data);
        });

      } catch (error) {
        console.error('Service Worker registration failed:', error);
      }
    }
  }

  // 显示安装提示
  async showInstallPrompt(): Promise<boolean> {
    if (!this.deferredPrompt) {
      console.log('No install prompt available');
      return false;
    }

    try {
      await this.deferredPrompt.prompt();
      const { outcome } = await this.deferredPrompt.userChoice;

      this.deferredPrompt = null;

      return outcome === 'accepted';
    } catch (error) {
      console.error('Install prompt failed:', error);
      return false;
    }
  }

  // 显示更新通知
  private showUpdateNotification() {
    // 这里可以触发一个自定义事件，让UI显示更新提示
    const event = new CustomEvent('pwa-update-available');
    window.dispatchEvent(event);
  }

  // 更新Service Worker
  async updateServiceWorker() {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      await registration.update();
    }
  }

  // 跳过等待并激活新版本
  async skipWaiting() {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      if (registration.waiting) {
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
    }
  }

  // 检查网络状态
  get isOnline(): boolean {
    return navigator.onLine;
  }

  // 监听网络状态变化
  onNetworkChange(callback: (isOnline: boolean) => void) {
    window.addEventListener('online', () => callback(true));
    window.addEventListener('offline', () => callback(false));
  }

  // 检查是否支持PWA
  get isSupported(): boolean {
    return 'serviceWorker' in navigator && 'fetch' in window;
  }

  // 获取安装状态
  get installed(): boolean {
    return this.isInstalled;
  }

  // 获取可安装状态
  get canInstall(): boolean {
    return !!this.deferredPrompt;
  }

  // 缓存用户数据
  async cacheUserData(data: any) {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'CACHE_DATA',
        payload: data
      });
    }
  }

  // 获取缓存的用户数据
  async getCachedUserData(): Promise<any | null> {
    try {
      const cache = await caches.open('health-assistant-v1');
      const response = await cache.match('/user-data');
      if (response) {
        return await response.json();
      }
    } catch (error) {
      console.error('Failed to get cached user data:', error);
    }
    return null;
  }

  // 请求通知权限
  async requestNotificationPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      return 'denied';
    }

    if (Notification.permission === 'default') {
      return await Notification.requestPermission();
    }

    return Notification.permission;
  }

  // 发送通知
  async showNotification(title: string, options?: NotificationOptions) {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(title, {
        icon: '/icons/icon-192x192.png',
        badge: '/icons/icon-192x192.png',
        ...options
      });
    } else if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, {
        icon: '/icons/icon-192x192.png',
        ...options
      });
    }
  }

  // 销毁实例
  destroy() {
    this.deferredPrompt = null;
    // 清理事件监听器
    window.removeEventListener('beforeinstallprompt', this.init.bind(this));
    window.removeEventListener('appinstalled', () => {});
  }
}

// 创建全局PWA实例
export const pwaHelper = new PWAHelper();

// 导出便捷函数
export const installPWA = () => pwaHelper.showInstallPrompt();
export const updatePWA = () => pwaHelper.skipWaiting();
export const isPWAInstalled = () => pwaHelper.installed;
export const canInstallPWA = () => pwaHelper.canInstall;




