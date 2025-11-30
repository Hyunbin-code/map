import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { DraggableBottomSheet } from '../common/DraggableBottomSheet';
import { gradients, shadows, borderRadius } from '../../styles';

interface SelectedRouteSheetProps {
    route: any; // Using any for now to match existing usage, ideally should be typed
    onStartNavigation: () => void;
    onClose: () => void;
}

export function SelectedRouteSheet({ route, onStartNavigation, onClose }: SelectedRouteSheetProps) {
    return (
        <DraggableBottomSheet
            style={styles.selectedRouteContainer}
            onClose={onClose}
        >
            <View style={styles.bottomSheetHandle} />
            <View style={styles.selectedRouteHeader}>
                <View>
                    <Text style={styles.selectedRouteTitle}>선택된 경로</Text>
                    <Text style={styles.selectedRouteSubtitle}>24분 소요 · 14:35 도착</Text>
                </View>
            </View>

            <TouchableOpacity
                onPress={onStartNavigation}
                style={styles.startButton}
                activeOpacity={0.8}
            >
                <LinearGradient
                    colors={gradients.primary}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.startButtonGradient}
                >
                    <Text style={styles.startButtonText}>네비게이션 시작</Text>
                </LinearGradient>
            </TouchableOpacity>
        </DraggableBottomSheet>
    );
}

const styles = StyleSheet.create({
    selectedRouteContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 20,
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
    selectedRouteHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 24,
        paddingHorizontal: 24,
    },
    selectedRouteTitle: {
        fontSize: 22,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 4,
        letterSpacing: -0.5,
    },
    selectedRouteSubtitle: {
        color: '#6b7280',
        fontSize: 15,
    },
    startButton: {
        width: '100%',
        borderRadius: borderRadius.xl,
        overflow: 'hidden',
        ...shadows.lg,
        marginHorizontal: 24,
        marginBottom: 24,
        alignSelf: 'center',
        maxWidth: '90%',
    },
    startButtonGradient: {
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    startButtonText: {
        color: 'white',
        fontSize: 17,
        fontWeight: '600',
    },
});
