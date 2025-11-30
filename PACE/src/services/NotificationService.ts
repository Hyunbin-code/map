import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
    priority: Notifications.AndroidNotificationPriority.HIGH,
  }),
});

class NotificationService {
  private notificationId: string | null = null;

  constructor() {
    this.configure();
  }

  async configure() {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('navigation', {
        name: 'Navigation',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') {
      console.warn('Notification permissions not granted');
    }
  }

  /**
   * Show or update navigation notification
   */
  async showNavigationNotification(
    instruction: string,
    distance: string,
    remainingTime: string
  ) {
    const content = {
      title: `🧭 ${instruction}`,
      body: `${distance} 남음 · ${remainingTime} 도착 예정`,
      data: { type: 'navigation' },
    };

    if (Platform.OS === 'android') {
      // Android: Update existing notification (sticky)
      // Note: Expo managed workflow has limitations with true sticky notifications without custom native code.
      // We will use standard notifications for now.
      await Notifications.scheduleNotificationAsync({
        content: {
          ...content,
          sticky: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: null, // Show immediately
      });
    } else {
      // iOS: Show new notification (iOS doesn't support updating notifications easily in this context without Live Activities)
      // To avoid spamming, we only show if it's a significant update or we throttle it.
      // For this MVP, we will show it.
      await Notifications.scheduleNotificationAsync({
        content,
        trigger: null,
      });
    }
  }

  /**
   * Cancel navigation notification
   */
  async cancelNavigationNotification() {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }
}

export default new NotificationService();
