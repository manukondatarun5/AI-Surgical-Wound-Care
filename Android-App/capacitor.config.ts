import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
    appId: 'com.surgiai.woundcare',
    appName: 'SurgiAI Wound Care',
    webDir: 'dist',
    bundledWebRuntime: false,
    server: {
        androidScheme: 'http'
    }
};

export default config;
