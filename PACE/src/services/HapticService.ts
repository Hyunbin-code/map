import * as Haptics from 'expo-haptics';
import { useStore } from '../stores/useStore';

class HapticService {
    /**
     * Light impact (e.g., button press)
     */
    light() {
        if (useStore.getState().hapticsEnabled) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
    }

    /**
     * Medium impact (e.g., card selection)
     */
    medium() {
        if (useStore.getState().hapticsEnabled) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
    }

    /**
     * Heavy impact (e.g., error or important action)
     */
    heavy() {
        if (useStore.getState().hapticsEnabled) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        }
    }

    /**
     * Success notification
     */
    success() {
        if (useStore.getState().hapticsEnabled) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
    }

    /**
     * Warning notification
     */
    warning() {
        if (useStore.getState().hapticsEnabled) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        }
    }

    /**
     * Error notification
     */
    error() {
        if (useStore.getState().hapticsEnabled) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
    }
}

export default new HapticService();
