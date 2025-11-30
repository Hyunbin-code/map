import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { DraggableBottomSheet } from '../common/DraggableBottomSheet';
import { RouteCard } from '../RouteCard';
import { OptimizedRoute } from '../../services/RouteOptimizer';

interface RouteListSheetProps {
    routes: OptimizedRoute[];
    onSelect: (routeId: number) => void;
    onClose: () => void;
    onRouteTimerEnd?: () => void;
}

export function RouteListSheet({ routes, onSelect, onClose, onRouteTimerEnd }: RouteListSheetProps) {
    return (
        <DraggableBottomSheet
            style={styles.bottomSheetContainer}
            onClose={onClose}
        >
            <View style={styles.bottomSheetHandle} />
            <View style={styles.routeListHeader}>
                <Text style={styles.routeListTitle}>추천 경로</Text>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 40 }}
            >
                {routes.map((route) => (
                    <RouteCard
                        key={route.id}
                        title={route.title}
                        time={route.time}
                        arrivalTime={route.arrivalTime}
                        steps={route.steps}
                        price={route.price}
                        onSelect={() => onSelect(route.id)}
                        badge={route.badge}
                        bestForSeconds={route.bestForSeconds}
                        successProbability={route.successProbability}
                        onTimerEnd={onRouteTimerEnd}
                    />
                ))}
            </ScrollView>
        </DraggableBottomSheet>
    );
}

const styles = StyleSheet.create({
    bottomSheetContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 20,
        maxHeight: '55%',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 16,
        elevation: 10,
    },
    bottomSheetHandle: {
        width: 40,
        height: 4,
        backgroundColor: '#E5E7EB',
        borderRadius: 2,
        alignSelf: 'center',
        marginBottom: 16,
    },
    routeListHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    routeListTitle: {
        fontSize: 22,
        fontWeight: '700',
        color: '#111827',
        letterSpacing: -0.5,
    },
});
