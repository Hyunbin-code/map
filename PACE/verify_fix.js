
// Constants
const BASE_TRANSFER_OVERHEAD = 60;
const STATION_ENTRY_EXIT_OVERHEAD = 90;
const SIGNAL_WAIT_PER_WALK = 30;
const RUSH_HOUR_MULTIPLIER = 1.4;
const SHOULDER_HOUR_MULTIPLIER = 1.2;
const OFF_PEAK_MULTIPLIER = 1.0;

class RouteOptimizer {
    parseDistance(distanceStr) {
        if (!distanceStr) return 0;

        const cleanStr = distanceStr.replace(/,/g, '').toLowerCase();

        if (cleanStr.includes('km')) {
            return parseFloat(cleanStr.replace('km', '')) * 1000;
        }

        return parseFloat(cleanStr.replace('m', ''));
    }

    parseDuration(durationStr) {
        if (!durationStr) return 0;

        if (durationStr.includes('분') && !durationStr.includes('시간')) {
            return parseInt(durationStr.replace('분', ''), 10) * 60;
        }

        return parseInt(durationStr, 10) * 60;
    }

    predictCongestion(date) {
        const hour = date.getHours();
        const day = date.getDay();

        if (day === 0 || day === 6) return OFF_PEAK_MULTIPLIER;

        if (hour >= 8 && hour < 9) return RUSH_HOUR_MULTIPLIER;
        if (hour >= 18 && hour < 19) return RUSH_HOUR_MULTIPLIER;

        if ((hour >= 7 && hour < 8) || (hour >= 9 && hour < 10)) return SHOULDER_HOUR_MULTIPLIER;
        if ((hour >= 17 && hour < 18) || (hour >= 19 && hour < 20)) return SHOULDER_HOUR_MULTIPLIER;

        return OFF_PEAK_MULTIPLIER;
    }

    simulateRoute(route, userSpeed, startTime = Date.now()) {
        let currentTime = 0;
        let missedConnections = 0;
        let minConnectionBuffer = 9999;

        let physicalRiskScore = 0;
        let environmentalRiskScore = 0;

        route.steps.forEach((step, index) => {
            const stepArrivalTime = new Date(startTime + currentTime * 1000);
            const congestionFactor = this.predictCongestion(stepArrivalTime);

            if (step.type === 'walk') {
                const distance = this.parseDistance(step.distance);
                const effectiveSpeed = userSpeed / congestionFactor;
                const walkSeconds = distance / effectiveSpeed;

                currentTime += walkSeconds;
                currentTime += SIGNAL_WAIT_PER_WALK;

                physicalRiskScore += (distance / 100);

                if (index === 0 || index === route.steps.length - 1) {
                    currentTime += STATION_ENTRY_EXIT_OVERHEAD * congestionFactor;
                    physicalRiskScore += 2;
                }

                if (congestionFactor > 1.0) {
                    environmentalRiskScore += (congestionFactor - 1.0) * 10;
                }

            } else {
                if (index > 0) {
                    currentTime += BASE_TRANSFER_OVERHEAD * congestionFactor;
                    environmentalRiskScore += 3;
                }

                const isSubway = step.type === 'subway';
                const isNearFuture = currentTime < 2700;
                const useStrictLogic = isSubway || isNearFuture;

                if (useStrictLogic) {
                    const isExpress = step.line?.includes('급행');
                    const interval = isExpress ? 900 : (isSubway ? 300 : 600);

                    const arrivalAtPlatform = currentTime;
                    const nextDeparture = Math.ceil(arrivalAtPlatform / interval) * interval;
                    const waitTime = nextDeparture - arrivalAtPlatform;

                    const timeSinceLastDeparture = arrivalAtPlatform % interval;
                    if (timeSinceLastDeparture > 0 && timeSinceLastDeparture < 60) {
                        minConnectionBuffer = -timeSinceLastDeparture;
                        missedConnections++;
                    } else {
                        minConnectionBuffer = Math.min(minConnectionBuffer, waitTime);
                    }

                    const travelDuration = this.parseDuration(step.duration);
                    currentTime += waitTime + travelDuration;

                } else {
                    const averageWait = 300;
                    const travelDuration = this.parseDuration(step.duration);
                    currentTime += averageWait + travelDuration;
                }
            }
        });

        return {
            duration: Math.round(currentTime),
            missed: missedConnections,
        };
    }
}

const optimizer = new RouteOptimizer();

// Mock Route Data
const mockRoute = {
    id: 1,
    title: 'Test Route',
    steps: [
        {
            type: 'walk',
            distance: '1.5km', // Should be parsed as 1500m
            duration: '20분'
        },
        {
            type: 'bus',
            distance: '5km',
            duration: '15분',
            line: '146'
        },
        {
            type: 'walk',
            distance: '500m', // Should be parsed as 500m
            duration: '5분'
        }
    ]
};

console.log('--- Starting Verification ---');

console.log('\nTest 1: Distance Parsing');
const dist1 = optimizer.parseDistance('1.5km');
const dist2 = optimizer.parseDistance('500m');
console.log(`1.5km -> ${dist1}m`);
console.log(`500m -> ${dist2}m`);

if (dist1 === 1500 && dist2 === 500) {
    console.log('PASS: Distance parsing is correct.');
} else {
    console.error('FAIL: Distance parsing is incorrect.');
}

console.log('\nTest 2: Simulation Logic');
try {
    const simulation = optimizer.simulateRoute(mockRoute, 1.2); // 1.2 m/s
    console.log(`Calculated Duration: ${simulation.duration} seconds`);

    // Expected:
    // Walk 1: 1500m / 1.2 = 1250s + 30s signal + 90s station = 1370s
    // Bus: 15min = 900s + wait (probabilistic 300s) + transfer 60s = 1260s
    // Walk 2: 500m / 1.2 = 416s + 30s signal + 90s station = 536s
    // Total approx: 1370 + 1260 + 536 = 3166s

    if (simulation.duration > 2500 && simulation.duration < 4000) {
        console.log('PASS: Duration is within reasonable range.');
    } else {
        console.error('FAIL: Duration seems off.');
    }

} catch (error) {
    console.error('Test Failed:', error);
}

console.log('\n--- Verification Complete ---');
