import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'cz.vanousek.mat',
  appName: 'Mat.',
  webDir: 'dist',
  backgroundColor: '#23262A',
  android: {
    allowMixedContent: false,
  },
};

export default config;
