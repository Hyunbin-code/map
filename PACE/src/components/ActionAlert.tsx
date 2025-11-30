import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AlertCircle, Zap, Info, X } from 'lucide-react-native';

export type AlertType = 'info' | 'warning' | 'urgent';

interface ActionAlertProps {
  message: string;
  type: AlertType;
  onDismiss: () => void;
  visible: boolean;
}

const { width } = Dimensions.get('window');

export function ActionAlert({
  message,
  type,
  onDismiss,
  visible,
}: ActionAlertProps) {
  const slideAnim = new Animated.Value(-100);
  const opacityAnim = new Animated.Value(0);

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          tension: 50,
          friction: 7,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -100,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  if (!visible) return null;

  const getAlertConfig = () => {
    switch (type) {
      case 'urgent':
        return {
          colors: ['#ef4444', '#ec4899'] as const, // red-500 to pink-500
          icon: Zap,
          borderColor: 'rgba(252, 165, 165, 0.3)',
          recommendedAction: '빠르게 걷기',
        };
      case 'warning':
        return {
          colors: ['#f97316', '#f59e0b'] as const, // orange-500 to amber-500
          icon: AlertCircle,
          borderColor: 'rgba(253, 186, 116, 0.3)',
          recommendedAction: '조금 서두르기',
        };
      case 'info':
      default:
        return {
          colors: ['#06b6d4', '#3b82f6'] as const, // cyan-500 to blue-500
          icon: Info,
          borderColor: 'rgba(103, 232, 249, 0.3)',
          recommendedAction: null,
        };
    }
  };

  const config = getAlertConfig();
  const Icon = config.icon;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateY: slideAnim }],
          opacity: opacityAnim,
        },
      ]}
    >
      <LinearGradient
        colors={config.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.card, { borderColor: config.borderColor }]}
      >
        <View style={styles.contentRow}>
          <View style={styles.iconContainer}>
            <Icon size={20} color="#FFFFFF" />
          </View>

          <View style={styles.textContainer}>
            <Text style={styles.message}>{message}</Text>
          </View>

          <TouchableOpacity
            onPress={onDismiss}
            style={styles.closeButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <X size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {type === 'urgent' && config.recommendedAction && (
          <View style={styles.actionContainer}>
            <View style={styles.actionRow}>
              <Text style={styles.actionLabel}>권장 행동:</Text>
              <View style={styles.actionBadge}>
                <Text style={styles.actionText}>🏃 {config.recommendedAction}</Text>
              </View>
            </View>
          </View>
        )}
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 60, // Adjusted for status bar
    left: 16,
    right: 16,
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
  },
  card: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
  },
  message: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 22,
  },
  closeButton: {
    padding: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  actionContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionLabel: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
    fontWeight: '500',
  },
  actionBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
});
