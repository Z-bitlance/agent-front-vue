import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.healthassistant.app',
  appName: '健康生活助手',
  webDir: 'dist',
  android: {
    allowMixedContent: true,
    captureInput: true,
    useLegacyBridge: false,
  },
};

export default config;
