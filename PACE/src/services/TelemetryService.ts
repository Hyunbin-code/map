import AsyncStorage from '@react-native-async-storage/async-storage';
import { TripLog } from '../types';
import { useStore } from '../stores/useStore';
import { db } from '../../firebaseConfig';
import { collection, addDoc } from 'firebase/firestore';
import { Platform } from 'react-native';

id: string;
timestamp: number;
routeId: string;
segments: {
    type: 'WALK' | 'TRANSIT';
    predictedDuration: number;
    actualDuration: number;
    distance: number;
    startLocation: { lat: number; lng: number };
    endLocation: { lat: number; lng: number };
} [];
totalPredictedTime: number;
totalActualTime: number;
userSpeedProfile: string;
}

class TelemetryService {
    private readonly LOG_STORAGE_KEY = 'pace_trip_logs';
    private readonly SYNC_THRESHOLD = 5; // Sync after 5 logs (mock)

    /**
     * Log a completed trip
     */
    async logTrip(log: TripLog): Promise<void> {
        try {
            const existingLogs = await this.getLogs();
            const updatedLogs = [...existingLogs, log];
            await AsyncStorage.setItem(this.LOG_STORAGE_KEY, JSON.stringify(updatedLogs));

            console.log(`[Telemetry] Trip logged: ${log.id}`);

            // Trigger analysis if enough data is collected
            if (updatedLogs.length % 3 === 0) {
                this.analyzePersonalPatterns(updatedLogs);
            }
        } catch (error) {
            console.error('[Telemetry] Failed to log trip:', error);
        }
    }

    /**
     * Get all stored logs
     */
    async getLogs(): Promise<TripLog[]> {
        try {
            const logs = await AsyncStorage.getItem(this.LOG_STORAGE_KEY);
            return logs ? JSON.parse(logs) : [];
        } catch (error) {
            console.error('[Telemetry] Failed to get logs:', error);
            return [];
        }
    }

    /**
     * Analyze personal patterns and suggest speed adjustments
     */
    private analyzePersonalPatterns(logs: TripLog[]) {
        // Context-Aware Analysis:
        // 1. Increase window size to 20 for better statistical significance
        // 2. Filter out 'HIGH' urgency trips (running due to lateness)

        const recentLogs = logs.slice(-20);
        let speedratios: number[] = [];

        recentLogs.forEach(log => {
            // Skip if user was rushing
            if (log.urgency === 'HIGH') {
                return;
            }

            log.segments.forEach(segment => {
                if (segment.type === 'WALK' && segment.distance > 100) { // Ignore short walks
                    const ratio = segment.actualDuration / segment.predictedDuration;
                    speedratios.push(ratio);
                }
            });
        });

        if (speedratios.length < 5) return; // Need at least 5 valid data points

        const avgRatio = speedratios.reduce((a, b) => a + b, 0) / speedratios.length;
        console.log(`[Telemetry] Average Walk Time Ratio (Normal Pace): ${avgRatio.toFixed(2)}`);

        // If actual time is consistently different from predicted (> 10% diff)
        if (avgRatio < 0.9) {
            console.log('[Telemetry] User is faster than expected (Normal Pace). Suggesting speed increase.');
            // TODO: In a real app, show a modal to the user asking for confirmation
            // For now, we log it. To enable auto-update, uncomment below:
            // useStore.getState().setWalkingSpeedProfile('FAST');
        } else if (avgRatio > 1.1) {
            console.log('[Telemetry] User is slower than expected (Normal Pace). Suggesting speed decrease.');
            // useStore.getState().setWalkingSpeedProfile('SLOW');
        }
    }

    /**
     * Log crowd congestion data to Firestore
     */
    async logCongestion(stationName: string, level: number): Promise<void> {
        try {
            // Securely upload to Firestore
            // Note: Firestore rules should be set to allow write only for authenticated users
            await addDoc(collection(db, 'congestion_logs'), {
                stationName,
                level,
                timestamp: Date.now(),
                // Anonymized data
                deviceType: Platform.OS,
            });
            console.log(`[Telemetry] Congestion Logged to Cloud: ${stationName} - ${level}%`);
        } catch (error) {
            console.error('[Telemetry] Failed to upload congestion log:', error);
            // Fallback: Store locally or retry later
        }
    }

    /**
     * Clear logs (for testing or privacy)
     */
    async clearLogs(): Promise<void> {
        await AsyncStorage.removeItem(this.LOG_STORAGE_KEY);
    }
}

export default new TelemetryService();
