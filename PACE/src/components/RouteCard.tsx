import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Animated } from 'react-native';
import { Bus, Train, Footprints, Clock, ChevronRight, AlertCircle, Timer } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Reanimated, { FadeInRight } from 'react-native-reanimated';
import { colors, shadows, borderRadius, gradients } from '../styles';
import { useTheme } from '../styles/theme';

export interface RouteStep {
  type: 'walk' | 'bus' | 'subway';
  duration: string;
  distance?: string;
  line?: string;
  detail: string;
}

interface RouteCardProps {
  title: string;
  time: string;
  arrivalTime: string;
  steps: RouteStep[];
  price: string;
  onSelect: () => void;
  badge?: string;
  bestForSeconds?: number; // New prop for countdown
  successProbability?: number; // New prop for success chance
  onTimerEnd?: () => void;
}

export function RouteCard({
  title,
  time,
  arrivalTime,
  steps,
  price,
  onSelect,
  badge,
  bestForSeconds,
  successProbability,
  onTimerEnd
}: RouteCardProps) {
  const theme = useTheme();

  // Local state for countdown text
  const [timeLeft, setTimeLeft] = React.useState(bestForSeconds || 0);

  React.useEffect(() => {
    setTimeLeft(bestForSeconds || 0);
  }, [bestForSeconds]);

  React.useEffect(() => {
    if (timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, bestForSeconds]); // Depend on bestForSeconds to reset if it changes

  // Animation for countdown bar
  const progressAnim = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    if (bestForSeconds) {
      progressAnim.setValue(1);
      Animated.timing(progressAnim, {
        toValue: 0,
        duration: bestForSeconds * 1000,
        useNativeDriver: false,
      }).start(({ finished }) => {
        if (finished && onTimerEnd) {
          onTimerEnd();
        }
      });
    }
  }, [bestForSeconds]);

  // Pulse animation for AI icon
  const pulseAnimation = useRef(new Animated.Value(1)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 1.3,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const handlePressIn = () => {
    Animated.spring(pressScale, {
      toValue: 0.98,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      friction: 3,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };

  const getStepIcon = (type: string) => {
    switch (type) {
      case 'walk':
        return <Footprints size={16} color={theme.textSecondary} />;
      case 'bus':
        return <Bus size={16} color={colors.green[600]} />;
      case 'subway':
        return <Train size={16} color={colors.blue[600]} />;
      default:
        return null;
    }
  };

  const getStepColor = (type: string) => {
    switch (type) {
      case 'walk':
        return { backgroundColor: theme.surfaceHighlight };
      case 'bus':
        return styles.stepBus;
      case 'subway':
        return styles.stepSubway;
      default:
        return { backgroundColor: theme.surfaceHighlight };
    }
  };

  const getProbabilityText = (prob: number) => {
    if (prob >= 90) return '여유';
    if (prob >= 50) return '보통';
    return '빠르게';
  };

  return (
    <Animated.View style={{ transform: [{ scale: pressScale }] }}>
      <TouchableOpacity
        onPress={onSelect}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
        style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <View style={styles.titleContainer}>
              <Text style={[styles.title, { color: theme.textPrimary }]} numberOfLines={1} ellipsizeMode="tail">
                {title}
              </Text>
              {badge && (
                <View style={[styles.badge, { backgroundColor: colors.blue[100] }]}>
                  <Text style={[styles.badgeText, { color: colors.blue[700] }]}>{badge}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.price, { color: theme.textPrimary }]}>{price}</Text>
          </View>

          <View style={styles.headerBottomRow}>
            <View style={styles.badgesContainer}>
              {timeLeft > 0 && (
                <View style={[styles.liveBadge, { backgroundColor: colors.red[300] }]}>
                  <Timer size={12} color={colors.red[600]} style={{ marginRight: 4 }} />
                  <Text style={[styles.liveBadgeText, { color: colors.red[600] }]}>
                    {timeLeft}초 후 변경
                  </Text>
                </View>
              )}
              {successProbability !== undefined && (
                <View style={[
                  styles.badge,
                  {
                    marginLeft: 0,
                    marginRight: 8,
                    backgroundColor: successProbability >= 90 ? colors.green[100] :
                      successProbability >= 50 ? colors.orange[100] : colors.red[300]
                  }
                ]}>
                  <Text style={[
                    styles.badgeText,
                    {
                      color: successProbability >= 90 ? colors.green[600] :
                        successProbability >= 50 ? colors.orange[600] : colors.red[600]
                    }
                  ]}>
                    {getProbabilityText(successProbability)}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.timeRow}>
              <Clock size={16} color={theme.textTertiary} />
              <Text style={[styles.timeText, { color: theme.textSecondary }]}>{time}</Text>
              <Text style={[styles.dot, { color: theme.textTertiary }]}>·</Text>
              <Text style={[styles.timeText, { color: theme.textSecondary }]}>{arrivalTime} 도착</Text>
            </View>
          </View>
        </View>

        {/* Steps */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stepsContainer}>
          {steps.map((step, index) => (
            <Reanimated.View
              key={index}
              entering={FadeInRight.delay(index * 100).duration(400)}
              style={styles.stepWrapper}
            >
              <View style={[styles.stepItem, getStepColor(step.type)]}>
                {getStepIcon(step.type)}
                <Text style={[styles.stepText, { color: theme.textSecondary }]}>
                  {step.line || step.duration}
                </Text>
              </View>
              {index < steps.length - 1 && (
                <Text style={[styles.arrow, { color: theme.textTertiary }]}>→</Text>
              )}
            </Reanimated.View>
          ))}
        </ScrollView>

        {/* AI Insights */}
        <View style={[styles.aiSection, { borderTopColor: theme.border }]}>
          <View style={styles.aiRow}>
            <LinearGradient
              colors={gradients.aiIcon}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.aiIcon}
            >
              <Animated.View style={[styles.aiIconInner, { transform: [{ scale: pulseAnimation }] }]} />
            </LinearGradient>
            <View style={styles.aiContent}>
              <Text style={[styles.aiTitle, { color: theme.secondary }]}>
                당신의 걷기 속도로 예측한 최적 경로입니다
              </Text>
              <Text style={[styles.aiSubtitle, { color: theme.textSecondary }]}>
                신호등 대기 2분 · 날씨 맑음
              </Text>
            </View>
          </View>
        </View>

        {/* Countdown Progress Bar */}
        {bestForSeconds !== undefined && bestForSeconds > 0 && (
          <View style={styles.progressContainer}>
            <Animated.View
              style={[
                styles.progressBar,
                {
                  width: progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%']
                  }),
                  backgroundColor: colors.red[500]
                }
              ]}
            />
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: borderRadius['2xl'],
    padding: 20,
    marginBottom: 16,
    ...shadows.md,
    borderWidth: 1,
  },
  header: {
    flexDirection: 'column',
    marginBottom: 20,
    gap: 8,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.5,
    flexShrink: 1,
  },
  badgesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
    marginLeft: 8,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    marginRight: 8,
  },
  liveBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeText: {
    fontSize: 15,
    fontWeight: '600',
  },
  dot: {
    marginHorizontal: 2,
  },
  price: {
    fontWeight: '600',
    fontSize: 16,
  },
  stepsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 4,
  },
  stepWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginRight: 4,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  stepBus: {
    backgroundColor: colors.green[100],
  },
  stepSubway: {
    backgroundColor: colors.blue[100],
  },
  stepText: {
    fontSize: 13,
    fontWeight: '600',
  },
  arrow: {
    fontSize: 14,
    marginHorizontal: 2,
  },
  aiSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  aiRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  aiIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  aiIconInner: {
    width: 8,
    height: 8,
    backgroundColor: colors.white,
    borderRadius: 4,
  },
  aiContent: {
    flex: 1,
  },
  aiTitle: {
    marginBottom: 4,
    fontWeight: '600',
    fontSize: 14,
  },
  aiSubtitle: {
    fontSize: 13,
  },
  detailButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 8,
  },
  detailButtonText: {
    fontSize: 12,
    marginRight: 4,
  },
  progressContainer: {
    height: 2,
    backgroundColor: colors.gray[200],
    marginTop: 16,
    borderRadius: 1,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
  },
});
