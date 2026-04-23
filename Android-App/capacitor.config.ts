<<<<<<< HEAD
import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
    appId: 'com.surgiai.woundcare',
    appName: 'SurgiAI Wound Care',
    webDir: 'dist',
    bundledWebRuntime: false,
    server: {
        androidScheme: 'http'
    }
=======
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.surgical.woundcare',
  appName: 'SurgiAI WoundCare',
  webDir: 'dist',
  server: {
    androidScheme: 'http',
    cleartext: true
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: "#ffffff",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    }
  }
>>>>>>> origin/main
};

export default config;
