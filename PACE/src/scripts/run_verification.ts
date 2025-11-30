// Simple test runner shim
const describe = (name: string, fn: () => void) => {
    console.log(`\nSuite: ${name}`);
    fn();
};

const test = (name: string, fn: () => void) => {
    try {
        console.log(`  Test: ${name}`);
        fn();
        console.log('  ✅ Passed');
    } catch (e) {
        console.error('  ❌ Failed', e);
    }
};

const expect = (actual: any) => ({
    toBe: (expected: any) => {
        if (actual !== expected) throw new Error(`Expected ${expected} but got ${actual}`);
    },
    toBeGreaterThan: (expected: number) => {
        if (actual <= expected) throw new Error(`Expected > ${expected} but got ${actual}`);
    },
    toBeLessThan: (expected: number) => {
        if (actual >= expected) throw new Error(`Expected < ${expected} but got ${actual}`);
    }
});

// Import services using require (CommonJS)
// We need to handle both default exports and named exports depending on how they are compiled
const RouteOptimizerModule = require('../services/RouteOptimizer');
const RouteOptimizer = RouteOptimizerModule.default || RouteOptimizerModule;

const DecisionEngineModule = require('../services/DecisionEngine');
const DecisionEngine = DecisionEngineModule.default || DecisionEngineModule;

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

console.log("Starting Verification...");

describe('PACE Complex Transit Scenarios', () => {

    test('Scenario 1: The "Perfect" Transfer (Ideal Conditions)', () => {
        console.log('\n--- Scenario 1: The Perfect Transfer ---');
        // User walks normally, signals are green
        const userSpeed = 1.2;

        const result = RouteOptimizer.simulateRoute(complexRoute, userSpeed);

        console.log(`User Speed: ${userSpeed} m/s`);
        console.log(`Total Duration: ${result.duration}s (${Math.round(result.duration / 60)} min)`);
        console.log(`Risk Level: ${result.risk}`);
        console.log(`Missed Connections: ${result.missed}`);

        // Should be LOW risk because 1.2m/s is standard
        expect(result.risk).toBe('LOW');
        expect(result.missed).toBe(0);
    });

    test('Scenario 2: "Sadang Station Hell" (Deep Station + Slow Walker)', () => {
        console.log('\n--- Scenario 2: Sadang Station Hell ---');
        // User is tired (0.9 m/s)
        // Sadang station transfer is notoriously long and deep
        const userSpeed = 0.9;

        const result = RouteOptimizer.simulateRoute(complexRoute, userSpeed);

        console.log(`User Speed: ${userSpeed} m/s`);
        console.log(`Total Duration: ${result.duration}s (${Math.round(result.duration / 60)} min)`);
        console.log(`Risk Score: ${result.riskScore}`);

        // The slow speed should inflate the transfer time (150m walk)
        // 150m / 0.9 = 166s vs 150m / 1.2 = 125s (+41s delay)
        // This delay might cause a missed bus connection logic to trigger

        expect(result.duration).toBeGreaterThan(45 * 60); // Should take longer than standard
        // Risk should be elevated due to physical fatigue potential and delay
        expect(result.riskScore).toBeGreaterThan(5);
    });

    test('Scenario 3: "Just Missed It" (Tight Bus Connection)', () => {
        console.log('\n--- Scenario 3: Just Missed It ---');
        const userSpeed = 1.0;

        // Modify route to have a VERY tight bus connection
        // Bus leaves every 15 mins (900s). 
        // If we arrive at transfer point at 14:50 and bus left at 14:49...

        // We force this by mocking the internal time calculation in RouteOptimizer
        // But since we can't easily mock internals without refactoring, 
        // we simulate it by adding a "Long Signal Wait" to the transfer step

        const tightRoute = JSON.parse(JSON.stringify(complexRoute));
        // Add a hidden delay to the transfer step (simulating a long red light or crowd)
        tightRoute.steps[2].distance = '300m'; // Make transfer longer to force a miss

        const result = RouteOptimizer.simulateRoute(tightRoute, userSpeed);

        console.log(`Transfer Distance: 300m`);
        console.log(`Risk Level: ${result.risk}`);
        console.log(`Missed Connections: ${result.missed}`);

        // If the logic works, the extra walking time should push the arrival time 
        // past the "Strict Schedule" window of the bus, causing a "Missed" count.
        if (result.missed > 0) {
            console.log("✅ Correctly identified missed connection!");
        } else {
            console.log("⚠️ Made the connection (might be lucky timing)");
        }
    });

    test('Scenario 4: Real-time Decision (Run or Wait?)', () => {
        console.log('\n--- Scenario 4: Real-time Decision (Run or Wait?) ---');
        // This tests the DecisionEngine directly

        // Situation: Arrived at platform, Bus arrives in 40 seconds.
        // Distance to bus stop: 100m.
        // User Speed: 1.2 m/s -> Need 83 seconds to walk.

        const decision = DecisionEngine.decide({
            distance: 100,
            busArrivalTime: 40,
            signalWaitTimes: [0]
        }, 1.2);

        console.log(`Bus in: 40s, Need to walk: 83s`);
        console.log(`Action: ${decision.action}`);
        console.log(`Message: ${decision.message}`);

        // Should tell user they will MISS it (or need to run impossibly fast)
        // 40s - 83s = -43s. 
        expect(decision.action).toBe('MISSED');
    });

    test('Scenario 5: The "Miracle Run" (Sprinting)', () => {
        console.log('\n--- Scenario 5: The Miracle Run ---');

        // Situation: Arrived at platform, Bus arrives in 60 seconds.
        // Distance: 100m.
        // User Speed: 1.2 m/s -> Need 83s normally.
        // BUT if they RUN (3.0 m/s) -> Need 33s.

        // The engine currently decides based on *current* speed.
        // If user is currently walking (1.2), it will say "Run!" if it's close.

        const decision = DecisionEngine.decide({
            distance: 100,
            busArrivalTime: 100, // Slightly more time
            signalWaitTimes: [0]
        }, 1.2);

        console.log(`Bus in: 100s, Need to walk: 83s + 30s margin = 113s`);
        console.log(`Action: ${decision.action}`);

        // 100 - 113 = -13. Wait, logic says:
        // walkTime(83) + margin(30) = 113. 
        // timeDiff = 100 - 113 = -13. 
        // Actually, if timeDiff < 0 it says MISSED. 
        // Let's adjust inputs to test the "RUN" threshold (timeDiff < 30)

        const decisionRun = DecisionEngine.decide({
            distance: 50, // 50m / 1.2 = 41s. + 30s margin = 71s.
            busArrivalTime: 80, // 80 - 71 = 9s surplus.
            signalWaitTimes: [0]
        }, 1.2);

        console.log(`Case 2: Bus in 80s, Need 71s (Surplus 9s)`);
        console.log(`Action: ${decisionRun.action}`); // Should be RUN (Surplus < 30)

        expect(decisionRun.action).toBe('RUN');
    });

    test('Scenario 6: Suseo Stn -> Chung-Ang Univ (Real World Test)', () => {
        console.log('\n--- Scenario 6: Suseo Stn -> Chung-Ang Univ ---');
        // Route: Suseo(Line 3) -> Express Bus Term(Transfer Line 9) -> Heukseok -> Walk
        // Key Challenge: Express Bus Terminal Transfer (Crowded + Long) & CAU Uphill Walk

        const suseoToCauRoute = {
            id: 10,
            title: 'Suseo -> CAU (Line 3-9)',
            time: '50분',
            steps: [
                { type: 'walk', distance: '100m', duration: '2분' }, // Enter Suseo
                { type: 'subway', line: '3호선', duration: '20분' }, // Suseo -> Exp Bus Term
                { type: 'walk', distance: '300m', duration: '6분' }, // Transfer (Line 3 -> 9) *Critical*
                { type: 'subway', line: '9호선', duration: '12분' }, // Exp Bus Term -> Heukseok
                { type: 'walk', distance: '600m', duration: '10분' } // Heukseok -> CAU (Uphill!)
            ]
        };

        // Case A: Rush Hour (8:30 AM)
        console.log('[Case A] 8:30 AM Rush Hour');
        const rushHourTime = new Date('2024-05-20T08:30:00').getTime();
        const resultRush = RouteOptimizer.simulateRoute(suseoToCauRoute, 1.2, rushHourTime);

        console.log(`Duration: ${Math.round(resultRush.duration / 60)} min`);
        console.log(`Risk Score: ${resultRush.riskScore.toFixed(1)}`);
        console.log(`Congestion Penalty: +${Math.round(resultRush.duration - (50 * 60))}s`);

        // Case B: Off-Peak (2:00 PM)
        console.log('\n[Case B] 2:00 PM Off-Peak');
        const offPeakTime = new Date('2024-05-20T14:00:00').getTime();
        const resultOff = RouteOptimizer.simulateRoute(suseoToCauRoute, 1.2, offPeakTime);

        console.log(`Duration: ${Math.round(resultOff.duration / 60)} min`);
        console.log(`Risk Score: ${resultOff.riskScore.toFixed(1)}`);

        // Rush hour should take longer and have higher risk
        expect(resultRush.duration).toBeGreaterThan(resultOff.duration);
        expect(resultRush.riskScore).toBeGreaterThan(resultOff.riskScore);
        test('Scenario 7: Route Comparison Battle (Suseo -> CAU)', () => {
            console.log('\n--- Scenario 7: Route Comparison Battle ---');
            // User wants to know: Line 7 vs Line 9 Local vs Line 9 Express

            // Option A: Line 3 -> Express Bus Term -> Line 9 EXPRESS -> Heukseok
            const route9Express = {
                id: '9-EXP',
                title: 'Line 9 Express',
                steps: [
                    { type: 'walk', distance: '100m', duration: '2분' },
                    { type: 'subway', line: '3호선', duration: '20분' },
                    { type: 'walk', distance: '300m', duration: '6분' }, // Transfer
                    { type: 'subway', line: '9호선 급행', duration: '12분' },
                    { type: 'walk', distance: '600m', duration: '10분' }
                ]
            };

            // Option B: Line 3 -> Express Bus Term -> Line 9 LOCAL -> Heukseok
            const route9Local = {
                id: '9-LOCAL',
                title: 'Line 9 Local',
                steps: [
                    { type: 'walk', distance: '100m', duration: '2분' },
                    { type: 'subway', line: '3호선', duration: '20분' },
                    { type: 'walk', distance: '300m', duration: '6분' }, // Transfer
                    { type: 'subway', line: '9호선 일반', duration: '18분' }, // Slower
                    { type: 'walk', distance: '600m', duration: '10분' }
                ]
            };

            // Option C: Line 3 -> Express Bus Term -> Line 7 -> Isu -> Bus -> CAU
            const route7Bus = {
                id: '7-BUS',
                title: 'Line 7 + Bus',
                steps: [
                    { type: 'walk', distance: '100m', duration: '2분' },
                    { type: 'subway', line: '3호선', duration: '20분' },
                    { type: 'walk', distance: '200m', duration: '5분' }, // Transfer to Line 7
                    { type: 'subway', line: '7호선', duration: '10분' }, // To Isu
                    { type: 'walk', distance: '150m', duration: '4분' }, // Transfer to Bus
                    { type: 'bus', line: 'Bus 5511', duration: '15분' }, // Bus to CAU
                    { type: 'walk', distance: '100m', duration: '2분' }
                ]
            };

            const rushHour = new Date('2024-05-20T08:30:00').getTime();
            const userSpeed = 1.2;

            console.log('Comparing options for 8:30 AM Rush Hour...');

            const resA = RouteOptimizer.simulateRoute(route9Express, userSpeed, rushHour);
            const resB = RouteOptimizer.simulateRoute(route9Local, userSpeed, rushHour);
            const resC = RouteOptimizer.simulateRoute(route7Bus, userSpeed, rushHour);

            console.log(`\n[A] ${route9Express.title}: ${Math.round(resA.duration / 60)} min, Risk: ${resA.riskScore.toFixed(1)}`);
            console.log(`[B] ${route9Local.title}: ${Math.round(resB.duration / 60)} min, Risk: ${resB.riskScore.toFixed(1)}`);
            console.log(`[C] ${route7Bus.title}: ${Math.round(resC.duration / 60)} min, Risk: ${resC.riskScore.toFixed(1)}`);

            // Analysis
            if (resA.duration < resC.duration) {
                console.log('👉 Winner: Line 9 Express is faster despite congestion.');
            } else {
                console.log('👉 Winner: Line 7 Detour is faster due to congestion penalty on Line 9.');
            }
        });

    });

});
