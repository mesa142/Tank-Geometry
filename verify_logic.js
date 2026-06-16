const MathUtils = require('./math_utils.js');

// Helper for assertions
function assertApprox(actual, expected, tolerance = 0.01, name) {
    if (Math.abs(actual - expected) < tolerance) {
        console.log(`[PASS] ${name}: ${actual.toFixed(4)} == ${expected.toFixed(4)}`);
    } else {
        console.error(`[FAIL] ${name}: Expected ${expected.toFixed(4)}, Got ${actual.toFixed(4)}`);
        process.exit(1);
    }
}

console.log('--- Starting Verification ---');

// 1. Geometric Identity Tests
const a = 0.9; // A=1.8m
const b = 0.6; // B=1.2m

// Area Full
const areaFull = MathUtils.calculateEllipseArea(a, b);
const expectedArea = Math.PI * a * b;
assertApprox(areaFull, expectedArea, 0.0001, 'Area Full');

// Area Half Fill
const areaHalf = MathUtils.calculatePartialArea(a, b, b);
assertApprox(areaHalf, areaFull / 2, 0.0001, 'Area Half Fill');

// Area Empty / Full
assertApprox(MathUtils.calculatePartialArea(a, b, 0), 0, 0.0001, 'Area Empty (h=0)');
assertApprox(MathUtils.calculatePartialArea(a, b, 2 * b), areaFull, 0.0001, 'Area Full (h=2b)');

// Perimeter Full (Ramanujan) vs Wetted Perimeter Full (Integration)
const pTotal = MathUtils.calculatePerimeter(a, b);
const pWetFull = MathUtils.calculateWettedPerimeter(a, b, 2 * b);
// Note: Integration might have slight error, use 0.1% tolerance
assertApprox(pWetFull, pTotal, pTotal * 0.001, 'Wetted Perimeter Full == Total Perimeter');

// Perimeter Half
// Wetted perimeter at h=b should be exactly Half of total?
// Yes, symmetry.
const pWetHalf = MathUtils.calculateWettedPerimeter(a, b, b);
assertApprox(pWetHalf, pTotal / 2, pTotal * 0.001, 'Wetted Perimeter Half == Total/2');

// 2. Data Point Verification (from Document Row 1 approx)
// B=1500 (b=0.75), L=4244, Vol=11000
// Assuming A is fixed at 1800 (a=0.9) from context, or we solve for A?
// "Major axis A = overall width" ... "A = 1.8" in document example.
const testA = 1.8;
const testB = 1.5; // from doc Row 1 B=1500
const testL = 4.244;

const a_test = testA / 2;
const b_test = testB / 2;

const volCalc = MathUtils.calculateEllipseArea(a_test, b_test) * testL * 1000; // Liters
console.log(`Doc Row 1 Check: Calculated Vol ${volCalc.toFixed(1)} L vs Target 11000 L`);
if (Math.abs(volCalc - 11000) < 100) { // Allow slight rounding diff
    console.log('[PASS] Document Data Point Validation');
} else {
    console.warn('[WARN] Document Data Point Validation Logic Check needed');
}

console.log('--- Verification Complete ---');
