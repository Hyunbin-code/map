import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Dimensions, LayoutAnimation, UIManager } from 'react-native';
import { KakaoMap } from './Map/KakaoMap';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Navigation, Clock, MapPin, AlertTriangle, Volume2, VolumeX, ArrowUp, ArrowRight, ArrowLeft as ArrowLeftIcon, RotateCcw } from 'lucide-react-native';
import * as Location from 'expo-location';
import NavigationNotificationService from '../services/NavigationNotificationService';
import VoiceService from '../services/VoiceService';
import BatteryOptimizer from '../services/BatteryOptimizer';
import NotificationService from '../services/NotificationService';
import LocationService from '../services/LocationService';
import DecisionEngine from '../services/DecisionEngine';

if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

interface Step {
  type: 'walk' | 'subway' | 'bus' | 'transfer';
  instruction: string;
  detail?: string;
  distance?: number;
  duration: number;
}

interface NavigationViewProps {
  route: any;
  userSpeed: number;
  onStop: () => void;
  currentLocation: { latitude: number; longitude: number };
  destination: { latitude: number; longitude: number };
}

export function NavigationView({
  route,
  userSpeed,
  onStop,
  currentLocation,
  destination,
}: NavigationViewProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [remainingTime, setRemainingTime] = useState(0);
  const [remainingDistance, setRemainingDistance] = useState(0);
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(true);
  const [currentInstruction, setCurrentInstruction] = useState('경로 안내를 시작합니다');
  const [nextTurnDistance, setNextTurnDistance] = useState(0);
  const [currentBearing, setCurrentBearing] = useState(0);
  const [alertMessage, setAlertMessage] = useState('');
  const [alertType, setAlertType] = useState<'info' | 'warning' | 'urgent'>('info');
  const [batteryLevel, setBatteryLevel] = useState(100);
  const [batteryOptimized, setBatteryOptimized] = useState(false);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);

  useEffect(() => {
    const setupLocation = async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setAlertMessage('위치 권한이 거부되었습니다.');
        setAlertType('urgent');
        return;
      }

      const locationSubscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          timeInterval: 1000,
          distanceInterval: 1,
        },
        (newLocation) => {
          setLocation(newLocation);
        }
      );

      NavigationNotificationService.startNavigation('목적지');
      NotificationService.showNavigationNotification('경로 안내 시작', '목적지까지', '안내 중');
    };

    setupLocation();

    // Cleanup
    return () => {
      // if (locationSubscription) { // locationSubscription is not in scope here
      //   locationSubscription.remove();
      // }
      NavigationNotificationService.stopNavigation();
      NotificationService.cancelNavigationNotification();
    };
  }, []);

  const toggleVoice = async () => {
    const newState = !isVoiceEnabled;
    setIsVoiceEnabled(newState);
    await VoiceService.setEnabled(newState);
    if (newState) {
      VoiceService.speakInfo('음성 안내가 켜졌습니다');
    } else {
      VoiceService.stop();
    }
  };

  // Parse route steps to match internal Step interface
  const steps: Step[] = route.steps ? route.steps.map((s: any) => {
    const dist = s.distance ? parseInt(s.distance.replace('m', '').replace('km', ''), 10) * (s.distance.includes('km') ? 1000 : 1) : 0;
    const dur = s.duration ? parseInt(s.duration.replace('분', ''), 10) * 60 : 0;

    return {
      type: s.type,
      instruction: s.line ? `${s.line} 탑승` : s.detail || '이동',
      detail: s.detail,
      distance: dist,
      duration: dur,
    };
  }) : [];

  // 배터리 최적화 초기화
  useEffect(() => {
    BatteryOptimizer.initialize();
    const batteryInterval = setInterval(() => {
      const level = BatteryOptimizer.getBatteryLevelPercent();
      setBatteryLevel(level);
      const isOptimized = level < 20 || BatteryOptimizer.isInLowPowerMode();

      if (isOptimized && !batteryOptimized) {
        setBatteryOptimized(true);
        setAlertType('info');
        setAlertMessage('배터리 절약을 위해 GPS 정확도가 낮아졌습니다');
        // setShowAlert(true); // Removed setShowAlert
        VoiceService.speakInfo('배터리 절약 모드가 활성화되었습니다');
      } else if (!isOptimized && batteryOptimized) {
        setBatteryOptimized(false);
      }
    }, 5000);
    return () => clearInterval(batteryInterval);
  }, [batteryLevel, batteryOptimized]);

  // 실시간 거리 계산 및 업데이트
  useEffect(() => {
    if (!location) return;

    const updateInterval = setInterval(() => {
      // Update remaining distance and time
      const dist = LocationService.calculateDistance(
        { latitude: location.coords.latitude, longitude: location.coords.longitude },
        destination
      );
      setRemainingDistance(dist);
      setRemainingTime(dist / userSpeed);

      // Calculate Bearing & Direction
      if (route.steps && route.steps[currentStepIndex]) {
        // Mock target location for the current step (in real app, this would be the step's end coordinate)
        const targetLoc = {
          latitude: destination.latitude, // Simplified: aiming for destination
          longitude: destination.longitude
        };

        const bearing = LocationService.calculateBearing(
          { latitude: location.coords.latitude, longitude: location.coords.longitude, timestamp: Date.now() },
          { ...targetLoc, timestamp: Date.now() }
        );
        setCurrentBearing(bearing);

        // Determine instruction based on bearing difference (simplified)
        // In a real app, we'd compare current bearing with the bearing of the path segment
        const instruction = LocationService.getDirectionInstruction(location.coords.heading || 0, bearing);

        // Voice Guidance Logic
        if (dist < 50 && dist > 40) {
          // Pre-warning
          if (isVoiceEnabled) VoiceService.speak(`50미터 앞, ${instruction}입니다.`);
        } else if (dist < 20 && dist > 10) {
          // Action
          if (isVoiceEnabled) VoiceService.speak(`잠시 후 ${instruction}입니다.`);
          setCurrentInstruction(instruction);
        }

        // Update Notification
        NotificationService.showNavigationNotification(
          instruction,
          `${Math.round(dist)}m`,
          `${Math.ceil(dist / userSpeed / 60)}분`
        );

        // --- Real-time Decision Engine Integration ---
        // Check for transfer situations (Mocking a transfer scenario for demo)
        // In real app, check if currentStep is a transfer step
        if (route.steps[currentStepIndex]?.type === 'transfer') {
          const decision = DecisionEngine.decideTransfer({
            platformDistance: dist, // Remaining distance to platform
            nextTrainArrival: 120, // Mock: Train arriving in 120s (should come from API)
            stairCount: 2
          }, userSpeed);

          if (decision.urgency === 'HIGH' || decision.urgency === 'MEDIUM') {
            if (isVoiceEnabled) VoiceService.speak(decision.message);
            setAlertMessage(decision.message);
            setAlertType(decision.urgency === 'HIGH' ? 'urgent' : 'warning');
            // setShowAlert(true); // Uncomment if ActionAlert is restored
          }
        }
      }
    }, 1000);
    return () => clearInterval(updateInterval);
  }, [location, destination, userSpeed, currentStepIndex, route, isVoiceEnabled]);

  const minutes = Math.floor(remainingTime / 60);
  const seconds = Math.round(remainingTime % 60);

  const getDirectionIcon = (instruction: string) => {
    switch (instruction) {
      case '좌회전': return <ArrowLeftIcon size={48} color="white" />;
      case '우회전': return <ArrowRight size={48} color="white" />;
      case '유턴': return <RotateCcw size={48} color="white" />;
      default: return <ArrowUp size={48} color="white" />;
    }
  };



  return (
    <View style={styles.container}>
      {/* Map Background */}
      <View style={styles.map}>
        <KakaoMap
          latitude={location?.coords.latitude || currentLocation.latitude}
          longitude={location?.coords.longitude || currentLocation.longitude}
          markers={[{
            id: 'destination',
            latitude: destination.latitude,
            longitude: destination.longitude,
            title: '목적지'
          }]}
          polylines={location ? [{
            coordinates: [
              { latitude: location.coords.latitude, longitude: location.coords.longitude },
              destination
            ],
            strokeColor: '#2563EB',
            strokeWidth: 4
          }] : []}
        />
      </View>

      {/* Top Controls (Floating) */}
      <View style={styles.topControls}>
        <TouchableOpacity
          onPress={onStop}
          style={styles.floatingButton}
          activeOpacity={0.8}
        >
          <ArrowLeft size={24} color="#1f2937" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={toggleVoice}
          style={styles.floatingButton}
          activeOpacity={0.8}
        >
          {isVoiceEnabled ? (
            <Volume2 size={24} color="#1f2937" />
          ) : (
            <VolumeX size={24} color="#9ca3af" />
          )}
        </TouchableOpacity>
      </View>

      {/* Bottom Navigation Card */}
      <View style={styles.bottomCardContainer}>
        <View style={styles.bottomCard}>
          {/* Handle for visual cue */}
          <View style={styles.handle} />

          {/* Primary Instruction */}
          <View style={styles.instructionRow}>
            <View style={[styles.directionIcon, { backgroundColor: '#3b82f6' }]}>
              {getDirectionIcon(currentInstruction)}
            </View>
            <View style={styles.instructionTextContainer}>
              <Text style={styles.instructionMain}>{currentInstruction}</Text>
              {nextTurnDistance > 0 && (
                <Text style={styles.instructionSub}>{nextTurnDistance}m 후</Text>
              )}
            </View>
          </View>

          <View style={styles.divider} />

          {/* Trip Info */}
          <View style={styles.tripInfoRow}>
            <View style={styles.tripInfoItem}>
              <Text style={styles.tripInfoValue}>{minutes}분 {seconds}초</Text>
              <Text style={styles.tripInfoLabel}>남은 시간</Text>
            </View>
            <View style={styles.verticalDivider} />
            <View style={styles.tripInfoItem}>
              <Text style={styles.tripInfoValue}>14:35</Text>
              <Text style={styles.tripInfoLabel}>도착 예정</Text>
            </View>
            <View style={styles.verticalDivider} />
            <View style={styles.tripInfoItem}>
              <Text style={styles.tripInfoValue}>{Math.round(remainingDistance)}m</Text>
              <Text style={styles.tripInfoLabel}>남은 거리</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  topControls: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 20,
  },
  floatingButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  bottomCardContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  bottomCard: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 10,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#e5e7eb',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  instructionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  directionIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  instructionTextContainer: {
    flex: 1,
  },
  instructionMain: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  instructionSub: {
    fontSize: 18,
    color: '#6b7280',
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#f3f4f6',
    marginBottom: 20,
  },
  tripInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tripInfoItem: {
    alignItems: 'center',
    flex: 1,
  },
  tripInfoValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  tripInfoLabel: {
    fontSize: 12,
    color: '#9ca3af',
  },
  verticalDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#e5e7eb',
  },
});
