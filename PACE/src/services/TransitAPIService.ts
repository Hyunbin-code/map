import axios from 'axios';
import { BusArrival } from '../types';

// ODsay API 키
const ODSAY_API_KEY = process.env.EXPO_PUBLIC_ODSAY_API_KEY || '';
const BASE_URL = 'https://api.odsay.com/v1/api';

/**
 * ODsay Transit API Service
 * - 전국 대중교통 정보 제공
 * - 무료: 1,000 호출/일 (6개월)
 * - 정확도: ±1-2분
 */
class TransitAPIService {
  private cache = new Map<
    string,
    { data: any; timestamp: number; isStale: boolean }
  >();
  private readonly CACHE_TTL = 30000; // 30초 캐시
  private readonly STALE_TTL = 120000; // 2분
  private revalidatingKeys = new Set<string>();

  /**
   * 대중교통 경로 검색
   * @param origin {lat, lng}
   * @param destination {lat, lng}
   * @param searchType 0: 최적, 1: 최소시간, 2: 최소환승
   */
  async searchRoute(
    origin: { lat: number; lng: number },
    destination: { lat: number; lng: number },
    searchType: number = 0
  ): Promise<any> {
    const cacheKey = `route_${origin.lat},${origin.lng}_${destination.lat},${destination.lng}_${searchType}`;

    // 캐시 확인
    const cached = this.cache.get(cacheKey);
    const now = Date.now();

    if (cached && now - cached.timestamp < this.CACHE_TTL && !cached.isStale) {
      console.log('[ODsay] Fresh cache hit for route search');
      return cached.data;
    }

    if (cached && now - cached.timestamp < this.STALE_TTL) {
      console.log('[ODsay] Stale cache hit - returning stale data and revalidating');

      if (!this.revalidatingKeys.has(cacheKey)) {
        this.revalidateRouteInBackground(cacheKey, origin, destination, searchType);
      }

      return cached.data;
    }

    // 새 데이터 가져오기
    return this.fetchRoute(cacheKey, origin, destination, searchType);
  }

  /**
   * 실제 ODsay API 호출
   */
  private async fetchRoute(
    cacheKey: string,
    origin: { lat: number; lng: number },
    destination: { lat: number; lng: number },
    searchType: number
  ): Promise<any> {
    try {
      if (!ODSAY_API_KEY) {
        console.warn('[ODsay] API key not set, using mock data');
        return this.getMockRouteData();
      }

      const url = `${BASE_URL}/searchPubTransPath`;
      const response = await axios.get(url, {
        params: {
          apiKey: ODSAY_API_KEY,
          SX: origin.lng, // ODsay는 경도(X)가 먼저
          SY: origin.lat,
          EX: destination.lng,
          EY: destination.lat,
          SearchType: searchType,
        },
        timeout: 5000,
      });

      // 응답 검증
      if (response.data.error) {
        throw new Error(response.data.error.msg || 'ODsay API Error');
      }

      const routes = this.parseRouteData(response.data);

      // 캐시 저장
      this.cache.set(cacheKey, {
        data: routes,
        timestamp: Date.now(),
        isStale: false,
      });

      return this.mapToRouteCardFormat(routes);
    } catch (error) {
      console.error('[ODsay] Error fetching route:', error);

      // 캐시가 있으면 오래된 데이터라도 반환
      const cached = this.cache.get(cacheKey);
      if (cached) {
        console.warn('[ODsay] Using stale cache due to error');
        cached.isStale = true;
        return this.mapToRouteCardFormat(cached.data);
      }

      // 에러를 상위로 전파하여 UI에서 처리하도록 함
      throw error;
    }
  }

  /**
   * 백그라운드에서 경로 재검색
   */
  private async revalidateRouteInBackground(
    cacheKey: string,
    origin: { lat: number; lng: number },
    destination: { lat: number; lng: number },
    searchType: number
  ): Promise<void> {
    this.revalidatingKeys.add(cacheKey);

    try {
      await this.fetchRoute(cacheKey, origin, destination, searchType);
      console.log('[ODsay] Background revalidation completed');
    } catch (error) {
      console.error('[ODsay] Background revalidation failed', error);

      const cached = this.cache.get(cacheKey);
      if (cached) {
        cached.isStale = true;
      }
    } finally {
      this.revalidatingKeys.delete(cacheKey);
    }
  }

  /**
   * ODsay 응답 데이터 파싱
   */
  private parseRouteData(rawData: any): any[] {
    if (!rawData || !rawData.result || !rawData.result.path) {
      return [];
    }

    const paths = rawData.result.path;

    return paths.map((path: any) => ({
      pathType: path.pathType, // 1: 지하철, 2: 버스, 3: 혼합
      totalTime: path.info.totalTime, // 총 소요시간 (분)
      totalDistance: path.info.totalDistance, // 총 거리 (m)
      formattedDistance: path.info.totalDistance >= 1000
        ? `${(path.info.totalDistance / 1000).toFixed(1)}km`
        : `${path.info.totalDistance}m`,
      totalWalk: path.info.totalWalk, // 총 도보 거리 (m)
      payment: path.info.payment, // 요금
      busTransitCount: path.info.busTransitCount || 0,
      subwayTransitCount: path.info.subwayTransitCount || 0,
      firstStartStation: path.info.firstStartStation,
      lastEndStation: path.info.lastEndStation,

      // 상세 경로
      subPath: (path.subPath || []).map((sub: any) => ({
        trafficType: sub.trafficType, // 1: 지하철, 2: 버스, 3: 도보
        distance: sub.distance || 0,
        sectionTime: sub.sectionTime || 0,
        startName: sub.startName || '',
        endName: sub.endName || '',
        lane: sub.lane && sub.lane.length > 0 ? {
          name: sub.lane[0]?.name || '',
          subwayCode: sub.lane[0]?.subwayCode,
        } : null,
        busNo: sub.lane && sub.lane.length > 0 ? sub.lane[0]?.busNo : null,
        stationCount: sub.stationCount || 0,
      })),
    }));
  }

  /**
   * ODsay 데이터를 RouteCard 형식으로 변환
   */
  private mapToRouteCardFormat(odsayRoutes: any[]): any[] {
    return odsayRoutes.map((route, index) => {
      const steps = (route.subPath || []).map((sub: any) => {
        let type = 'walk';
        let detail = '';
        let line = '';

        if (sub.trafficType === 1) { // 지하철
          type = 'subway';
          line = sub.lane?.name || '';
          detail = `${sub.startName} → ${sub.endName} (${sub.stationCount}정거장)`;
        } else if (sub.trafficType === 2) { // 버스
          type = 'bus';
          line = sub.busNo || '';
          detail = `${sub.startName} → ${sub.endName} (${sub.stationCount}정거장)`;
        } else { // 도보
          type = 'walk';
          detail = sub.sectionTime ? `${sub.sectionTime}분 소요` : '이동';
        }

        const formatDistance = (dist: number) => {
          if (dist >= 1000) {
            return `${(dist / 1000).toFixed(1)}km`;
          }
          return `${dist}m`;
        };

        return {
          type,
          duration: `${sub.sectionTime}분`,
          distance: formatDistance(sub.distance),
          detail,
          line,
        };
      });

      // 도착 예정 시간 계산 (현재 시간 + 소요 시간)
      const now = new Date();
      now.setMinutes(now.getMinutes() + route.totalTime);
      const arrivalTime = `${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`;

      return {
        id: index + 1,
        title: index === 0 ? '최적 경로' : `경로 ${index + 1}`,
        time: `${route.totalTime}분`,
        arrivalTime,
        steps,
        price: `${route.payment.toLocaleString()}원`,
        badge: index === 0 ? '추천' : undefined,
      };
    });
  }

  /**
   * 정류장별 버스 도착 정보 조회 (실시간)
   */
  async getArrivalInfo(stopId: string, distance?: number): Promise<BusArrival[]> {
    if (!ODSAY_API_KEY) {
      console.warn('[ODsay] API key not set, using mock data');
      return this.getMockArrivalData();
    }

    try {
      const url = `${BASE_URL}/realtimeStation`;
      const response = await axios.get(url, {
        params: {
          apiKey: ODSAY_API_KEY,
          stationID: stopId,
        },
        timeout: 5000,
      });

      if (response.data.error) {
        console.warn('[ODsay] API Error:', response.data.error.msg);
        return this.getMockArrivalData(); // Fallback to mock on error
      }

      const realData = response.data.result && response.data.result.real;
      if (!realData || !Array.isArray(realData)) {
        return this.getMockArrivalData(); // No real-time data available
      }

      return realData.map((item: any) => ({
        busNumber: item.routeNm,
        routeId: item.routeId,
        arrivalMessage1: item.arrival1.msg,
        arrivalTimeMinutes1: Math.floor(item.arrival1.sec / 60),
        stationsLeft1: item.arrival1.stationCnt,
        congestion1: this.mapCongestion(item.arrival1.congestion),
        arrivalMessage2: item.arrival2?.msg,
        arrivalTimeMinutes2: item.arrival2 ? Math.floor(item.arrival2.sec / 60) : undefined,
        stationsLeft2: item.arrival2?.stationCnt,
        congestion2: item.arrival2 ? this.mapCongestion(item.arrival2.congestion) : undefined,
        routeType: item.routeType, // e.g., "간선", "지선"
        firstTime: '05:00', // API often doesn't provide this in realtime, fallback
        lastTime: '23:30',
        interval: 10, // Default interval if not provided (ODsay realtime often lacks this, might need static call to supplement)
      }));

    } catch (error) {
      console.error('[ODsay] Error fetching arrival info:', error);
      return this.getMockArrivalData();
    }
  }

  private mapCongestion(congestion: number): 'UNKNOWN' | 'LOW' | 'MEDIUM' | 'HIGH' {
    // ODsay congestion: 0: 없음, 1: 여유, 2: 보통, 3: 혼잡, 4: 매우혼잡
    switch (congestion) {
      case 1: return 'LOW';
      case 2: return 'MEDIUM';
      case 3: return 'HIGH';
      case 4: return 'HIGH';
      default: return 'UNKNOWN';
    }
  }

  /**
   * Mock 도착 데이터 (Fallback)
   */
  private getMockArrivalData(): BusArrival[] {
    return [
      {
        busNumber: '146',
        routeId: 'mock-route-1',
        arrivalMessage1: '3분 후 도착',
        arrivalTimeMinutes1: 3,
        stationsLeft1: 2,
        congestion1: 'MEDIUM',
        arrivalMessage2: '15분 후 도착',
        arrivalTimeMinutes2: 15,
        stationsLeft2: 5,
        congestion2: 'LOW',
        routeType: '간선',
        firstTime: '0500',
        lastTime: '2359',
        interval: 10,
      },
    ];
  }

  /**
   * 캐시 초기화
   */
  clearCache(): void {
    this.cache.clear();
    console.log('[ODsay] Cache cleared');
  }

  /**
   * 캐시 통계
   */
  getCacheStats() {
    return {
      size: this.cache.size,
      revalidating: this.revalidatingKeys.size,
    };
  }
}

export default new TransitAPIService();
