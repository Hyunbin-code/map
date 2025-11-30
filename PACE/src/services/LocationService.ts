import * as ExpoLocation from 'expo-location';
import { Location } from '../types';
import { useStore } from '../stores/useStore';
import { calculateDistance } from '../utils/distance';
import BatteryOptimizer from './BatteryOptimizer';

class LocationService {
  private static instance: LocationService;
  private watchId: ExpoLocation.LocationSubscription | null = null;
  private currentLocation: Location | null = null;
  private isBatteryOptimizationEnabled = false;

  private constructor() { }

  static getInstance(): LocationService {
    if (!LocationService.instance) {
      LocationService.instance = new LocationService();
    }
    return LocationService.instance;
  }

  async getCurrentLocation(): Promise<Location> {
    const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Permission to access location was denied');
    }

    const location = await ExpoLocation.getCurrentPositionAsync({
      accuracy: ExpoLocation.Accuracy.High,
    });

    const coords = {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
    };
    this.currentLocation = coords;
    return coords;
  }

  /**
   * 두 지점 간의 거리 계산(미터 단위) - utils / distance.ts 사용
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    return calculateDistance(lat1, lon1, lat2, lon2);
  }


  /**
   * 두 지점 간 방위각(Bearing) 계산 (0~360도)
   */
  calculateBearing(start: Location, end: Location): number {
    const startLat = (start.latitude * Math.PI) / 180;
    const startLng = (start.longitude * Math.PI) / 180;
    const endLat = (end.latitude * Math.PI) / 180;
    const endLng = (end.longitude * Math.PI) / 180;

    const y = Math.sin(endLng - startLng) * Math.cos(endLat);
    const x =
      Math.cos(startLat) * Math.sin(endLat) -
      Math.sin(startLat) * Math.cos(endLat) * Math.cos(endLng - startLng);

    const bearing = (Math.atan2(y, x) * 180) / Math.PI;
    return (bearing + 360) % 360;
  }

  /**
   * 방향 지시어 반환 (직진, 좌회전, 우회전 등)
   */
  getDirectionInstruction(currentBearing: number, targetBearing: number): string {
    let diff = targetBearing - currentBearing;
    if (diff < -180) diff += 360;
    if (diff > 180) diff -= 360;

    if (Math.abs(diff) < 45) {
      return '직진';
    } else if (diff >= 45 && diff < 135) {
      return '우회전';
    } else if (diff >= -135 && diff <= -45) {
      return '좌회전';
    } else {
      return '유턴';
    }
  }

  /**
   * GPS 정확도를 문자열로 변환
   */
  private getAccuracyString(accuracy: ExpoLocation.Accuracy): string {
    switch (accuracy) {
      case ExpoLocation.Accuracy.Lowest:
        return 'Lowest';
      case ExpoLocation.Accuracy.Low:
        return 'Low';
      case ExpoLocation.Accuracy.Balanced:
        return 'Balanced';
      case ExpoLocation.Accuracy.High:
        return 'High';
      case ExpoLocation.Accuracy.Highest:
        return 'Highest';
      case ExpoLocation.Accuracy.BestForNavigation:
        return 'BestForNavigation';
      default:
        return 'Unknown';
    }
  }

  /**
   * 배터리 최적화 활성화 여부
   */
  isBatteryOptimizationActive(): boolean {
    return this.isBatteryOptimizationEnabled;
  }

  /**
   * 현재 배터리 최적화 상태 가져오기
   */
  getBatteryOptimizationStatus(): {
    enabled: boolean;
    batteryLevel?: string;
    accuracy?: string;
    timeInterval?: number;
    distanceInterval?: number;
  } {
    if (!this.isBatteryOptimizationEnabled) {
      return { enabled: false };
    }

    return {
      enabled: true,
      ...BatteryOptimizer.getOptimizationSummary(),
    };
  }
}

export default new LocationService();
