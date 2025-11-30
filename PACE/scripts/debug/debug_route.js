// Debug script to analyze the route simulation
const complexRoute = {
    id: 1,
    title: 'Complex Commute',
    time: '45분',
    steps: [
        { type: 'walk', distance: '300m', duration: '5분' }, // 1. Walk to Gangnam Stn
        { type: 'subway', line: '2호선', duration: '10분' }, // 2. Subway to Sadang
        { type: 'walk', distance: '150m', duration: '3분' }, // 3. Transfer Walk
        { type: 'bus', line: 'Bus 502', duration: '20분' },  // 4. Bus to Home
        { type: 'walk', distance: '100m', duration: '2분' }  // 5. Walk Home
    ]
};

class DetailedRouteOptimizer {
    simulateRoute(route, userSpeed) {
        let currentTime = 0;
        let missedConnections = 0;
        let minConnectionBuffer = 9999;
        let physicalRiskScore = 0;
        let environmentalRiskScore = 0;

        const BASE_TRANSFER_OVERHEAD = 60;
        const STATION_ENTRY_EXIT_OVERHEAD = 90;
        const SIGNAL_WAIT_PER_WALK = 30;

        console.log(`\n=== Starting Simulation (User Speed: ${userSpeed} m/s) ===\n`);

        route.steps.forEach((step, index) => {
            console.log(`Step ${index + 1}: ${step.type.toUpperCase()}`);

            if (step.type === 'walk') {
                const distance = parseInt(step.distance?.replace('m', '') || '0', 10);
                const walkSeconds = distance / userSpeed;

                console.log(`  Distance: ${distance}m`);
                console.log(`  Walk Time: ${walkSeconds.toFixed(2)}s`);
                console.log(`  Signal Wait: ${SIGNAL_WAIT_PER_WALK}s`);

                currentTime += walkSeconds;
                currentTime += SIGNAL_WAIT_PER_WALK;
                physicalRiskScore += (distance / 100);

                if (index === 0 || index === route.steps.length - 1) {
                    console.log(`  Station Entry/Exit Overhead: ${STATION_ENTRY_EXIT_OVERHEAD}s`);
                    currentTime += STATION_ENTRY_EXIT_OVERHEAD;
                    physicalRiskScore += 2;
                }

                console.log(`  Physical Risk Added: ${(distance / 100).toFixed(2)}`);
                console.log(`  Cumulative Time: ${currentTime.toFixed(2)}s`);
            } else {
                if (index > 0) {
                    console.log(`  Transfer Overhead: ${BASE_TRANSFER_OVERHEAD}s`);
                    currentTime += BASE_TRANSFER_OVERHEAD;
                    environmentalRiskScore += 3;
                }

                const isSubway = step.type === 'subway';
                const isExpress = step.line?.includes('급행');
                const interval = isExpress ? 900 : (isSubway ? 300 : 600);

                const arrivalAtPlatform = currentTime;
                const nextDeparture = Math.ceil(arrivalAtPlatform / interval) * interval;
                const waitTime = nextDeparture - arrivalAtPlatform;

                console.log(`  Transit Type: ${step.type} (${step.line})`);
                console.log(`  Interval: ${interval}s (${interval / 60}min)`);
                console.log(`  Arrival at Platform: ${arrivalAtPlatform.toFixed(2)}s`);
                console.log(`  Next Departure: ${nextDeparture}s`);
                console.log(`  Wait Time: ${waitTime.toFixed(2)}s`);

                const timeSinceLastDeparture = arrivalAtPlatform % interval;
                console.log(`  Time Since Last Departure: ${timeSinceLastDeparture.toFixed(2)}s`);

                if (timeSinceLastDeparture > 0 && timeSinceLastDeparture < 60) {
                    console.log(`  ❌ MISSED CONNECTION! (Late by ${timeSinceLastDeparture.toFixed(2)}s)`);
                    minConnectionBuffer = -timeSinceLastDeparture;
                    missedConnections++;
                } else {
                    console.log(`  ✅ Made the connection`);
                    minConnectionBuffer = Math.min(minConnectionBuffer, waitTime);
                }

                const travelDuration = parseInt(step.duration.replace('분', ''), 10) * 60;
                console.log(`  Travel Duration: ${travelDuration}s (${travelDuration / 60}min)`);
                currentTime += waitTime + travelDuration;
                console.log(`  Cumulative Time: ${currentTime.toFixed(2)}s`);
            }
            console.log();
        });

        console.log('=== Risk Calculation ===');
        console.log(`Minimum Connection Buffer: ${minConnectionBuffer.toFixed(2)}s`);
        console.log(`Missed Connections: ${missedConnections}`);
        console.log(`Physical Risk Score: ${physicalRiskScore.toFixed(2)}`);
        console.log(`Environmental Risk Score: ${environmentalRiskScore.toFixed(2)}`);

        let timeRiskScore = 0;
        if (minConnectionBuffer < 60) {
            timeRiskScore = 10;
            console.log(`Time Risk (buffer < 60s): 10`);
        } else if (minConnectionBuffer < 180) {
            timeRiskScore = 5;
            console.log(`Time Risk (buffer < 180s): 5`);
        } else {
            console.log(`Time Risk (buffer >= 180s): 0`);
        }

        if (missedConnections > 0) {
            timeRiskScore += 20;
            console.log(`Missed Connection Penalty: +20`);
        }

        const totalRiskScore = timeRiskScore + physicalRiskScore + environmentalRiskScore;
        console.log(`\nTotal Risk Score: ${totalRiskScore.toFixed(2)}`);

        let risk = 'LOW';
        let successProbability = 100;

        if (totalRiskScore > 30) {
            risk = 'HIGH';
            successProbability = Math.max(10, 100 - totalRiskScore * 2);
        } else if (totalRiskScore > 22) {
            risk = 'MEDIUM';
            successProbability = Math.max(50, 100 - totalRiskScore);
        } else {
            risk = 'LOW';
            successProbability = 95;
        }

        console.log(`Risk Level: ${risk}`);
        console.log(`Success Probability: ${successProbability}%`);
        console.log('=========================\n');

        return {
            duration: Math.round(currentTime),
            risk,
            missed: missedConnections,
            successProbability,
            riskScore: totalRiskScore
        };
    }
}

const optimizer = new DetailedRouteOptimizer();

console.log('\n' + '='.repeat(60));
console.log('DETAILED ROUTE SIMULATION ANALYSIS');
console.log('='.repeat(60));

// Test with perfect speed (1.2 m/s)
console.log('\n[TEST 1] Perfect Transfer (1.2 m/s)');
const result1 = optimizer.simulateRoute(complexRoute, 1.2);

console.log('\n[TEST 2] Slow Walker (0.9 m/s)');
const result2 = optimizer.simulateRoute(complexRoute, 0.9);

console.log('\n[TEST 3] Tight Connection (300m transfer)');
const tightRoute = JSON.parse(JSON.stringify(complexRoute));
tightRoute.steps[2].distance = '300m';
const result3 = optimizer.simulateRoute(tightRoute, 1.0);
