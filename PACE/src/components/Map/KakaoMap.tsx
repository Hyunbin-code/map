import React, { useRef, useEffect } from 'react';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';

interface KakaoMapProps {
    latitude: number;
    longitude: number;
    markers?: Array<{
        id: string;
        latitude: number;
        longitude: number;
        title?: string;
    }>;
    polylines?: Array<{
        coordinates: Array<{ latitude: number; longitude: number }>;
        strokeColor?: string;
        strokeWidth?: number;
    }>;
    onMapLoad?: () => void;
    onMarkerClick?: (id: string) => void;
}

const getKakaoMapHtml = (latitude: number, longitude: number) => `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <base href="http://pace.map" />
    <style>
        html, body { width: 100%; height: 100%; margin: 0; padding: 0; background-color: #f0f0f0; }
        #map { width: 100%; height: 100%; }
    </style>
</head>
<body>
    <div id="map"></div>
    
    <script>
        function log(msg) {
            if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'LOG', message: msg }));
            }
        }

        // Map Logic
        var map;
        function initMap() {
            if (!window.kakao || !window.kakao.maps) {
                log('ERROR: kakao.maps missing');
                return;
            }
            kakao.maps.load(function() {
                try {
                    var container = document.getElementById('map');
                    var options = {
                        center: new kakao.maps.LatLng(${latitude}, ${longitude}),
                        level: 3
                    };
                    map = new kakao.maps.Map(container, options);
                    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_LOADED' }));
                } catch (e) {
                    log('EXCEPTION: ' + e.message);
                }
            });
        }
        
        function updateCenter(lat, lng) {
            if (map) {
                const moveLatLon = new kakao.maps.LatLng(lat, lng);
                map.setCenter(moveLatLon);
            }
        }

        function updateMarkers(newMarkers) {
            if (!map) return;
            markers.forEach(marker => marker.setMap(null));
            markers = [];
            newMarkers.forEach(m => {
                const markerPosition = new kakao.maps.LatLng(m.latitude, m.longitude);
                const marker = new kakao.maps.Marker({ position: markerPosition });
                marker.setMap(map);
                markers.push(marker);
                kakao.maps.event.addListener(marker, 'click', function() {
                    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MARKER_CLICK', id: m.id }));
                });
            });
        }

        function updatePolylines(newPolylines) {
            if (!map) return;
            polylines.forEach(polyline => polyline.setMap(null));
            polylines = [];
            newPolylines.forEach(p => {
                const path = p.coordinates.map(c => new kakao.maps.LatLng(c.latitude, c.longitude));
                const polyline = new kakao.maps.Polyline({
                    path: path,
                    strokeWeight: p.strokeWidth || 5,
                    strokeColor: p.strokeColor || '#FF0000',
                    strokeOpacity: 0.7,
                    strokeStyle: 'solid'
                });
                polyline.setMap(map);
                polylines.push(polyline);
            });
        }

        document.addEventListener('message', function(event) {
            try {
                const data = JSON.parse(event.data);
                if (data.type === 'INIT') {
                } else if (data.type === 'UPDATE_CENTER') {
                    updateCenter(data.lat, data.lng);
                } else if (data.type === 'UPDATE_MARKERS') {
                    updateMarkers(data.markers);
                } else if (data.type === 'UPDATE_POLYLINES') {
                    updatePolylines(data.polylines);
                }
            } catch (e) {
                log('Error parsing message: ' + e.message);
            }
        });
    </script>

    <!-- Load Kakao SDK (HTTPS) -->
    <script type="text/javascript" 
            src="https://dapi.kakao.com/v2/maps/sdk.js?appkey=${process.env.EXPO_PUBLIC_KAKAO_JAVASCRIPT_KEY}&libraries=services&autoload=false" 
            onload="initMap()">
    </script>
</body>
</html>
`;

export const KakaoMap: React.FC<KakaoMapProps> = ({
    latitude,
    longitude,
    markers = [],
    polylines = [],
    onMapLoad,
    onMarkerClick
}) => {
    const webViewRef = useRef<WebView>(null);

    // Debug: Check if API Key is present
    useEffect(() => {
        console.log('KakaoMap: Initializing with API Key:', process.env.EXPO_PUBLIC_KAKAO_JAVASCRIPT_KEY);
        if (!process.env.EXPO_PUBLIC_KAKAO_JAVASCRIPT_KEY) {
            console.error('KakaoMap: API Key is MISSING!');
        }
    }, []);

    // Initialize map when WebView loads
    const handleLoadEnd = () => {
        // We no longer inject initMap here because it's handled by the SDK onload event in HTML
        const initScript = `
            // Just update data if map is already ready, or set global vars for init
            window.initialMarkers = ${JSON.stringify(markers)};
            window.initialPolylines = ${JSON.stringify(polylines)};
            if (window.map) {
                updateMarkers(${JSON.stringify(markers)});
                updatePolylines(${JSON.stringify(polylines)});
            }
        `;
        webViewRef.current?.injectJavaScript(initScript);
    };

    // Update center when props change
    useEffect(() => {
        const script = `updateCenter(${latitude}, ${longitude}); `;
        webViewRef.current?.injectJavaScript(script);
    }, [latitude, longitude]);

    // Update markers when props change
    useEffect(() => {
        const script = `updateMarkers(${JSON.stringify(markers)}); `;
        webViewRef.current?.injectJavaScript(script);
    }, [markers]);

    // Update polylines when props change
    useEffect(() => {
        const script = `updatePolylines(${JSON.stringify(polylines)}); `;
        webViewRef.current?.injectJavaScript(script);
    }, [polylines]);

    const handleMessage = (event: any) => {
        try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.type === 'LOG') {
                console.log('WebView Log:', data.message);
            } else if (data.type === 'MAP_LOADED' && onMapLoad) {
                onMapLoad();
            } else if (data.type === 'MARKER_CLICK' && onMarkerClick) {
                onMarkerClick(data.id);
            }
        } catch (e) {
            console.error('Failed to parse WebView message', e);
        }
    };

    return (
        <View style={styles.container}>
            <WebView
                ref={webViewRef}
                originWhitelist={['*']}
                source={{ html: getKakaoMapHtml(latitude, longitude), baseUrl: 'http://pace.map' }}
                style={styles.webview}
                onMessage={handleMessage}
                onLoadEnd={handleLoadEnd}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                startInLoadingState={true}
                renderLoading={() => <ActivityIndicator size="large" color="#0000ff" />}
                onError={(syntheticEvent) => {
                    const { nativeEvent } = syntheticEvent;
                    console.error('[KakaoMap] WebView Error:', nativeEvent);
                }}
                onHttpError={(syntheticEvent) => {
                    const { nativeEvent } = syntheticEvent;
                    console.warn('WebView HTTP error: ', nativeEvent);
                }}
                cacheEnabled={false}
                incognito={true}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    webview: {
        flex: 1,
    },
});
