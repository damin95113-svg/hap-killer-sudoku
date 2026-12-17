import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.hapsudoku',
  appName: 'HAP',
  webDir: 'dist',
  backgroundColor: '#ffffff',
  plugins: {
    // AdMob app IDs live in android/app/src/main/AndroidManifest.xml and ios/App/App/Info.plist (see LAUNCH.md).
  },
};

export default config;
