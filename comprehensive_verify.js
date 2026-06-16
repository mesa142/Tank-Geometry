/**
 * Comprehensive Calculation Verification for V.02
 * Validates against engineering formulas from documentation
 */

const MathUtils = require('./math_utils.js');

console.log("========================================");
console.log("V.02 CALCULATION VALIDATION REPORT");
console.log("========================================\n");

let passCount = 0;
let failCount = 0;

function verify(name, actual, expected, tolerance = 0.01) {
    const diff = Math.abs(actual - expected);
    const percentDiff = expected !== 0 ? (diff / Math.abs(expected)) * 100 : diff * 100;

    if (diff <= tolerance || percentDiff <= 1) {
        console.log(`[PASS] ${name}`);
        console.log(`       Expected: ${expected.toFixed(6)}, Got: ${actual.toFixed(6)}, Diff: ${percentDiff.toFixed(3)}%`);
        passCount++;
        return true;
    } else {
        console.log(`[FAIL] ${name}`);
        console.log(`       Expected: ${expected.toFixed(6)}, Got: ${actual.toFixed(6)}, Diff: ${percentDiff.toFixed(3)}%`);
        failCount++;
        return false;
    }
}

console.log("--- TEST 1: ELLIPSE AREA ---");
// Formula: A = π * a * b
const a1 = 1.1, b1 = 0.75;  // Semi-axes in meters (A=2200mm, B=1500mm)
const expectedArea1 = Math.PI * a1 * b1;  // 2.591813...
verify("Ellipse Area (a=1.1, b=0.75)", MathUtils.calculateEllipseArea(a1, b1), expectedArea1, 0.0001);

console.log("\n--- TEST 2: ELLIPSE PERIMETER (Ramanujan) ---");
// Formula: P ≈ π [ 3(a+b) - √((3a+b)(a+3b)) ]
const expectedPerim1 = Math.PI * (3 * (a1 + b1) - Math.sqrt((3 * a1 + b1) * (a1 + 3 * b1)));
verify("Perimeter Ramanujan (a=1.1, b=0.75)", MathUtils.calculatePerimeter(a1, b1), expectedPerim1, 0.0001);

console.log("\n--- TEST 3: PARTIAL FILL AREA ---");
// Test boundary conditions
verify("Partial Area h=0 (empty)", MathUtils.calculatePartialArea(a1, b1, 0), 0, 0.0001);
verify("Partial Area h=2b (full)", MathUtils.calculatePartialArea(a1, b1, 2 * b1), Math.PI * a1 * b1, 0.0001);
verify("Partial Area h=b (half)", MathUtils.calculatePartialArea(a1, b1, b1), Math.PI * a1 * b1 / 2, 0.001);

// Test intermediate value
// At h=b (half), y=0, formula gives arccos(0) - 0 = π/2, so Area = a*b*π/2 = half of total
console.log("\n--- TEST 4: WETTED PERIMETER ---");
verify("Wetted Perimeter h=0 (empty)", MathUtils.calculateWettedPerimeter(a1, b1, 0), 0, 0.0001);
verify("Wetted Perimeter h=2b (full)", MathUtils.calculateWettedPerimeter(a1, b1, 2 * b1), expectedPerim1, expectedPerim1 * 0.01);
verify("Wetted Perimeter h=b (half)", MathUtils.calculateWettedPerimeter(a1, b1, b1), expectedPerim1 / 2, expectedPerim1 * 0.01);

console.log("\n--- TEST 5: VOLUME CALCULATION ---");
// Using app's values: A=2200mm, B=1500mm, L=4000mm
const A_mm = 2200, B_mm = 1500, L_mm = 4000;
const a_m = A_mm / 2000, b_m = B_mm / 2000, L_m = L_mm / 1000;
const crossArea = Math.PI * a_m * b_m;
const volumeM3 = crossArea * L_m;
const volumeLiters = volumeM3 * 1000;
console.log(`  Manual Calculation:`);
console.log(`    a = ${a_m}m, b = ${b_m}m, L = ${L_m}m`);
console.log(`    Cross-section Area = π × ${a_m} × ${b_m} = ${crossArea.toFixed(6)} m²`);
console.log(`    Volume = ${crossArea.toFixed(6)} × ${L_m} = ${volumeM3.toFixed(6)} m³`);
console.log(`    Volume = ${volumeLiters.toFixed(2)} Liters`);

// Compare with MathUtils
const calcArea = MathUtils.calculateEllipseArea(a_m, b_m);
verify("Volume cross-section", calcArea, crossArea, 0.0001);

console.log("\n--- TEST 6: DOCUMENT EXAMPLE CHECK ---");
// From doc: A=1800mm, B=1200mm example mentioned
// a=0.9, b=0.6
const docA = 0.9, docB = 0.6;
const docPerim = MathUtils.calculatePerimeter(docA, docB);
const docManualPerim = Math.PI * (3 * (docA + docB) - Math.sqrt((3 * docA + docB) * (docA + 3 * docB)));
console.log(`  a=${docA}m, b=${docB}m`);
console.log(`  Perimeter: ${(docPerim * 1000).toFixed(1)} mm`);
verify("Doc example perimeter", docPerim, docManualPerim, 0.0001);

console.log("\n--- TEST 7: WEIGHT CALCULATION VERIFICATION ---");
// Weight = Perimeter × Length × Thickness × Density
// SS304 density = 8000 kg/m³
const DENSITY = 8000;
const perim_m = docPerim;  // meters
const length_m = 6;  // 6000mm
const thick_m = 0.002;  // 2mm
const shellVolume = perim_m * length_m * thick_m;
const shellWeight = shellVolume * DENSITY;
console.log(`  Shell weight for P=${(perim_m * 1000).toFixed(0)}mm, L=6000mm, t=2mm`);
console.log(`  Metal Volume = ${shellVolume.toFixed(6)} m³`);
console.log(`  Weight = ${shellWeight.toFixed(2)} kg`);

console.log("\n========================================");
console.log(`SUMMARY: ${passCount} PASSED, ${failCount} FAILED`);
console.log("========================================");

if (failCount > 0) {
    console.log("\n[!] Some tests failed - review required");
    process.exit(1);
} else {
    console.log("\n[✓] All calculations validated successfully");
    process.exit(0);
}
