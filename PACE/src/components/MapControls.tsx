import React from 'react';
import { View, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Compass, Crosshair } from 'lucide-react-native';
import { BlurView } from 'expo-blur';
import { colors, shadows, borderRadius } from '../styles';

interface MapControlsProps {
    onResetNorth?: () => void;
    onCurrentLocation?: () => void;
}

export function MapControls({ onResetNorth, onCurrentLocation }: MapControlsProps) {
    return (
        <View style={styles.container}>
            {onResetNorth && (
                <TouchableOpacity onPress={onResetNorth} style={[styles.button, styles.compassButton]} activeOpacity={0.7}>
                    <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
                    <Compass size={24} color={colors.blue[600]} />
                </TouchableOpacity>
            )}
            {onCurrentLocation && (
                <TouchableOpacity onPress={onCurrentLocation} style={[styles.button, styles.compassButton]} activeOpacity={0.7}>
                    <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
                    <Crosshair size={24} color={colors.blue[600]} />
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        gap: 12,
        alignItems: 'flex-end',
    },
    button: {
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Platform.OS === 'android' ? 'transparent' : 'transparent',
    },
    compassButton: {
        borderRadius: borderRadius.xl,
        overflow: 'hidden',
        backgroundColor: Platform.OS === 'android' ? 'rgba(255, 255, 255, 0.9)' : 'transparent',
        ...shadows.md,
    },
});
