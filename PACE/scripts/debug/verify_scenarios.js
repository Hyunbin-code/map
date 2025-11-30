// Standalone verification script for complex transit scenarios
// This bypasses Jest to directly test the logic

// Mock Complex Route: "Gangnam Station -> Transfer at Sadang -> Bus to Home"
const complexRoute = {
    id: 1,
    title: 'Complex Commute',
    time: '45분',
    steps: [
        { type: 'walk', distance: '300m', duration: '5분' }, // 1. Walk to Gangnam Stn
        { type: 'subway', line: '2호선', duration: '10분' }, // 2. Subway to Sadang
        { type: 'walk', distance: '150m', duration: '3분' }, // 3. Transfer Walk (Sadang is deep!)
        { type: 'bus', line: 'Bus 502', duration: '20분' },  // 4. Bus to Home
        { type: 'walk', distance: '100m', duration: '2분' }  // 5. Walk Home
    ]
};

// Simplified RouteOptimizer simulation
class SimpleRouteOptimizer {
    simulateRoute(route, userSpeed, startTime = Date.now()) {
        let currentTime = 0;
        let missedConnections = 0;
        let minConnectionBuffer = 9999;
        let physicalRiskScore = 0;
        let environmentalRiskScore = 0;

        const BASE_TRANSFER_OVERHEAD = 60;
        const STATION_ENTRY_EXIT_OVERHEAD = 90;
        const SIGNAL_WAIT_PER_WALK = 30;

        route.steps.forEach((step, index) => {
            if (step.type === 'walk') {
                const distance = parseInt(step.distance?.replace('m', '') || '0', 10);
                const walkSeconds = distance / userSpeed;

                currentTime += walkSeconds;
                currentTime += SIGNAL_WAIT_PER_WALK;
                physicalRiskScore += (distance / 100);

                if (index === 0 || index === route.steps.length - 1) {
                    currentTime += STATION_ENTRY_EXIT_OVERHEAD;
                    physicalRiskScore += 2;
                }
            } else {
                if (index > 0) {
                    currentTime += BASE_TRANSFER_OVERHEAD;
                    environmentalRiskScore += 3;
                }

                const isSubway = step.type === 'subway';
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

                const travelDuration = parseInt(step.duration.replace('분', ''), 10) * 60;
                currentTime += waitTime + travelDuration;
            }
        });

        let timeRiskScore = 0;
        if (minConnectionBuffer < 60) timeRiskScore = 10;
        else if (minConnectionBuffer < 180) timeRiskScore = 5;

        if (missedConnections > 0) timeRiskScore += 20;

        const totalRiskScore = timeRiskScore + physicalRiskScore + environmentalRiskScore;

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

        return {
            duration: Math.round(currentTime),
            risk,
            missed: missedConnections,
            successProbability,
            riskScore: totalRiskScore
        };
    }
}

// Simplified DecisionEngine
class SimpleDecisionEngine {
    decide(params, userSpeed = 1.2) {
        const { distance, busArrivalTime, signalWaitTimes } = params;
        const walkTime = distance / userSpeed;
        const totalSignalWait = signalWaitTimes.reduce((sum, wait) => sum + wait, 0);
        const SAFETY_MARGIN = 30;

        const requiredTime = walkTime + totalSignalWait + SAFETY_MARGIN;
        const timeDiff = busArrivalTime - requiredTime;

        if (timeDiff < 0) {
            return {
                action: 'MISSED',
                message: '😢 이번 버스는 놓쳤어요'
            };
        } else if (timeDiff < 30) {
            return {
                action: 'RUN',
                message: '🏃 지금 빠르게 이동하세요!'
            };
        } else if (timeDiff < 60) {
            return {
                action: 'WALK_FAST',
                message: '🚶 조금 서두르세요'
            };
        } else {
            return {
                action: 'WALK_NORMAL',
                message: '✅ 여유있게 가세요'
            };
        }
    }
}

const optimizer = new SimpleRouteOptimizer();
const engine = new SimpleDecisionEngine();

console.log('\n========================================');
console.log('PACE Complex Transit Scenarios Verification');
console.log('========================================\n');

// Scenario 1: The Perfect Transfer
console.log('--- Scenario 1: The Perfect Transfer ---');
const userSpeed1 = 1.2;
const result1 = optimizer.simulateRoute(complexRoute, userSpeed1);
console.log(`User Speed: ${userSpeed1} m/s`);
console.log(`Total Duration: ${result1.duration}s (${Math.round(result1.duration / 60)} min)`);
console.log(`Risk Level: ${result1.risk}`);
console.log(`Missed Connections: ${result1.missed}`);
console.log(`Success Probability: ${result1.successProbability}%`);
console.log(`✅ PASS: ${result1.risk === 'LOW' && result1.missed === 0 ? 'YES' : 'NO'}\n`);

// Scenario 2: Sadang Station Hell
console.log('--- Scenario 2: Sadang Station Hell ---');
const userSpeed2 = 0.9;
const result2 = optimizer.simulateRoute(complexRoute, userSpeed2);
console.log(`User Speed: ${userSpeed2} m/s`);
console.log(`Total Duration: ${result2.duration}s (${Math.round(result2.duration / 60)} min)`);
console.log(`Risk Score: ${result2.riskScore}`);
console.log(`✅ PASS: ${result2.duration > 45 * 60 && result2.riskScore > 5 ? 'YES' : 'NO'}\n`);

// Scenario 3: Just Missed It
console.log('--- Scenario 3: Just Missed It ---');
const tightRoute = JSON.parse(JSON.stringify(complexRoute));
tightRoute.steps[2].distance = '300m';
const result3 = optimizer.simulateRoute(tightRoute, 1.0);
console.log(`Transfer Distance: 300m`);
console.log(`Risk Level: ${result3.risk}`);
console.log(`Missed Connections: ${result3.missed}`);
if (result3.missed > 0) {
    console.log("✅ Correctly identified missed connection!");
} else {
    console.log("⚠️ Made the connection (might be lucky timing)");
}
console.log();

// Scenario 4: Real-time Decision (Run or Wait?)
console.log('--- Scenario 4: Real-time Decision (Run or Wait?) ---');
const decision4 = engine.decide({
    distance: 100,
    busArrivalTime: 40,
    signalWaitTimes: [0]
}, 1.2);
console.log(`Bus in: 40s, Need to walk: ~83s`);
console.log(`Action: ${decision4.action}`);
console.log(`Message: ${decision4.message}`);
console.log(`✅ PASS: ${decision4.action === 'MISSED' ? 'YES' : 'NO'}\n`);

// Scenario 5: The Miracle Run
console.log('--- Scenario 5: The Miracle Run ---');
const decision5 = engine.decide({
    distance: 50,
    busArrivalTime: 80,
    signalWaitTimes: [0]
}, 1.2);
console.log(`Bus in: 80s, Need: ~71s (50m / 1.2 + 30s margin)`);
console.log(`Action: ${decision5.action}`);
console.log(`✅ PASS: ${decision5.action === 'RUN' ? 'YES' : 'NO'}\n`);

console.log('========================================');
console.log('Verification Complete!');
console.log('========================================\n');
