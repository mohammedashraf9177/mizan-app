/**
 * Capacitor configuration for wrapping Mizan into an Android APK
 * (com.mizan.muhasabah) for GitHub Releases distribution.
 *
 * Kept dependency-free in this web bundle so Vite builds cleanly.
 * Install Capacitor locally when generating the Android project:
 *   npm install @capacitor/core @capacitor/android
 *   npm install -D @capacitor/cli @capacitor/assets
 */
const config = {
  appId: 'com.mizan.muhasabah',
  appName: 'Mizan',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#111312',
    allowMixedContent: false,
    captureInput: false,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    Keyboard: {
      resize: 'native',
      resizeOnFullScreen: true,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#111312',
    },
    SplashScreen: {
      launchShowDuration: 250,
      backgroundColor: '#111312',
      showSpinner: false,
    },
  },
};

export default config;
