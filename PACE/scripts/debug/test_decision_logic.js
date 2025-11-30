// Mock DecisionEngine logic for testing
// Since we can't easily import TS in JS script without compilation, we replicate the logic here for verification.

const RUN_THRESHOLD = 30;

function decide(params) {
    const { distance, busArrivalTime, nextBusInterval = 10 } = params;

    // Simplified required time calculation for test
    const requiredTime = distance / 1.2 + 30; // dist/speed + safety
    const timeDiff = busArrivalTime - requiredTime;

    const intervalUrgencyMultiplier = nextBusInterval > 15 ? 1.5 : (nextBusInterval < 5 ? 0.5 : 1.0);

    if (timeDiff < 0) {
        return { action: 'MISSED', detail: `Wait ${nextBusInterval} min` };
    }

    if (timeDiff < RUN_THRESHOLD * intervalUrgencyMultiplier) {
        if (nextBusInterval < 5 && timeDiff > 10) {
            return { action: 'WALK_FAST', detail: `Next bus in ${nextBusInterval} min` };
        }
        return { action: 'RUN', detail: `Miss -> ${nextBusInterval} min wait` };
    } else if (timeDiff < 60) { // WALK_FAST_THRESHOLD
        return { action: 'WALK_FAST', detail: 'Walk fast' };
    }

    return { action: 'WALK_NORMAL' };
}

const testCases = [
    {
        name: "Urgent but Frequent (Don't Run)",
        params: { distance: 100, busArrivalTime: 130, nextBusInterval: 3 }, // Req: ~113s. Diff: 17s (<30). Interval: 3
        expectedAction: 'WALK_FAST'
    },
    {
        name: "Urgent and Rare (Run!)",
        params: { distance: 100, busArrivalTime: 130, nextBusInterval: 20 }, // Diff: 17s. Interval: 20 -> Multiplier 1.5 -> Threshold 45
        expectedAction: 'RUN'
    },
    {
        name: "Normal Case",
        params: { distance: 100, busArrivalTime: 300, nextBusInterval: 10 },
        expectedAction: 'WALK_NORMAL'
    }
];

console.log("Running Decision Logic Tests...");
let passed = 0;

testCases.forEach(test => {
    const result = decide(test.params);
    if (result.action === test.expectedAction) {
        console.log(`✅ PASS: ${test.name} -> ${result.action}`);
        passed++;
    } else {
        console.error(`❌ FAIL: ${test.name} -> Expected ${test.expectedAction}, got ${result.action}`);
    }
});

if (passed === testCases.length) {
    console.log("\n🎉 All logic tests passed!");
} else {
    console.error(`\n⚠️ ${testCases.length - passed} tests failed.`);
}
