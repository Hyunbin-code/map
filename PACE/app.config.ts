import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
    ...config,
    name: 'PACE',
    slug: 'pace',
    scheme: 'pace',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'light',
    newArchEnabled: false,
    splash: {
        image: './assets/splash-icon.png',
        resizeMode: 'contain',
        backgroundColor: '#4A90E2',
    },
    assetBundlePatterns: ['**/*'],
    ios: {
        supportsTablet: true,
        bundleIdentifier: 'com.pace.app',
        config: {
            googleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
        },
        infoPlist: {
            NSLocationWhenInUseUsageDescription:
                'PACE는 실시간 대중교통 알림을 제공하기 위해 현재 위치가 필요합니다.',
            NSLocationAlwaysAndWhenInUseUsageDescription:
                'PACE는 백그라운드에서도 실시간 알림을 제공하기 위해 위치 권한이 필요합니다.',
            UIBackgroundModes: ['location'],
            NSAppTransportSecurity: {
                NSAllowsArbitraryLoads: true,
            },
            KAKAO_APP_KEY: process.env.EXPO_PUBLIC_KAKAO_NATIVE_APP_KEY,
        },
        buildNumber: '1',
    },
    android: {
        adaptiveIcon: {
            foregroundImage: './assets/adaptive-icon.png',
            backgroundColor: '#4A90E2',
        },
        package: 'com.pace.app',
        versionCode: 1,
        permissions: [
            'ACCESS_FINE_LOCATION',
            'ACCESS_COARSE_LOCATION',
            'ACCESS_BACKGROUND_LOCATION',
        ],
        config: {
            googleMaps: {
                apiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
            },
        },
        // Merged from previous duplicate block
        infoPlist: {
            NSLocationWhenInUseUsageDescription:
                'PACE는 실시간 대중교통 알림을 제공하기 위해 현재 위치가 필요합니다.',
            NSLocationAlwaysAndWhenInUseUsageDescription:
                'PACE는 백그라운드에서도 실시간 알림을 제공하기 위해 위치 권한이 필요합니다.',
            UIBackgroundModes: ['location'],
            NSAppTransportSecurity: {
                NSAllowsArbitraryLoads: true,
            },
            KAKAO_APP_KEY: process.env.EXPO_PUBLIC_KAKAO_NATIVE_APP_KEY,
        },
        edgeToEdgeEnabled: true,
        predictiveBackGestureEnabled: false,
    },
    web: {
        favicon: './assets/favicon.png',
    },
    plugins: [
        [
            'expo-location',
            {
                locationAlwaysAndWhenInUsePermission:
                    'PACE는 실시간 대중교통 알림을 제공하기 위해 위치 정보가 필요합니다.',
                isAndroidBackgroundLocationEnabled: true,
            },
        ],
        [
            'expo-notifications',
            {
                icon: './assets/notification-icon.png',
                color: '#4A90E2',
            },
        ],
    ],
    extra: {
        eas: {
            projectId: 'your-project-id-here',
        },
    },
});
