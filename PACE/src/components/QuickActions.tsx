import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Home, Briefcase, Clock } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { colors, shadows, borderRadius, gradients } from '../styles';

interface QuickActionsProps {
    onHomePress: () => void;
    onWorkPress: () => void;
    onRecentPress?: () => void;
    recentDestination?: string;
}

export function QuickActions({
    onHomePress,
    onWorkPress,
    onRecentPress,
    recentDestination,
}: QuickActionsProps) {
    return (
        <View style={styles.container}>
            {/* Home Button */}
            <TouchableOpacity
                onPress={onHomePress}
                style={styles.actionButton}
                activeOpacity={0.7}
            >
                <LinearGradient
                    colors={gradients.primary}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.gradient}
                >
                    <Home size={18} color={colors.white} />
                    <Text style={styles.buttonText}>집</Text>
                </LinearGradient>
            </TouchableOpacity>

            {/* Work Button */}
            <TouchableOpacity
                onPress={onWorkPress}
                style={styles.actionButton}
                activeOpacity={0.7}
            >
                <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
                <View style={styles.secondaryButton}>
                    <Briefcase size={18} color={colors.gray[700]} />
                    <Text style={styles.secondaryButtonText}>회사</Text>
                </View>
            </TouchableOpacity>

            {/* Recent Button (if available) */}
            {recentDestination && onRecentPress && (
                <TouchableOpacity
                    onPress={onRecentPress}
                    style={styles.actionButton}
                    activeOpacity={0.7}
                >
                    <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
                    <View style={styles.secondaryButton}>
                        <Clock size={18} color={colors.gray[700]} />
                        <Text style={styles.secondaryButtonText} numberOfLines={1}>
                            {recentDestination.length > 6
                                ? recentDestination.substring(0, 6) + '...'
                                : recentDestination}
                        </Text>
                    </View>
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        gap: 8,
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    actionButton: {
        flex: 1,
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: Platform.OS === 'android' ? 'rgba(255, 255, 255, 0.95)' : 'transparent',
        ...shadows.sm,
    },
    gradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 16,
        paddingHorizontal: 16,
    },
    buttonText: {
        color: colors.white,
        fontSize: 15,
        fontWeight: '600',
    },
    secondaryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 16,
        paddingHorizontal: 16,
    },
    secondaryButtonText: {
        color: colors.gray[700],
        fontSize: 15,
        fontWeight: '600',
    },
});
