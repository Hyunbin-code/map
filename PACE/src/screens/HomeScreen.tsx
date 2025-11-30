import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  LayoutAnimation,
  UIManager,
  Animated,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import KakaoMap from '../components/Map';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Settings } from 'lucide-react-native';

import { OnboardingSpeed } from '../components/OnboardingSpeed';
import { ConsentModal } from '../components/ConsentModal';
import { SearchBar } from '../components/SearchBar';
import { RouteComparison } from '../components/RouteComparison';
import { NavigationView } from '../components/NavigationView';
import { QuickActions } from '../components/QuickActions';
import { MapControls } from '../components/MapControls';
import { useStore } from '../stores/useStore';
import LocationService from '../services/LocationService';
import WeatherService, { WeatherData } from '../services/WeatherService';
import { colors, shadows, gradients } from '../styles';
import { useNavigation } from '@react-navigation/native';
import HapticService from '../services/HapticService';
import { useTheme } from '../styles/theme';

import RouteOptimizer from '../services/RouteOptimizer';
import { OptimizedRoute } from '../types';
import TransitAPIService from '../services/TransitAPIService';
import KakaoMapService from '../services/KakaoMapService';
import { RouteListSheet } from '../components/home/RouteListSheet';
import { SelectedRouteSheet } from '../components/home/SelectedRouteSheet';

if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

interface SearchQuery {
  from: string;
  to: string;
}

export default function HomeScreen() {
  const navigation = useNavigation();
  const theme = useTheme();

  const [showOnboarding, setShowOnboarding] = useState(false);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<OptimizedRoute | null>(null);
  const [optimizedRoutes, setOptimizedRoutes] = useState<OptimizedRoute[]>([]);
  const [isNavigating, setIsNavigating] = useState(false);
  const [searchQuery, setSearchQuery] = useState<SearchQuery>({ from: '현재 위치', to: '' });
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [showComparison, setShowComparison] = useState(false);
  const locationButtonScale = useRef(new Animated.Value(1)).current;
  const [routes, setRoutes] = useState<OptimizedRoute[]>([]);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const {
    userLocation,
    setUserLocation,
    addFavorite,
    loadFavorites,
    addSearchHistory,
    loadSearchHistory,
    mapType,
    userSpeed,
    setUserSpeed,
  } = useStore();

  const [showConsent, setShowConsent] = useState(false);

  useEffect(() => {
    const checkFirstLaunch = async () => {
      const hasConsented = await AsyncStorage.getItem('timeright_consented');
      if (!hasConsented) {
        setShowConsent(true);
      } else {
        // If consented, check onboarding
        if (userSpeed === null) {
          setShowOnboarding(true);
        }
      }
    };
    checkFirstLaunch();
  }, [userSpeed]);

  useEffect(() => {
    const initializeLocation = async () => {
      try {
        const location = await LocationService.getCurrentLocation();
        const coords = {
          latitude: location?.latitude || 37.5665,
          longitude: location?.longitude || 126.9780,
        };
        setUserLocation(coords);

        // 날씨 정보 로드
        const weatherData = await WeatherService.getCurrentWeather(
          coords.latitude,
          coords.longitude
        );
        setWeather(weatherData);
      } catch (error) {
        console.error('Error getting location:', error);
        // Fallback to Seoul coordinates
        const fallbackCoords = {
          latitude: 37.5665,
          longitude: 126.978,
        };
        setUserLocation(fallbackCoords);

        // Fallback 위치로 날씨 정보 로드
        try {
          const weatherData = await WeatherService.getCurrentWeather(
            fallbackCoords.latitude,
            fallbackCoords.longitude
          );
          setWeather(weatherData);
        } catch (weatherError) {
          console.error('Error getting weather:', weatherError);
        }
      }
    };
    const init = async () => {
      // 1. Load local data immediately (Fast)
      loadFavorites();
      loadSearchHistory();

      // 2. Show UI immediately (Optimistic UI)
      setIsLoading(false);

      // 3. Fetch location in background (Slow)
      // This will update the map center when it completes
      initializeLocation();
    };
    init();
  }, []);

  // Route Fetching & Optimization
  useEffect(() => {
    const fetchRoutes = async () => {
      if (!searchQuery.from || !searchQuery.to) return;

      setIsLoading(true);
      try {
        let origin = {
          lat: userLocation?.latitude || 37.5665,
          lng: userLocation?.longitude || 126.9780
        };
        let dest = { lat: 37.5088, lng: 127.0632 }; // Default fallback

        // 1. Geocode Origin (if not "Current Location")
        if (searchQuery.from !== '현재 위치') {
          const fromResults = await KakaoMapService.searchKeyword(searchQuery.from);
          if (fromResults.length > 0) {
            origin = { lat: parseFloat(fromResults[0].y), lng: parseFloat(fromResults[0].x) };
          }
        }

        // 2. Geocode Destination
        const toResults = await KakaoMapService.searchKeyword(searchQuery.to);
        if (toResults.length > 0) {
          dest = { lat: parseFloat(toResults[0].y), lng: parseFloat(toResults[0].x) };
        }

        // 3. Fetch Routes
        const rawRoutes = await TransitAPIService.searchRoute(origin, dest);

        // 4. Optimize Routes
        const optimized = RouteOptimizer.optimizeRoutes(rawRoutes, userSpeed || 1.2);
        setOptimizedRoutes(optimized);
        setRoutes(optimized);

      } catch (error) {
        console.warn('Error fetching routes:', error);
        if (error instanceof Error) {
          Alert.alert('경로 검색 실패', error.message);
        } else {
          Alert.alert('경로 검색 실패', '알 수 없는 오류가 발생했습니다.');
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchRoutes();
  }, [searchQuery, userLocation, userSpeed, refreshTrigger]);

  const handleConsentComplete = async (consents: any) => {
    try {
      await AsyncStorage.setItem('pace_consented', 'true');
      await AsyncStorage.setItem('pace_consent_data', JSON.stringify({
        ...consents,
        timestamp: Date.now()
      }));
      setShowConsent(false);

      // Start onboarding after consent
      if (userSpeed === null) {
        setShowOnboarding(true);
      }
    } catch (error) {
      console.error('Error saving consent:', error);
    }
  };

  const handleOnboardingComplete = async (speed: number) => {
    try {
      await AsyncStorage.setItem('timeright_onboarded', 'true');
      await AsyncStorage.setItem('timeright_user_speed', speed.toString());
      setUserSpeed(speed);
      setHasCompletedOnboarding(true);
      setShowOnboarding(false);
    } catch (error) {
      console.error('Error saving onboarding:', error);
    }
  };

  const handleSearch = (query: SearchQuery) => {
    setSearchQuery(query);
    if (query.from && query.to) {
      addSearchHistory(query.from, query.to);
    }
  };

  const handleAddFavorite = () => {
    if (searchQuery.from && searchQuery.to) {
      addFavorite({
        name: searchQuery.to,
        address: searchQuery.to,
        latitude: 0,
        longitude: 0,
        icon: 'map-pin'
      });
    }
  };

  const handleStartNavigation = (route: any) => {
    LayoutAnimation.configureNext({
      duration: 400,
      update: { type: LayoutAnimation.Types.spring, springDamping: 0.7 },
    });
    setSelectedRoute(route);
    setIsNavigating(true);
    handleCenterMap();
  };

  const handleStopNavigation = () => {
    LayoutAnimation.configureNext({
      duration: 400,
      update: { type: LayoutAnimation.Types.spring, springDamping: 0.7 },
    });
    setIsNavigating(false);
    setSelectedRoute(null);
  };

  const handleRouteSelect = (routeId: number) => {
    LayoutAnimation.configureNext({
      duration: 300,
      update: { type: LayoutAnimation.Types.easeInEaseOut },
    });
    const route = optimizedRoutes.find(r => r.id === routeId);
    if (route) {
      setSelectedRoute(route);
    }
  };

  // Quick action handlers
  const handleGoHome = () => {
    setSearchQuery({ from: '현재 위치', to: '집' });
  };

  const handleGoWork = () => {
    setSearchQuery({ from: '현재 위치', to: '회사' });
  };

  // Map control handlers
  const handleResetNorth = () => {
    HapticService.light();
    // KakaoMap doesn't support rotation reset via ref yet
  };

  const handleSettingsPress = () => {
    HapticService.light();
    navigation.navigate('Settings' as never);
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>로딩 중...</Text>
      </View>
    );
  }

  if (!hasCompletedOnboarding && !showConsent) {
    return <OnboardingSpeed onComplete={handleOnboardingComplete} />;
  }

  if (isNavigating && selectedRoute && userLocation) {
    return (
      <NavigationView
        route={selectedRoute}
        userSpeed={userSpeed || 1.2}
        onStop={handleStopNavigation}
        currentLocation={userLocation}
        destination={{
          latitude: userLocation.latitude + 0.005,
          longitude: userLocation.longitude + 0.005,
        }}
      />
    );
  }

  const handleCenterMap = () => {
    // 부드러운 scale 애니메이션
    Animated.sequence([
      Animated.spring(locationButtonScale, {
        toValue: 1.2,
        friction: 3,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.spring(locationButtonScale, {
        toValue: 1,
        friction: 3,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    // KakaoMap updates center via props automatically when userLocation changes
  };

  return (
    <View style={styles.container}>
      {/* Background Gradient */}
      <LinearGradient
        colors={gradients.background}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* Map Background */}
      {/* Map Background */}
      <View style={StyleSheet.absoluteFill}>
        <KakaoMap
          latitude={userLocation?.latitude || 37.5665}
          longitude={userLocation?.longitude || 126.9780}
          markers={
            userLocation && selectedRoute
              ? [
                {
                  id: 'dest',
                  latitude: userLocation.latitude + 0.005,
                  longitude: userLocation.longitude + 0.005,
                },
              ]
              : []
          }
          polylines={
            userLocation && selectedRoute
              ? [
                {
                  coordinates: [
                    { latitude: userLocation.latitude, longitude: userLocation.longitude },
                    { latitude: userLocation.latitude + 0.002, longitude: userLocation.longitude + 0.001 },
                    { latitude: userLocation.latitude + 0.003, longitude: userLocation.longitude + 0.003 },
                    { latitude: userLocation.latitude + 0.005, longitude: userLocation.longitude + 0.005 },
                  ],
                  strokeColor: '#2563EB',
                  strokeWidth: 5,
                },
              ]
              : []
          }
        />
      </View>

      {/* Search Bar */}
      {!showOnboarding && (
        <View style={styles.searchBarContainer}>
          <SearchBar
            onSearch={handleSearch}
            onExpandChange={setIsSearchExpanded}
          />
        </View>
      )}

      {/* Quick Actions */}
      {!showOnboarding && !searchQuery.from && !searchQuery.to && !isSearchExpanded && (
        <View style={styles.quickActionsContainer}>
          <QuickActions
            onHomePress={handleGoHome}
            onWorkPress={handleGoWork}
          />
          <TouchableOpacity
            onPress={handleSettingsPress}
            style={styles.settingsButton}
            activeOpacity={0.7}
          >
            {Platform.OS === 'ios' ? (
              <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
            ) : (
              <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255, 255, 255, 0.9)' }]} />
            )}
            <Settings size={24} color={colors.gray[700]} />
          </TouchableOpacity>
        </View>
      )}

      {/* Map Controls */}
      <View style={styles.mapControls}>
        <MapControls
          onCurrentLocation={() => {
            if (userLocation) {
              // KakaoMap updates center via props. 
              // To force re-center if map was panned, we might need to trigger a state update.
              // For now, we rely on the prop update.
              setUserLocation({ ...userLocation });
            }
          }}
        />
      </View>



      {/* Onboarding Overlay */}
      {showOnboarding && !showConsent && (
        <View style={StyleSheet.absoluteFill}>
          <OnboardingSpeed onComplete={handleOnboardingComplete} />
        </View>
      )}

      {/* Consent Modal */}
      <ConsentModal
        visible={showConsent}
        onComplete={handleConsentComplete}
      />

      {/* Route Comparison */}
      {showComparison && searchQuery.from && searchQuery.to && !selectedRoute && routes.length >= 2 && (
        <RouteComparison
          route1={routes[0]}
          route2={routes[1]}
          onSelect={(routeId) => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            handleRouteSelect(routeId);
            setShowComparison(false);
          }}
          onClose={() => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setShowComparison(false);
          }}
        />
      )}

      {/* Route Cards (Bottom Sheet Style) */}
      {searchQuery.from && searchQuery.to && !selectedRoute && !showComparison && (
        <RouteListSheet
          routes={optimizedRoutes}
          onSelect={handleRouteSelect}
          onClose={() => setSearchQuery({ from: '', to: '' })}
          onRouteTimerEnd={() => {
            console.log('Route timer ended, refreshing...');
            // Re-optimize routes with current time
            // We can just trigger a re-fetch or re-optimize
            // For now, let's just re-run optimization on existing raw routes if we had them,
            // but we don't store raw routes separately in state (we only have routes/optimizedRoutes).
            // So we'll trigger a re-fetch by invalidating/updating a timestamp or just calling fetchRoutes again?
            // Actually, fetchRoutes depends on searchQuery.
            // Let's just force a re-render or re-calculation.
            // A simple way is to just call fetchRoutes() again.
            // But fetchRoutes is inside useEffect.
            // We can add a 'refreshTrigger' state.
            setRefreshTrigger(prev => prev + 1);
          }}
        />
      )}

      {/* Selected Route - Start Navigation */}
      {selectedRoute && !isNavigating && (
        <SelectedRouteSheet
          route={selectedRoute}
          onStartNavigation={() => handleStartNavigation(selectedRoute)}
          onClose={() => setSelectedRoute(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    fontSize: 18,
    color: '#6B7280',
  },
  searchBarContainer: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingHorizontal: 16,
  },
  quickActionsContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 120 : 100,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingRight: 16,
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    backgroundColor: Platform.OS === 'android' ? 'rgba(255, 255, 255, 0.9)' : 'transparent',
    ...shadows.sm,
  },
  mapControls: {
    position: 'absolute',
    right: 16,
    bottom: 280, // Adjusted to be above route card
  },
  weatherWidget: {
    position: 'absolute',
    left: 16,
    top: 120, // Below search bar
  },
});
