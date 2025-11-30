import { Decision } from '../types';

interface DecisionParams {
  distance: number; // 미터
  busArrivalTime: number; // 초
  signalWaitTimes: number[]; // 초 배열
  nextBusInterval?: number; // 다음 버스 배차 간격 (분)
}

interface TransferParams {
  platformDistance: number; // 미터
  nextTrainArrival: number; // 초
  stairCount?: number; // 계단/에스컬레이터 개수 (기본값: 2)
}

class KalmanFilter {
  private R = 1; // Process noise
  private Q = 1; // Measurement noise
  private A = 1; // State vector
  private B = 0; // Control vector
  private C = 1; // Measurement vector
  private x: number; // Estimated value
  private p: number; // Estimation error covariance

  constructor(initialValue: number, processNoise: number = 1, measurementNoise: number = 1) {
    this.x = initialValue;
    this.p = 1;
    this.R = processNoise;
    this.Q = measurementNoise;
  }

  filter(measurement: number): number {
    // Prediction
    const predX = this.A * this.x + this.B;
    const predP = this.A * this.p * this.A + this.R;

    // Correction
    const K = (predP * this.C) / (this.C * predP * this.C + this.Q);
    this.x = predX + K * (measurement - (this.C * predX));
    this.p = (1 - K * this.C) * predP;

    return this.x;
  }
}

class DecisionEngine {
  private readonly SAFETY_MARGIN = 30; // 30초 안전 마진
  private readonly DEFAULT_WALK_SPEED = 1.2; // 기본 보행 속도 (m/s)

  // Thresholds
  private readonly RUN_THRESHOLD = 30;
  private readonly WALK_FAST_THRESHOLD = 60;

  // Penalties
  private readonly STAIR_PENALTY = 15; // seconds per stair
  private readonly TRANSFER_SAFETY_MARGIN = 20; // seconds

  private speedFilter = new KalmanFilter(1.2, 0.1, 2); // Initialize Kalman Filter

  /**
   * 필요한 총 이동 시간 계산
   */
  calculateRequiredTime(
    distance: number,
    signalWaitTimes: number[],
    userSpeed: number = this.DEFAULT_WALK_SPEED
  ): number {
    // Kalman Filter 적용 (속도 안정화)
    const smoothedSpeed = this.speedFilter.filter(userSpeed);

    // 순수 이동 시간 (사용자 속도 적용)
    const walkTime = distance / smoothedSpeed;

    // 신호 대기 시간 합산
    const totalSignalWait = signalWaitTimes.reduce((sum, wait) => sum + wait, 0);

    // 안전 마진 추가
    return walkTime + totalSignalWait + this.SAFETY_MARGIN;
  }

  /**
   * 행동 결정 (핵심 알고리즘)
   */
  /**
   * 행동 결정 (핵심 알고리즘)
   */
  decide(params: DecisionParams, userSpeed?: number): Decision {
    const { distance, busArrivalTime, signalWaitTimes, nextBusInterval = 10 } = params;

    const requiredTime = this.calculateRequiredTime(distance, signalWaitTimes, userSpeed);
    const timeDiff = busArrivalTime - requiredTime;

    // 배차 간격에 따른 긴급도 가중치 (배차 간격이 길수록 긴급함)
    // 5분 미만: 여유, 15분 초과: 매우 긴급
    const intervalUrgencyMultiplier = nextBusInterval > 15 ? 1.5 : (nextBusInterval < 5 ? 0.5 : 1.0);

    if (timeDiff < 0) {
      // 버스를 놓칠 상황
      const isCriticalMiss = nextBusInterval > 20;

      if (isCriticalMiss) {
        return {
          action: 'MISSED',
          message: '😢 이번 버스는 놓쳤어요',
          detail: `다음 버스까지 ${nextBusInterval}분... 다른 경로를 찾아볼까요?`,
          urgency: 'HIGH',
          color: '#666666',
          vibrate: true,
        };
      } else {
        return {
          action: 'WAIT_NEXT',
          message: '⏳ 다음 버스를 타세요',
          detail: `괜찮아요! ${nextBusInterval}분 뒤에 또 옵니다`,
          urgency: 'INFO',
          color: '#4A90E2', // Blue for info
          vibrate: false,
        };
      }
    }

    // 뛰어야 하는 상황 판단
    if (timeDiff < this.RUN_THRESHOLD * intervalUrgencyMultiplier) {
      // 배차 간격이 짧으면(5분 미만) 굳이 뛰지 않도록 유도
      if (nextBusInterval < 5 && timeDiff > 10) {
        return {
          action: 'WALK_FAST',
          message: '🚶 조금 서두르세요',
          detail: `다음 버스도 금방 옵니다 (${nextBusInterval}분)`,
          urgency: 'MEDIUM',
          color: '#FF9900',
          vibrate: true,
          sound: 'normal.mp3',
        };
      }

      return {
        action: 'RUN',
        message: '🏃 지금 빠르게 이동하세요!',
        detail: `${Math.floor(distance)}m 남음, ${Math.floor(timeDiff)}초 여유 (놓치면 ${nextBusInterval}분 대기)`,
        urgency: 'HIGH',
        color: '#FF4444',
        vibrate: true,
        sound: 'urgent.mp3',
        voiceAlert: true,
      };
    } else if (timeDiff < this.WALK_FAST_THRESHOLD) {
      // 빠르게 걷기
      return {
        action: 'WALK_FAST',
        message: '🚶 조금 서두르세요',
        detail: `${Math.floor(timeDiff)}초 여유`,
        urgency: 'MEDIUM',
        color: '#FF9900',
        vibrate: true,
        sound: 'normal.mp3',
      };
    } else {
      // 여유있음
      return {
        action: 'WALK_NORMAL',
        message: '✅ 여유있게 가세요',
        detail: `${Math.floor(timeDiff / 60)}분 ${Math.floor(timeDiff % 60)}초 여유`,
        urgency: 'LOW',
        color: '#00CC66',
        vibrate: false,
      };
    }
  }

  /**
   * 환승 타이밍 결정
   */
  decideTransfer(params: TransferParams, userSpeed?: number): Decision {
    const { platformDistance, nextTrainArrival, stairCount = 2 } = params;

    // 환승 시간 계산
    const transferTime = this.calculateTransferTime(platformDistance, stairCount, userSpeed);

    if (nextTrainArrival < transferTime) {
      return {
        action: 'WAIT_NEXT',
        message: '⏳ 다음 열차를 이용하세요',
        detail: '현재 열차는 놓칠 확률이 높습니다',
        urgency: 'INFO',
        color: '#666666',
        vibrate: false,
      };
    } else if (nextTrainArrival - transferTime < this.RUN_THRESHOLD) {
      return {
        action: 'RUN',
        message: '🏃 빠르게 환승하세요!',
        detail: `${Math.floor(platformDistance)}m 이동`,
        urgency: 'HIGH',
        color: '#FF4444',
        vibrate: true,
      };
    } else {
      return {
        action: 'WALK_NORMAL',
        message: '✅ 여유있게 환승하세요',
        detail: `${Math.floor((nextTrainArrival - transferTime) / 60)}분 여유`,
        urgency: 'LOW',
        color: '#00CC66',
        vibrate: false,
      };
    }
  }

  /**
   * 환승 시간 계산
   */
  private calculateTransferTime(
    distance: number,
    stairCount: number,
    userSpeed: number = this.DEFAULT_WALK_SPEED
  ): number {
    // Kalman Filter 적용
    const smoothedSpeed = this.speedFilter.filter(userSpeed);

    const baseTime = distance / smoothedSpeed;
    const stairPenalty = stairCount * this.STAIR_PENALTY;
    const safetyMargin = this.TRANSFER_SAFETY_MARGIN;

    return Math.ceil(baseTime + stairPenalty + safetyMargin);
  }
}

export default new DecisionEngine();
