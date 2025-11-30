// const RouteOptimizer = require('../../src/services/RouteOptimizer').default;

// Mocking RouteOptimizer for standalone testing if needed, 
// but since it's a TS file, we might need to compile or just copy the logic for a quick test.
// Actually, let's just create a standalone test with the logic to verify it works, 
// since running TS files directly with node can be tricky without ts-node.

function parseDuration(durationStr) {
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

const testCases = [
    { input: "1시간 30분", expected: 5400 },
    { input: "50분", expected: 3000 },
    { input: "2시간", expected: 7200 },
    { input: "1시간 5분", expected: 3900 },
    { input: "3분", expected: 180 },
    { input: "", expected: 0 },
];

console.log("Running Duration Parser Tests...");
let passed = 0;
testCases.forEach(({ input, expected }) => {
    const result = parseDuration(input);
    if (result === expected) {
        console.log(`✅ PASS: "${input}" -> ${result}s`);
        passed++;
    } else {
        console.error(`❌ FAIL: "${input}" -> Expected ${expected}s, got ${result}s`);
    }
});

if (passed === testCases.length) {
    console.log("\n🎉 All tests passed!");
} else {
    console.error(`\n⚠️ ${testCases.length - passed} tests failed.`);
    process.exit(1);
}
