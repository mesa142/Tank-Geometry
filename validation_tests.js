/**
 * Comprehensive Physical Constraints Validation
 * Tests engineering invariants that must always hold true
 */

// Tank test data
const testCases = {
    elliptical: {
        A: 2200, B: 1500, L: 4000, Pf: 800, Pj: 4800, ts: 2, tj: 0.8,
        tankType: 'elliptical'
    },
    cylindrical: {
        D: 1800, L: 4000, Pf: 900, Pj: 4500, ts: 2, tj: 0.8,
        tankType: 'cylindrical'
    }
};

console.log("=== PHYSICAL CONSTRAINTS VALIDATION SUITE ===\n");

// Test 1: Wetted Area ≤ Total PJ Area
console.log("Test 1: Wetted Area ≤ Total PJ Area");
let test1Pass = true;

const ellRes = computeTankMetrics(testCases.elliptical);
if (ellRes.shellAreaWetted > ellRes.pjAreaTotal * 1.001) {
    console.error(`  ❌ ELLIPTICAL FAIL: Wetted Area (${ellRes.shellAreaWetted.toFixed(3)} m²) > PJ Area (${ellRes.pjAreaTotal.toFixed(3)} m²)`);
    test1Pass = false;
} else {
    console.log(`  ✓ Elliptical PASS: Wetted ${ellRes.shellAreaWetted.toFixed(3)} m² <= PJ ${ellRes.pjAreaTotal.toFixed(3)} m²`);
}

const cylRes = computeCylindricalTankMetrics(testCases.cylindrical);
if (cylRes.shellAreaWetted > cylRes.pjAreaTotal * 1.001) {
    console.error(`  ❌ CYLINDRICAL FAIL: Wetted Area (${cylRes.shellAreaWetted.toFixed(3)} m²) > PJ Area (${cylRes.pjAreaTotal.toFixed(3)} m²)`);
    test1Pass = false;
} else {
    console.log(`  ✓ Cylindrical PASS: Wetted ${cylRes.shellAreaWetted.toFixed(3)} m² <= PJ ${cylRes.pjAreaTotal.toFixed(3)} m²`);
}

console.log(test1Pass ? "  ✅ TEST 1 PASS\n" : "  ❌ TEST 1 FAIL\n");

// Test 2: % Wetted ≤ 100%
console.log("Test 2: Coverage Percentage ≤ 100%");
let test2Pass = true;

if (ellRes.pctWetShellOfPJ > 100.1) {
    console.error(`  ❌ ELLIPTICAL FAIL: Coverage ${ellRes.pctWetShellOfPJ.toFixed(1)}% > 100%`);
    test2Pass = false;
} else {
    console.log(`  ✓ Elliptical PASS: Coverage ${ellRes.pctWetShellOfPJ.toFixed(1)}% <= 100%`);
}

if (cylRes.pctWetShellOfPJ > 100.1) {
    console.error(`  ❌ CYLINDRICAL FAIL: Coverage ${cylRes.pctWetShellOfPJ.toFixed(1)}% > 100%`);
    test2Pass = false;
} else {
    console.log(`  ✓ Cylindrical PASS: Coverage ${cylRes.pctWetShellOfPJ.toFixed(1)}% <= 100%`);
}

console.log(test2Pass ? "  ✅ TEST 2 PASS\n" : "  ❌ TEST 2 FAIL\n");

// Test 3: Volume @ 100% PJ ≤ Total Volume
console.log("Test 3: Volume @ 100% PJ Coverage ≤ Total Volume");
let test3Pass = true;

if (ellRes.volumeFor100PJ > ellRes.volGross * 1.001) {
    console.error(`  ❌ ELLIPTICAL FAIL: Vol@100%PJ (${ellRes.volumeFor100PJ.toFixed(1)} L) > Total (${ellRes.volGross.toFixed(1)} L)`);
    test3Pass = false;
} else {
    console.log(`  ✓ Elliptical PASS: Vol@100%PJ ${ellRes.volumeFor100PJ.toFixed(1)} L <= Total ${ellRes.volGross.toFixed(1)} L`);
}

if (cylRes.volumeFor100PJ > cylRes.volGross * 1.001) {
    console.error(`  ❌ CYLINDRICAL FAIL: Vol@100%PJ (${cylRes.volumeFor100PJ.toFixed(1)} L) > Total (${cylRes.volGross.toFixed(1)} L)`);
    test3Pass = false;
} else {
    console.log(`  ✓ Cylindrical PASS: Vol@100%PJ ${cylRes.volumeFor100PJ.toFixed(1)} L <= Total ${cylRes.volGross.toFixed(1)} L`);
}

console.log(test3Pass ? "  ✅ TEST 3 PASS\n" : "  ❌ TEST 3 FAIL\n");

// Test 4: Filled Volume ≤ Total Volume
console.log("Test 4: Filled Volume ≤ Total Volume");
let test4Pass = true;

if (ellRes.volFilled > ellRes.volGross * 1.001) {
    console.error(`  ❌ ELLIPTICAL FAIL: Filled (${ellRes.volFilled.toFixed(1)} L) > Total (${ellRes.volGross.toFixed(1)} L)`);
    test4Pass = false;
} else {
    console.log(`  ✓ Elliptical PASS: Filled ${ellRes.volFilled.toFixed(1)} L <= Total ${ellRes.volGross.toFixed(1)} L`);
}

if (cylRes.volFilled > cylRes.volGross * 1.001) {
    console.error(`  ❌ CYLINDRICAL FAIL: Filled (${cylRes.volFilled.toFixed(1)} L) > Total (${cylRes.volGross.toFixed(1)} L)`);
    test4Pass = false;
} else {
    console.log(`  ✓ Cylindrical PASS: Filled ${cylRes.volFilled.toFixed(1)} L <= Total ${cylRes.volGross.toFixed(1)} L`);
}

console.log(test4Pass ? "  ✅ TEST 4 PASS\n" : "  ❌ TEST 4 FAIL\n");

// Test 5: Edge Cases - Maximum PJ Width
console.log("Test 5: Edge Case - Maximum PJ Width (PJ > Total Perimeter)");
let test5Pass = true;

const ellEdge = computeTankMetrics({ ...testCases.elliptical, Pj: 10000 }); // Very large PJ
if (ellEdge.pctWetShellOfPJ > 100.1) {
    console.error(`  ❌ ELLIPTICAL FAIL: Max PJ edge case coverage ${ellEdge.pctWetShellOfPJ.toFixed(1)}% > 100%`);
    test5Pass = false;
} else {
    console.log(`  ✓ Elliptical PASS: Max PJ edge case coverage ${ellEdge.pctWetShellOfPJ.toFixed(1)}% <= 100%`);
}

const cylEdge = computeCylindricalTankMetrics({ ...testCases.cylindrical, Pj: 10000 }); // Very large PJ
if (cylEdge.pctWetShellOfPJ > 100.1) {
    console.error(`  ❌ CYLINDRICAL FAIL: Max PJ edge case coverage ${cylEdge.pctWetShellOfPJ.toFixed(1)}% > 100%`);
    test5Pass = false;
} else {
    console.log(`  ✓ Cylindrical PASS: Max PJ edge case coverage ${cylEdge.pctWetShellOfPJ.toFixed(1)}% <= 100%`);
}

console.log(test5Pass ? "  ✅ TEST 5 PASS\n" : "  ❌ TEST 5 FAIL\n");

// Test 6: Edge Cases - Minimum PJ Width
console.log("Test 6: Edge Case - Minimum PJ Width (PJ = 0)");
let test6Pass = true;

const ellMin = computeTankMetrics({ ...testCases.elliptical, Pj: 0 });
if (ellMin.pctWetShellOfPJ !== 0 && ellMin.pctWetShellOfPJ > 0.1) {
    console.error(`  ❌ ELLIPTICAL FAIL: Zero PJ should give 0% coverage, got ${ellMin.pctWetShellOfPJ.toFixed(1)}%`);
    test6Pass = false;
} else {
    console.log(`  ✓ Elliptical PASS: Zero PJ gives ${ellMin.pctWetShellOfPJ.toFixed(1)}% coverage`);
}

const cylMin = computeCylindricalTankMetrics({ ...testCases.cylindrical, Pj: 0 });
if (cylMin.pctWetShellOfPJ !== 0 && cylMin.pctWetShellOfPJ > 0.1) {
    console.error(`  ❌ CYLINDRICAL FAIL: Zero PJ should give 0% coverage, got ${cylMin.pctWetShellOfPJ.toFixed(1)}%`);
    test6Pass = false;
} else {
    console.log(`  ✓ Cylindrical PASS: Zero PJ gives ${cylMin.pctWetShellOfPJ.toFixed(1)}% coverage`);
}

console.log(test6Pass ? "  ✅ TEST 6 PASS\n" : "  ❌ TEST 6 FAIL\n");

// Test 7: ValidationUtils Comprehensive Check
console.log("Test 7: ValidationUtils.validateMetrics()");
let test7Pass = true;

const ellValidation = ValidationUtils.validateMetrics(ellRes);
if (!ellValidation.valid) {
    console.error(`  ❌ ELLIPTICAL FAIL: Validation errors: ${ellValidation.errors.join('; ')}`);
    test7Pass = false;
} else {
    console.log(`  ✓ Elliptical PASS: All validation checks passed`);
}

const cylValidation = ValidationUtils.validateMetrics(cylRes);
if (!cylValidation.valid) {
    console.error(`  ❌ CYLINDRICAL FAIL: Validation errors: ${cylValidation.errors.join('; ')}`);
    test7Pass = false;
} else {
    console.log(`  ✓ Cylindrical PASS: All validation checks passed`);
}

console.log(test7Pass ? "  ✅ TEST 7 PASS\n" : "  ❌ TEST 7 FAIL\n");

// Final Summary
const allPass = test1Pass && test2Pass && test3Pass && test4Pass && test5Pass && test6Pass && test7Pass;
console.log("===========================================");
console.log(allPass ? "✅ ALL TESTS PASSED" : "❌ SOME TESTS FAILED");
console.log("===========================================");
