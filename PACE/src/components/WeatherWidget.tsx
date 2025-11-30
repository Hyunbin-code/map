import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { BlurView } from 'expo-blur';
import { useTheme } from '../styles/theme';
import { shadows, borderRadius } from '../styles';
import WeatherService, { WeatherData } from '../services/WeatherService';
import * as Location from 'expo-location';

export function WeatherWidget() {
    const theme = useTheme();
    const [weather, setWeather] = useState<WeatherData | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchWeather = async () => {
        setLoading(true);
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setLoading(false);
                return;
            }

            const location = await Location.getCurrentPositionAsync({});
            const data = await WeatherService.getCurrentWeather(
                location.coords.latitude,
                location.coords.longitude
            );
            setWeather(data);
        } catch (error) {
            console.error('Failed to fetch weather:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWeather();
    }, []);

    if (loading) {
        return (
            <View style={[styles.container, { backgroundColor: theme.glass.background }]}>
                <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
                <ActivityIndicator size="small" color={theme.textSecondary} />
            </View>
        );
    }

    if (!weather) return null;

    return (
        <TouchableOpacity onPress={fetchWeather} activeOpacity={0.8}>
            <View style={[styles.container, { backgroundColor: theme.glass.background, borderColor: theme.glass.border }]}>
                <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
                <View style={styles.content}>
                    <Text style={styles.icon}>{weather.icon}</Text>
                    <View>
                        <Text style={[styles.temp, { color: theme.textPrimary }]}>{weather.temperature}°</Text>
                        <Text style={[styles.condition, { color: theme.textSecondary }]}>{weather.conditionKo}</Text>
                    </View>
                </View>
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        borderRadius: borderRadius.xl,
        overflow: 'hidden',
        ...shadows.sm,
        borderWidth: 1,
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        gap: 8,
    },
    icon: {
        fontSize: 24,
    },
    temp: {
        fontSize: 16,
        fontWeight: '600',
    },
    condition: {
        fontSize: 11,
    },
});
