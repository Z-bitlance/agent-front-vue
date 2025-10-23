// Service Worker for Health Assistant PWA
const CACHE_NAME = 'health-assistant-v1';
const STATIC_CACHE_NAME = 'health-assistant-static-v1';

// 缓存的资源列表
const STATIC_ASSETS = [
  '/',
  '/offline.html',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/favicon.ico'
];

// 安装事件 - 缓存静态资源
self.addEventListener('install', (event) => {
  console.log('Service Worker installing.');
  event.waitUntil(
    caches.open(STATIC_CACHE_NAME)
      .then((cache) => {
        console.log('Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .catch((error) => {
        console.error('Failed to cache static assets:', error);
      })
  );
  // 强制激活新版本
  self.skipWaiting();
});

// 激活事件 - 清理旧缓存
self.addEventListener('activate', (event) => {
  console.log('Service Worker activating.');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== STATIC_CACHE_NAME && cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      // 接管所有客户端
      return self.clients.claim();
    })
  );
});

// 网络请求拦截 - 实现缓存策略
self.addEventListener('fetch', (event) => {
  // 只处理GET请求
  if (event.request.method !== 'GET') {
    return;
  }

  const url = new URL(event.request.url);

  // 对于API请求，使用网络优先策略
  if (url.pathname.startsWith('/api/') || url.hostname.includes('api.')) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // 如果网络请求成功，缓存响应
          if (response.status === 200) {
            const responseClone = response.clone();
            caches.open(CACHE_NAME)
              .then((cache) => cache.put(event.request, responseClone));
          }
          return response;
        })
        .catch(() => {
          // 网络请求失败，尝试从缓存获取
          return caches.match(event.request);
        })
    );
    return;
  }

  // 对于静态资源和页面，使用缓存优先策略
  event.respondWith(
    caches.match(event.request)
      .then((cachedResponse) => {
        if (cachedResponse) {
          // 返回缓存的响应，同时在后台更新缓存
          fetch(event.request)
            .then((networkResponse) => {
              if (networkResponse.status === 200) {
                caches.open(STATIC_CACHE_NAME)
                  .then((cache) => cache.put(event.request, networkResponse));
              }
            })
            .catch(() => {
              // 网络请求失败，忽略
            });
          return cachedResponse;
        }

        // 缓存中没有，发起网络请求
        return fetch(event.request)
          .then((networkResponse) => {
            // 缓存成功的响应
            if (networkResponse.status === 200) {
              const responseClone = networkResponse.clone();
              caches.open(STATIC_CACHE_NAME)
                .then((cache) => cache.put(event.request, responseClone));
            }
            return networkResponse;
          })
          .catch(() => {
            // 如果是页面请求，返回离线页面
            if (event.request.destination === 'document') {
              return caches.match('/offline.html') || new Response(
                `<!DOCTYPE html>
                <html lang="zh-CN">
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>离线模式 - 健康生活助手</title>
                    <style>
                        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #f5f7fa; color: #303133; text-align: center; }
                        .container { max-width: 400px; margin: 0 auto; padding: 40px 20px; }
                        .icon { font-size: 64px; margin-bottom: 20px; }
                        h1 { margin: 0 0 16px 0; font-size: 24px; font-weight: 600; }
                        p { margin: 0 0 24px 0; color: #606266; line-height: 1.6; }
                        .features { text-align: left; margin: 24px 0; padding: 20px; background: white; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
                        .feature-item { display: flex; align-items: center; margin-bottom: 12px; font-size: 14px; }
                        .feature-icon { margin-right: 12px; font-size: 18px; }
                        .retry-btn { background: #409eff; color: white; border: none; padding: 12px 24px; border-radius: 6px; font-size: 16px; cursor: pointer; transition: background-color 0.3s; }
                        .retry-btn:hover { background: #337ecc; }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="icon">📶</div>
                        <h1>网络连接已断开</h1>
                        <p>您当前处于离线模式，但仍可以使用部分已缓存的功能。</p>
                        <div class="features">
                            <div class="feature-item"><span class="feature-icon">📝</span><span>查看已缓存的健康记录</span></div>
                            <div class="feature-item"><span class="feature-icon">📊</span><span>浏览本地数据分析</span></div>
                            <div class="feature-item"><span class="feature-icon">🤖</span><span>使用离线AI助手</span></div>
                            <div class="feature-item"><span class="feature-icon">⚙️</span><span>查看应用设置</span></div>
                        </div>
                        <button class="retry-btn" onclick="window.location.reload()">🔄 重新连接</button>
                    </div>
                    <script>
                        window.addEventListener('online', () => setTimeout(() => window.location.reload(), 1000));
                        setInterval(() => { if (navigator.onLine) window.location.href = '/'; }, 3000);
                    </script>
                </body>
                </html>`,
                { headers: { 'Content-Type': 'text/html' } }
              );
            }
          });
      })
  );
});

// 后台同步 - 处理离线时的数据同步
self.addEventListener('sync', (event) => {
  console.log('Background sync triggered:', event.tag);

  if (event.tag === 'background-sync') {
    event.waitUntil(
      // 这里可以实现数据同步逻辑
      syncPendingData()
    );
  }
});

// 推送消息处理
self.addEventListener('push', (event) => {
  console.log('Push message received:', event);

  if (event.data) {
    const data = event.data.json();

    const options = {
      body: data.body,
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-192x192.png',
      vibrate: [100, 50, 100],
      data: data.data,
      actions: [
        {
          action: 'view',
          title: '查看'
        },
        {
          action: 'dismiss',
          title: '忽略'
        }
      ]
    };

    event.waitUntil(
      self.registration.showNotification(data.title || '健康生活助手', options)
    );
  }
});

// 通知点击处理
self.addEventListener('notificationclick', (event) => {
  console.log('Notification click received:', event);

  event.notification.close();

  if (event.action === 'dismiss') {
    return;
  }

  // 打开应用
  event.waitUntil(
    clients.openWindow(event.notification.data?.url || '/')
  );
});

// 消息处理 - 与主线程通信
self.addEventListener('message', (event) => {
  console.log('Message received in SW:', event.data);

  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  if (event.data && event.data.type === 'CACHE_DATA') {
    // 缓存数据
    cacheUserData(event.data.payload);
  }
});

// 缓存用户数据
async function cacheUserData(data) {
  try {
    const cache = await caches.open(CACHE_NAME);
    // 将用户数据转换为响应并缓存
    const response = new Response(JSON.stringify(data), {
      headers: { 'Content-Type': 'application/json' }
    });
    await cache.put('/user-data', response);
    console.log('User data cached successfully');
  } catch (error) {
    console.error('Failed to cache user data:', error);
  }
}

// 同步待处理数据
async function syncPendingData() {
  try {
    // 从IndexedDB或其他存储中获取待同步数据
    const pendingData = await getPendingData();

    if (pendingData && pendingData.length > 0) {
      // 发送数据到服务器
      for (const item of pendingData) {
        await fetch('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item)
        });
      }

      // 清除已同步的数据
      await clearPendingData();
      console.log('Data synchronization completed');
    }
  } catch (error) {
    console.error('Data synchronization failed:', error);
  }
}

// 获取待同步数据（这里是模拟实现）
async function getPendingData() {
  // 实际实现中应该从IndexedDB获取
  return [];
}

// 清除已同步数据
async function clearPendingData() {
  // 实际实现中应该清除IndexedDB中的数据
}

// 定期清理过期缓存
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'cleanup-cache') {
    event.waitUntil(cleanupExpiredCache());
  }
});

async function cleanupExpiredCache() {
  try {
    const cacheNames = await caches.keys();

    for (const cacheName of cacheNames) {
      if (cacheName !== STATIC_CACHE_NAME && cacheName !== CACHE_NAME) {
        await caches.delete(cacheName);
      }
    }

    console.log('Cache cleanup completed');
  } catch (error) {
    console.error('Cache cleanup failed:', error);
  }
}
