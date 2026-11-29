module.exports = ({ config }) => ({
  ...config,
  name: 'MemoSphere',
  slug: 'memosphere-android',
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  android: {
    package: 'com.memosphere.android',
    versionCode: 2,
    adaptiveIcon: {
      backgroundColor: '#4F46E5',
    },
    permissions: [
      'android.permission.INTERNET',
      'android.permission.POST_NOTIFICATIONS',
      'android.permission.FOREGROUND_SERVICE',
      'android.permission.FOREGROUND_SERVICE_MEDIA_PROJECTION',
      'android.permission.RECEIVE_BOOT_COMPLETED',
    ],
    intentFilters: [
      {
        action: 'SEND',
        category: ['DEFAULT'],
        data: [{ mimeType: 'text/plain' }],
      },
    ],
  },
  plugins: [
    'expo-secure-store',
    'expo-notifications',
    [
      'expo-image-picker',
      {
        photosPermission:
          'Allow MemoSphere to analyze screenshots you explicitly select.',
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          usesCleartextTraffic: true,
        },
      },
    ],
  ],
  extra: {
    appEnv: process.env.EXPO_PUBLIC_APP_ENV || 'development',
    eas: {
      projectId: '84235208-64ad-4504-b207-a011edd53c12',
    },
  },
});
