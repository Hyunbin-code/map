import { RouteStep, OptimizedRoute } from '../types';

// Constants
const BASE_TRANSFER_OVERHEAD = 60; // 1 min to navigate station/find stop
const STATION_ENTRY_EXIT_OVERHEAD = 90; // 1.5 mins for depth/stairs
const SIGNAL_WAIT_PER_WALK = 30; // Avg 30s signal wait per walking segment
const RUSH_HOUR_MULTIPLIER = 1.4;
const SHOULDER_HOUR_MULTIPLIER = 1.2;
const OFF_PEAK_MULTIPLIER = 1.0;

// Risk Thresholds
const RISK_HIGH_THRESHOLD = 30;
const RISK_MEDIUM_THRESHOLD = 22;

class RouteOptimizer {
    /**
     * Parse distance string to meters (number)
     * Handles "1.5km", "500m", "1,200m" formats
     */
    private parseDistance(distanceStr: string): number {
        if (!distanceStr) return 0;

        const cleanStr = distanceStr.replace(/,/g, '').toLowerCase();

        if (cleanStr.includes('km')) {
            return parseFloat(cleanStr.replace('km', '')) * 1000;
        }

        return parseFloat(cleanStr.replace('m', ''));
    }

    /**
     * Parse duration string to seconds (number)
     * Handles "5분", "1시간 30분" formats
     */
    /**
     * Parse duration string to seconds (number)
     * Handles "5분", "1시간 30분" formats
     */
    private parseDuration(durationStr: string): number {
        if (!durationStr) return 0;

        let totalSeconds = 0;

        // Handle "X시간"
        if (durationStr.includes('시간')) {
            const hoursMatch = durationStr.match(/(\d+)시간/);
            if (hoursMatch) {
                totalSeconds += parseInt(hoursMatch[1], 10) * 3600;
            }
        }

        // Handle "Y분"
        if (durationStr.includes('분')) {
            const minutesMatch = durationStr.match(/(\d+)분/);
            if (minutesMatch) {
                totalSeconds += parseInt(minutesMatch[1], 10) * 60;
            }
        }

        return totalSeconds;
    }

    /**
     * Predict congestion factor based on time of day.
     * Returns a multiplier (e.g., 1.0 = normal, 1.3 = 30% slower/crowded).
     */
    private predictCongestion(date: Date): number {
        const hour = date.getHours();
        const day = date.getDay(); // 0 = Sun, 6 = Sat

        // Weekend: generally less congested
        if (day === 0 || day === 6) return OFF_PEAK_MULTIPLIER;

        // Weekday Rush Hours
        if (hour >= 8 && hour < 9) return RUSH_HOUR_MULTIPLIER; // Morning Peak
        if (hour >= 18 && hour < 19) return RUSH_HOUR_MULTIPLIER; // Evening Peak

        if ((hour >= 7 && hour < 8) || (hour >= 9 && hour < 10)) return SHOULDER_HOUR_MULTIPLIER;
        if ((hour >= 17 && hour < 18) || (hour >= 19 && hour < 20)) return SHOULDER_HOUR_MULTIPLIER;

        return OFF_PEAK_MULTIPLIER;
    }

    /**
     * Simulate the route step-by-step to calculate realistic duration and risk.
     */
    simulateRoute(route: OptimizedRoute, userSpeed: number, startTime: number = Date.now()): { duration: number, risk: 'LOW' | 'MEDIUM' | 'HIGH', missed: number, successProbability: number, riskScore: number } {
        let currentTime = 0; // Relative seconds from start
        let missedConnections = 0;
        let minConnectionBuffer = 9999; // Track the tightest connection

        // Risk Factors
        let physicalRiskScore = 0; // Based on walking distance
        let environmentalRiskScore = 0; // Based on complexity/congestion (simulated)

        route.steps.forEach((step: RouteStep, index: number) => {
            // Calculate estimated arrival time at this step
            const stepArrivalTime = new Date(startTime + currentTime * 1000);
            const congestionFactor = this.predictCongestion(stepArrivalTime);

            if (step.type === 'walk') {
                // 1. Calculate realistic walk time with Congestion Factor
                const distance = this.parseDistance(step.distance);

                // Crowds slow you down!
                // Effective speed = User Speed / Congestion Factor
                const effectiveSpeed = userSpeed / congestionFactor;
                const walkSeconds = distance / effectiveSpeed;

                // Add overheads
                currentTime += walkSeconds;
                currentTime += SIGNAL_WAIT_PER_WALK; // Traffic lights

                // Physical Risk Accumulation
                physicalRiskScore += (distance / 100); // 1 point per 100m

                // If it's the first or last step, add station entry/exit overhead
                if (index === 0 || index === route.steps.length - 1) {
                    // Station entry/exit is also affected by crowds
                    currentTime += STATION_ENTRY_EXIT_OVERHEAD * congestionFactor;
                    physicalRiskScore += 2; // Penalty for station entry/exit
                }

                // Add congestion risk
                if (congestionFactor > 1.0) {
                    environmentalRiskScore += (congestionFactor - 1.0) * 10;
                }

            } else {
                // 2. Transit Step (Bus/Subway)

                // Add Transfer Overhead (walking from gate to platform, etc.)
                if (index > 0) {
                    // Transfers take longer in crowds
                    currentTime += BASE_TRANSFER_OVERHEAD * congestionFactor;
                    environmentalRiskScore += 3; // Penalty for transfer complexity
                }

                // Determine if we should use "Strict Schedule" or "Average Wait"
                const isSubway = step.type === 'subway';
                const isNearFuture = currentTime < 2700; // 45 mins
                const useStrictLogic = isSubway || isNearFuture;

                if (useStrictLogic) {
                    // --- Strict Schedule Logic ---
                    const isExpress = step.line?.includes('급행');
                    const interval = isExpress ? 900 : (isSubway ? 300 : 600);

                    const arrivalAtPlatform = currentTime;
                    const nextDeparture = Math.ceil(arrivalAtPlatform / interval) * interval;
                    const waitTime = nextDeparture - arrivalAtPlatform;

                    // Risk Check
                    const timeSinceLastDeparture = arrivalAtPlatform % interval;
                    if (timeSinceLastDeparture > 0 && timeSinceLastDeparture < 60) {
                        // Just missed it!
                        minConnectionBuffer = -timeSinceLastDeparture;
                        missedConnections++;
                    } else {
                        // Made it
                        minConnectionBuffer = Math.min(minConnectionBuffer, waitTime);
                    }

                    const travelDuration = this.parseDuration(step.duration);
                    currentTime += waitTime + travelDuration;

                } else {
                    // --- Probabilistic Logic (Far Future Bus) ---
                    const averageWait = 300; // 5 mins
                    const travelDuration = this.parseDuration(step.duration);
                    currentTime += averageWait + travelDuration;
                }
            }
        });

        // --- Multi-dimensional Risk Scoring ---
        // 1. Time Risk (Buffer)
        let timeRiskScore = 0;
        if (minConnectionBuffer < 60) timeRiskScore = 10; // Critical
        else if (minConnectionBuffer < 180) timeRiskScore = 5; // Tight
        else timeRiskScore = 0; // Safe

        // 2. Missed Connection Penalty
        if (missedConnections > 0) timeRiskScore += 20;

        // Total Risk Score (0-100 scale roughly)
        const totalRiskScore = timeRiskScore + physicalRiskScore + environmentalRiskScore;

        // Determine Risk Level & Success Probability
        let risk: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
        let successProbability = 100;

        if (totalRiskScore > RISK_HIGH_THRESHOLD) {
            risk = 'HIGH';
            successProbability = Math.max(10, 100 - totalRiskScore * 2);
        } else if (totalRiskScore > RISK_MEDIUM_THRESHOLD) {
            risk = 'MEDIUM';
            successProbability = Math.max(60, 100 - totalRiskScore);
        } else {
            risk = 'LOW';
            successProbability = 95;
        }

        return {
            duration: Math.round(currentTime),
            risk,
            missed: missedConnections,
            successProbability,
            riskScore: totalRiskScore
        };
    }

    /**
     * Optimize and sort routes based on user speed.
     */
    optimizeRoutes(routes: any[], userSpeed: number): OptimizedRoute[] {
        const optimized = routes.map((route) => {
            // Cast to OptimizedRoute structure for simulation
            // Note: Incoming routes might not have all fields yet, but basic structure matches
            const simulation = this.simulateRoute(route as OptimizedRoute, userSpeed);

            // Simulate "Best For" countdown
            const now = Date.now() / 1000;
            const cycle = 60;
            const offset = (route.id * 20);
            const remainingInCycle = (now + offset) % cycle;
            const bestFor = Math.max(5, 60 - remainingInCycle);

            return {
                ...route,
                trueDurationSeconds: simulation.duration,
                riskLevel: simulation.risk,
                missedConnections: simulation.missed,
                successProbability: simulation.successProbability,
                bestForSeconds: Math.round(bestFor),
                isBest: false,
                riskScore: simulation.riskScore
            } as OptimizedRoute;
        });

        // Sort by true duration
        optimized.sort((a, b) => a.trueDurationSeconds - b.trueDurationSeconds);

        // Mark the best route
        if (optimized.length > 0) {
            optimized[0].isBest = true;
            optimized[0].badge = optimized[0].riskLevel === 'HIGH' ? '무리한 경로' : '최적 경로';
        }

        return optimized;
    }
}

export default new RouteOptimizer();
