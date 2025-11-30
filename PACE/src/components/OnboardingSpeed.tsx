import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, LayoutAnimation, Platform, UIManager, Animated } from 'react-native';
import { Footprints, Timer, Zap, CheckCircle, Play, ChevronRight } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

interface OnboardingSpeedProps {
  onComplete: (speed: number) => void;
}

type MovementMode = 'walking' | 'fast_walking' | 'running';

export function OnboardingSpeed({ onComplete }: OnboardingSpeedProps) {
  const [step, setStep] = useState<'welcome' | 'mode_selection' | 'instruction' | 'countdown' | 'measuring' | 'result'>('welcome');
  const [selectedMode, setSelectedMode] = useState<MovementMode>('walking');
  const [progress, setProgress] = useState(0);
  const [measuredSpeed, setMeasuredSpeed] = useState(0);
  const [countdown, setCountdown] = useState(3);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const changeStep = (newStep: typeof step) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setStep(newStep);
  };

  useEffect(() => {
    if (step === 'countdown') {
      let count = 3;
      setCountdown(3);

      const timer = setInterval(() => {
        count -= 1;
        if (count < 1) {
          clearInterval(timer);
          changeStep('measuring');
        } else {
          setCountdown(count);
          // Pulse animation for countdown
          Animated.sequence([
            Animated.timing(scaleAnim, { toValue: 1.2, duration: 100, useNativeDriver: true }),
            Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true })
          ]).start();
        }
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [step]);

  useEffect(() => {
    if (step === 'measuring') {
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            changeStep('result');

            // Simulate measured speed based on mode
            let baseSpeed = 1.2;
            let variance = 0.2;

            switch (selectedMode) {
              case 'walking':
                baseSpeed = 1.2; // ~4.3 km/h
                break;
              case 'fast_walking':
                baseSpeed = 1.6; // ~5.8 km/h
                break;
              case 'running':
                baseSpeed = 2.5; // ~9.0 km/h
                break;
            }

            const randomVariance = (Math.random() * variance * 2) - variance;
            const speed = baseSpeed + randomVariance;
            setMeasuredSpeed(parseFloat(speed.toFixed(2)));
            return 100;
          }
          return prev + 1; // 10 seconds total (100 ticks * 100ms)
        });
      }, 100); // 100ms * 100 = 10000ms = 10s

      return () => clearInterval(interval);
    }
  }, [step, selectedMode]);

  const getModeInfo = (mode: MovementMode) => {
    switch (mode) {
      case 'walking': return { label: '걷기', emoji: '🚶', desc: '평소 걷는 속도' };
      case 'fast_walking': return { label: '빠른 걸음', emoji: '🏃‍♂️', desc: '약속에 늦었을 때' };
      case 'running': return { label: '달리기', emoji: '🏃‍♀️', desc: '운동하거나 급할 때' };
    }
  };

  const renderWelcome = () => (
    <View style={styles.contentContainer}>
      <View style={styles.header}>
        <LinearGradient
          colors={['#06b6d4', '#3b82f6']}
          style={styles.iconContainer}
        >
          <Footprints size={48} color="white" />
        </LinearGradient>
        <Text style={styles.title}>PACE에 오신 것을 환영합니다</Text>
        <Text style={styles.subtitle}>
          당신의 이동 속도를 측정하여{'\n'}맞춤형 길안내를 제공합니다
        </Text>
      </View>

      <TouchableOpacity
        onPress={() => changeStep('mode_selection')}
        style={styles.buttonShadow}
      >
        <LinearGradient
          colors={['#06b6d4', '#3b82f6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.button}
        >
          <Text style={styles.buttonText}>시작하기</Text>
        </LinearGradient>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => onComplete(1.2)}
        style={styles.secondaryButton}
      >
        <Text style={styles.secondaryButtonText}>나중에 하기 (기본값 사용)</Text>
      </TouchableOpacity>
    </View>
  );

  const renderModeSelection = () => (
    <View style={styles.contentContainer}>
      <Text style={styles.stepTitle}>어떤 속도를 측정할까요?</Text>
      <Text style={styles.stepSubtitle}>주로 이용하는 이동 방식을 선택해주세요</Text>

      <View style={styles.modeList}>
        {(['walking', 'fast_walking', 'running'] as MovementMode[]).map((mode) => {
          const info = getModeInfo(mode);
          const isSelected = selectedMode === mode;

          return (
            <TouchableOpacity
              key={mode}
              onPress={() => setSelectedMode(mode)}
              style={[
                styles.modeCard,
                isSelected && styles.modeCardSelected
              ]}
            >
              <View style={styles.modeIcon}>
                <Text style={{ fontSize: 24 }}>{info.emoji}</Text>
              </View>
              <View style={styles.modeInfo}>
                <Text style={[styles.modeLabel, isSelected && styles.textSelected]}>{info.label}</Text>
                <Text style={[styles.modeDesc, isSelected && styles.textSelected]}>{info.desc}</Text>
              </View>
              {isSelected && <CheckCircle size={20} color="#3b82f6" />}
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        onPress={() => changeStep('instruction')}
        style={[styles.buttonShadow, { marginTop: 20 }]}
      >
        <LinearGradient
          colors={['#06b6d4', '#3b82f6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.button}
        >
          <Text style={styles.buttonText}>다음</Text>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );

  const renderInstruction = () => (
    <View style={styles.contentContainer}>
      <View style={styles.instructionCard}>
        <View style={styles.instructionIcon}>
          <Timer size={40} color="#3b82f6" />
        </View>
        <Text style={styles.instructionTitle}>10초 동안 이동합니다</Text>
        <Text style={styles.instructionText}>
          시작 버튼을 누르면 3초 카운트다운 후{'\n'}
          측정이 시작됩니다.{'\n\n'}
          핸드폰을 들고 평소처럼{'\n'}
          <Text style={{ fontWeight: 'bold', color: '#3b82f6' }}>{getModeInfo(selectedMode).label}</Text>
          으로 이동해주세요.
        </Text>
      </View>

      <TouchableOpacity
        onPress={() => changeStep('countdown')}
        style={styles.buttonShadow}
      >
        <LinearGradient
          colors={['#06b6d4', '#3b82f6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.button}
        >
          <Text style={styles.buttonText}>측정 시작</Text>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );

  const renderCountdown = () => (
    <View style={[styles.contentContainer, { alignItems: 'center', justifyContent: 'center' }]}>
      <Animated.Text style={[styles.countdownText, { transform: [{ scale: scaleAnim }] }]}>
        {countdown}
      </Animated.Text>
      <Text style={styles.countdownLabel}>준비하세요!</Text>
    </View>
  );

  const renderMeasuring = () => (
    <View style={[styles.contentContainer, { alignItems: 'center' }]}>
      <View style={styles.measuringIconContainer}>
        <LinearGradient
          colors={['#06b6d4', '#3b82f6']}
          style={StyleSheet.absoluteFill}
        />
        <Footprints size={56} color="white" />
      </View>
      <Text style={styles.title}>측정 중...</Text>
      <Text style={styles.subtitle}>
        {getModeInfo(selectedMode).label}으로 이동해주세요
      </Text>

      <View style={styles.progressCard}>
        <View style={styles.progressInfo}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>남은 시간</Text>
            <Text style={styles.progressValue}>{Math.ceil((100 - progress) / 10)}초</Text>
          </View>
          <View style={styles.progressBarBg}>
            <LinearGradient
              colors={['#06b6d4', '#3b82f6']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ width: `${progress}%`, height: '100%' }}
            />
          </View>
        </View>
      </View>
    </View>
  );

  const renderResult = () => (
    <View style={[styles.contentContainer, { alignItems: 'center' }]}>
      <View style={styles.header}>
        <LinearGradient
          colors={['#10b981', '#06b6d4']}
          style={styles.iconContainer}
        >
          <CheckCircle size={56} color="white" />
        </LinearGradient>
        <Text style={styles.title}>측정 완료!</Text>
      </View>

      <View style={styles.resultCard}>
        <Text style={styles.resultLabel}>측정된 {getModeInfo(selectedMode).label} 속도</Text>
        <View style={styles.speedValueContainer}>
          <Text style={styles.speedValue}>{measuredSpeed}</Text>
          <Text style={styles.speedUnit}>m/s</Text>
        </View>

        <View style={styles.resultComparison}>
          <Text style={styles.comparisonText}>
            성인 평균 {getModeInfo(selectedMode).label} 속도보다{'\n'}
            <Text style={{ fontWeight: 'bold', color: '#059669' }}>
              {measuredSpeed > (selectedMode === 'running' ? 2.5 : 1.2) ? '빠른 편' : '비슷한 편'}
            </Text>
            입니다.
          </Text>
        </View>
      </View>

      <TouchableOpacity
        onPress={() => onComplete(measuredSpeed)}
        style={styles.buttonShadow}
      >
        <LinearGradient
          colors={['#10b981', '#06b6d4']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.button}
        >
          <Text style={styles.buttonText}>PACE 시작하기</Text>
        </LinearGradient>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => changeStep('mode_selection')}
        style={styles.secondaryButton}
      >
        <Text style={styles.secondaryButtonText}>다시 측정하기</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <LinearGradient
      colors={['#ecfeff', '#ffffff', '#eff6ff']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      {step === 'welcome' && renderWelcome()}
      {step === 'mode_selection' && renderModeSelection()}
      {step === 'instruction' && renderInstruction()}
      {step === 'countdown' && renderCountdown()}
      {step === 'measuring' && renderMeasuring()}
      {step === 'result' && renderResult()}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentContainer: {
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: '#06b6d4',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#4b5563',
    textAlign: 'center',
    lineHeight: 24,
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  stepSubtitle: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 32,
    textAlign: 'center',
  },
  buttonShadow: {
    width: '100%',
    borderRadius: 16,
    shadowColor: '#06b6d4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
    marginTop: 24,
  },
  button: {
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 16,
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  secondaryButton: {
    width: '100%',
    marginTop: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#6b7280',
    fontSize: 16,
    fontWeight: '500',
  },
  modeList: {
    width: '100%',
    gap: 12,
  },
  modeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  modeCardSelected: {
    borderColor: '#3b82f6',
    backgroundColor: '#eff6ff',
  },
  modeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  modeInfo: {
    flex: 1,
  },
  modeLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  modeDesc: {
    fontSize: 14,
    color: '#6b7280',
  },
  textSelected: {
    color: '#1d4ed8',
  },
  instructionCard: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    width: '100%',
  },
  instructionIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  instructionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 16,
    textAlign: 'center',
  },
  instructionText: {
    fontSize: 16,
    color: '#4b5563',
    textAlign: 'center',
    lineHeight: 24,
  },
  countdownText: {
    fontSize: 120,
    fontWeight: 'bold',
    color: '#3b82f6',
    marginBottom: 24,
  },
  countdownLabel: {
    fontSize: 24,
    color: '#6b7280',
    fontWeight: '500',
  },
  measuringIconContainer: {
    width: 112,
    height: 112,
    borderRadius: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    overflow: 'hidden',
    shadowColor: '#06b6d4',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  progressCard: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    marginBottom: 32,
    marginTop: 32,
  },
  progressInfo: {
    width: '100%',
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressLabel: {
    color: '#4b5563',
    fontWeight: '500',
  },
  progressValue: {
    color: '#0891b2',
    fontWeight: 'bold',
  },
  progressBarBg: {
    height: 10,
    backgroundColor: '#f3f4f6',
    borderRadius: 999,
    overflow: 'hidden',
  },
  resultCard: {
    width: '100%',
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    marginBottom: 24,
  },
  resultLabel: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 16,
  },
  speedValueContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginBottom: 24,
  },
  speedValue: {
    fontSize: 56,
    fontWeight: 'bold',
    color: '#111827',
  },
  speedUnit: {
    fontSize: 24,
    color: '#6b7280',
    fontWeight: '500',
  },
  resultComparison: {
    backgroundColor: '#ecfdf5',
    padding: 16,
    borderRadius: 12,
    width: '100%',
  },
  comparisonText: {
    color: '#065f46',
    textAlign: 'center',
    lineHeight: 22,
  },
});
