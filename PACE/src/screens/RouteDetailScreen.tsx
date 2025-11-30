import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { KakaoMap } from '../components/Map/KakaoMap';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Clock, MapPin, Navigation, Footprints, Bus, Train, Circle } from 'lucide-react-native';
import { useTheme } from '../styles/theme';
import { colors, shadows, borderRadius, gradients } from '../styles';
import HapticService from '../services/HapticService';

interface RouteDetailScreenProps {
    navigation: any;
    route: any;
}

export default function RouteDetailScreen({ navigation, route }: RouteDetailScreenProps) {
    const theme = useTheme();
    const { routeData } = route.params || {};


    // Mock data if not provided (for development)
    const data = routeData || {
        title: '추천 경로',
        time: '35분',
        arrivalTime: '14:35',
        price: '1,400원',
        steps: [
            { type: 'walk', duration: '도보 5분', detail: '강남역 7번 출구까지 이동' },
            { type: 'subway', duration: '지하철 20분', line: '2호선', detail: '잠실 방향 승차' },
            { type: 'walk', duration: '도보 10분', detail: '목적지까지 이동' },
        ],
    };

    const handleBack = () => {
        HapticService.light();
        navigation.goBack();
    };

    const handleStartNavigation = () => {
        HapticService.success();
        // Navigate back to Home and start navigation (simulated)
        navigation.navigate('Home', { startNavigation: true });
    };

    const getStepIcon = (type: string) => {
        switch (type) {
            case 'walk': return <Footprints size={20} color={theme.textSecondary} />;
            case 'bus': return <Bus size={20} color={colors.green[600]} />;
            case 'subway': return <Train size={20} color={colors.blue[600]} />;
            default: return <Circle size={16} color={theme.textTertiary} />;
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
                <TouchableOpacity onPress={handleBack} style={styles.backButton}>
                    <ArrowLeft size={24} color={theme.textPrimary} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>경로 상세</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView style={styles.content}>
                {/* Map Preview */}
                <View style={styles.mapContainer}>
                    <KakaoMap
                        latitude={37.4979}
                        longitude={127.0276}
                        markers={[
                            { id: 'start', latitude: 37.4979, longitude: 127.0276, title: '출발' },
                            { id: 'end', latitude: 37.5088, longitude: 127.0632, title: '도착' }
                        ]}
                    />
                </View>

                {/* Summary Card */}
                <View style={[styles.summaryCard, { backgroundColor: theme.surface }]}>
                    <View style={styles.summaryHeader}>
                        <Text style={[styles.totalTime, { color: theme.textPrimary }]}>{data.time}</Text>
                        <Text style={[styles.arrivalTime, { color: theme.textSecondary }]}>{data.arrivalTime} 도착 예정</Text>
                    </View>
                    <View style={styles.summaryDetails}>
                        <Text style={[styles.price, { color: theme.textPrimary }]}>{data.price}</Text>
                        <Text style={[styles.distance, { color: theme.textSecondary }]}>약 4.2km</Text>
                    </View>
                </View>

                {/* Steps List */}
                <View style={styles.stepsList}>
                    {data.steps.map((step: any, index: number) => (
                        <View key={index} style={styles.stepItem}>
                            <View style={styles.stepLeft}>
                                <View style={[styles.stepLine, { backgroundColor: theme.border }]} />
                                <View style={[styles.stepIconContainer, { backgroundColor: theme.surface }]}>
                                    {getStepIcon(step.type)}
                                </View>
                            </View>
                            <View style={[styles.stepContent, { backgroundColor: theme.surface }]}>
                                <Text style={[styles.stepTitle, { color: theme.textPrimary }]}>
                                    {step.line ? `${step.line} ${step.duration}` : step.duration}
                                </Text>
                                <Text style={[styles.stepDetail, { color: theme.textSecondary }]}>{step.detail}</Text>
                            </View>
                        </View>
                    ))}
                </View>
            </ScrollView>

            {/* Bottom Action Button */}
            <View style={[styles.bottomContainer, { backgroundColor: theme.surface, borderTopColor: theme.border }]}>
                <TouchableOpacity onPress={handleStartNavigation} style={[styles.startButton, { backgroundColor: theme.primary }]}>
                    <Navigation size={20} color={colors.white} />
                    <Text style={styles.startButtonText}>안내 시작</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: Platform.OS === 'ios' ? 60 : 20,
        paddingBottom: 16,
        borderBottomWidth: 1,
    },
    backButton: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
    },
    content: {
        flex: 1,
    },
    mapContainer: {
        height: 200,
        width: '100%',
    },
    map: {
        flex: 1,
    },
    summaryCard: {
        padding: 20,
        margin: 16,
        borderRadius: borderRadius.xl,
        ...shadows.sm,
    },
    summaryHeader: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 8,
        marginBottom: 8,
    },
    totalTime: {
        fontSize: 28,
        fontWeight: 'bold',
    },
    arrivalTime: {
        fontSize: 16,
    },
    summaryDetails: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    price: {
        fontSize: 16,
        fontWeight: '600',
    },
    distance: {
        fontSize: 14,
    },
    stepsList: {
        paddingHorizontal: 16,
        paddingBottom: 100,
    },
    stepItem: {
        flexDirection: 'row',
        marginBottom: 16,
    },
    stepLeft: {
        alignItems: 'center',
        marginRight: 16,
        width: 40,
    },
    stepLine: {
        position: 'absolute',
        top: 20,
        bottom: -20,
        width: 2,
        zIndex: 0,
    },
    stepIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1,
        ...shadows.sm,
    },
    stepContent: {
        flex: 1,
        padding: 16,
        borderRadius: borderRadius.lg,
        ...shadows.sm,
    },
    stepTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
    },
    stepDetail: {
        fontSize: 14,
    },
    bottomContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 16,
        paddingBottom: Platform.OS === 'ios' ? 34 : 16,
        borderTopWidth: 1,
    },
    startButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        borderRadius: borderRadius.xl,
        gap: 8,
    },
    startButtonText: {
        color: colors.white,
        fontSize: 18,
        fontWeight: '600',
    },
});
