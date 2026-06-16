/**
 * Math Utils for Tank Calculator
 * Organized into three sections:
 * 1. Pure Geometry - Area, perimeter, volume calculations
 * 2. Thermal/Jacket Logic - Wetted calculations
 * 3. Safety/Validation - Physical constraint enforcement
 */

// ============================================================================
// SECTION 1: PURE GEOMETRY - Elliptical Tank
// ============================================================================

const MathUtils = {
    /**
     * Calculates the area of an ellipse.
     * @param {number} a - Semi-major axis
     * @param {number} b - Semi-minor axis
     * @returns {number} Area
     */
    calculateEllipseArea: (a, b) => {
        return Math.PI * a * b;
    },

    /**
     * Calculates the perimeter of an ellipse using Ramanujan's approximation (2nd appx).
     * P ≈ π [ 3(a+b) - √((3a+b)(a+3b)) ]
     * @param {number} a - Semi-major axis
     * @param {number} b - Semi-minor axis
     * @returns {number} Perimeter
     */
    calculatePerimeter: (a, b) => {
        const h = Math.pow(a - b, 2) / Math.pow(a + b, 2);
        // Using the more accurate Ramanujan approximation often cited:
        // P ≈ π(a+b)(1 + 3h / (10 + sqrt(4 - 3h)))
        // But the document cites: π [ 3(a+b) - √((3a+b)(a+3b)) ] which is Ramanujan's 1st approximation. 
        // Let's stick to the one explicitly mentioned in the doc:
        const term = Math.sqrt((3 * a + b) * (a + 3 * b));
        return Math.PI * (3 * (a + b) - term);
    },

    /**
     * Calculates the area of the ellipse segment filled to height h.
     * Coordinate system: Center at (0,0), Bottom at (0, -b).
     * @param {number} a - Semi-major axis
     * @param {number} b - Semi-minor axis
     * @param {number} h - Liquid fill height from bottom (0 <= h <= 2b)
     * @returns {number} Filled Area
     */
    calculatePartialArea: (a, b, h) => {
        if (h <= 0) return 0;
        if (h >= 2 * b) return Math.PI * a * b;

        // y is the coordinate of the liquid surface relative to center (-b to +b)
        const y = h - b;

        // Formula: Area = a*b * [ arccos(-y/b) - (-y/b)*sqrt(1 - (-y/b)^2) ]
        // Note: Math.acos inputs -1 to 1.
        // If y = -b (empty), -y/b = 1, acos(1) = 0 -> Area = 0.
        // If y = b (full), -y/b = -1, acos(-1) = pi -> Area = pi*a*b.
        const ratio = -y / b;

        // Clamp for safety against floating point errors
        const clampedRatio = Math.max(-1, Math.min(1, ratio));

        const term1 = Math.acos(clampedRatio);
        const term2 = clampedRatio * Math.sqrt(1 - clampedRatio * clampedRatio);

        return a * b * (term1 - term2);
    },

    /**
     * Calculates the wetted perimeter using Numerical Integration (Simpson's Rule).
     * Integral of sqrt(a^2 cos^2 t + b^2 sin^2 t) dt
     * Limits: -pi/2 (bottom) to theta_f (fill level angle)
     * @param {number} a - Semi-major axis
     * @param {number} b - Semi-minor axis
     * @param {number} h - Liquid fill height
     * @param {number} steps - Number of integration steps (must be even)
     * @returns {number} Wetted Perimeter
     */
    calculateWettedPerimeter: (a, b, h, steps = 100) => {
        if (h <= 0) return 0;
        // Total perimeter check if full
        if (h >= 2 * b) return MathUtils.calculatePerimeter(a, b);

        const y = h - b;
        // theta_f = asin(y/b)
        // Range: -pi/2 to pi/2
        const theta_f = Math.asin(Math.max(-1, Math.min(1, y / b)));

        const start = -Math.PI / 2;
        const end = theta_f;
        const range = end - start;
        const stepSize = range / steps;

        const integrand = (theta) => {
            return Math.sqrt(Math.pow(a * Math.cos(theta), 2) + Math.pow(b * Math.sin(theta), 2));
        };

        let sum = integrand(start) + integrand(end);

        for (let i = 1; i < steps; i++) {
            const theta = start + i * stepSize;
            const weight = (i % 2 === 0) ? 2 : 4;
            sum += weight * integrand(theta);
        }

        // Simpson's rule: (b-a)/3n * [f(x0) + 4f(x1) + 2f(x2) + ... + f(xn)]
        // Here stepSize = (b-a)/n. So (stepSize/3) * sum
        return (stepSize / 3) * sum * 2;
        // WAIT: The parametric form ranges from 0 to 2pi for full ellipse.
        // This integral calculates ARC LENGTH. 
        // For a vertical slice from bottom up to theta_f.
        // Since the ellipse is symmetric, the wetted perimeter is 2 * arc length from -pi/2 to theta_f?
        // Let's verify. 
        // Center (0,0). Bottom is (0, -b) corresponding to t = -pi/2.
        // Surface is at y, corresponding to t = theta_f.
        // The integral gives length of ONE side of the arc.
        // We need DOUBLE this for the full wetted perimeter (left and right sides).
        // Yes, multiplying by 2.
    }
};

// ============================================================================
// SECTION 1: PURE GEOMETRY - Cylindrical Tank
// ============================================================================

/**
 * Math Utils for Cylindrical Tank Calculator (Horizontal Cylinder)
 * D = Diameter, r = D/2 (radius)
 * h = fill height from bottom (0 to D)
 */
const CylindricalMathUtils = {
    /**
     * Calculates the area of a circle.
     * @param {number} r - Radius
     * @returns {number} Area
     */
    calculateCircleArea: (r) => {
        return Math.PI * r * r;
    },

    /**
     * Calculates the perimeter (circumference) of a circle.
     * @param {number} r - Radius
     * @returns {number} Perimeter
     */
    calculateCirclePerimeter: (r) => {
        return 2 * Math.PI * r;
    },

    /**
     * Calculates the area of a circular segment filled to height h.
     * Coordinate system: Center at (0,0), Bottom at (0, -r).
     * @param {number} r - Radius
     * @param {number} h - Liquid fill height from bottom (0 <= h <= 2r = D)
     * @returns {number} Filled Area (circular segment)
     * 
     * Formula: A = r² × [θ - sin(θ)cos(θ)]  where θ = arccos((r-h)/r)
     * Or equivalently: A = r² × arccos((r-h)/r) - (r-h) × √(2rh - h²)
     */
    calculatePartialArea: (r, h) => {
        if (h <= 0) return 0;
        if (h >= 2 * r) return Math.PI * r * r;

        // Using the segment area formula
        // θ = arccos((r - h) / r)
        const ratio = (r - h) / r;
        const clampedRatio = Math.max(-1, Math.min(1, ratio));
        const theta = Math.acos(clampedRatio);

        // Area = r² × (θ - sin(θ)cos(θ))
        // sin(θ)cos(θ) = 0.5 × sin(2θ)
        const area = r * r * (theta - Math.sin(theta) * Math.cos(theta));

        return area;
    },

    /**
     * Calculates the wetted perimeter (arc length) for a partially filled cylinder.
     * @param {number} r - Radius
     * @param {number} h - Liquid fill height from bottom (0 <= h <= 2r = D)
     * @returns {number} Wetted Perimeter (arc length)
     * 
     * Formula: P_wet = 2 × r × θ  where θ = arccos((r-h)/r)
     */
    calculateWettedPerimeter: (r, h) => {
        if (h <= 0) return 0;
        if (h >= 2 * r) return 2 * Math.PI * r; // Full circumference

        // θ = arccos((r - h) / r)
        const ratio = (r - h) / r;
        const clampedRatio = Math.max(-1, Math.min(1, ratio));
        const theta = Math.acos(clampedRatio);

        // Arc length = 2 × r × θ (for both sides of the segment)
        return 2 * r * theta;
    }
};

// ============================================================================
// SECTION 2: THERMAL/JACKET LOGIC - Coverage Calculations
// ============================================================================

const JacketUtils = {
    /**
     * Calculates the wetted area with physical constraint enforcement.
     * CRITICAL: Wetted area can NEVER exceed the total pillow jacket area.
     * 
     * @param {number} rawWettedPerimeter - Calculated wetted perimeter (m)
     * @param {number} length - Tank length (m)
     * @param {number} totalPJArea - Total pillow jacket area (m²)
     * @returns {number} Capped wetted area (m²)
     */
    getCappedWettedArea: (rawWettedPerimeter, length, totalPJArea) => {
        const rawWettedArea = rawWettedPerimeter * length;
        return Math.min(rawWettedArea, totalPJArea);
    },

    /**
     * Calculates wetted area coverage percentage.
     * Ensures physical constraint: result can never exceed 100%.
     * 
     * @param {number} wettedArea - Wetted area (m²)
     * @param {number} totalPJArea - Total pillow jacket area (m²)
     * @returns {number} Coverage percentage (0-100)
     */
    getCoveragePercentage: (wettedArea, totalPJArea) => {
        if (totalPJArea <= 0) return 0;
        return Math.min(100, (wettedArea / totalPJArea) * 100);
    },

    /**
     * Calculates the PJ-wetted area (portion of PJ that is wetted).
     * This is the minimum of wetted perimeter and PJ perimeter, times length.
     * 
     * @param {number} wettedPerimeter - Wetted perimeter (m)
     * @param {number} pjPerimeter - PJ perimeter (m)
     * @param {number} length - Tank length (m)
     * @returns {number} PJ wetted area (m²)
     */
    getPJWettedArea: (wettedPerimeter, pjPerimeter, length) => {
        const pjPerimWetted = Math.min(wettedPerimeter, pjPerimeter);
        return pjPerimWetted * length;
    }
};

// ============================================================================
// SECTION 3: SAFETY/VALIDATION - Physical Constraint Checks
// ============================================================================

const ValidationUtils = {
    /**
     * Validates that wetted area does not exceed total PJ area.
     * Engineering invariant: Wetted Area ≤ Total PJ Area
     * 
     * @param {number} wettedArea - Wetted area (m²)
     * @param {number} totalPJArea - Total PJ area (m²)
     * @returns {boolean} True if valid
     */
    isWettedAreaValid: (wettedArea, totalPJArea) => {
        return wettedArea <= totalPJArea * 1.001; // Allow 0.1% tolerance for floating point
    },

    /**
     * Validates that coverage percentage does not exceed 100%.
     * Engineering invariant: % Wetted ≤ 100%
     * 
     * @param {number} coveragePercent - Coverage percentage
     * @returns {boolean} True if valid
     */
    isCoverageValid: (coveragePercent) => {
        return coveragePercent <= 100.1; // Allow 0.1% tolerance for floating point
    },

    /**
     * Validates that volume at 100% PJ coverage does not exceed total volume.
     * Engineering invariant: Volume @ 100% PJ ≤ Total Volume
     * 
     * @param {number} volume100PJ - Volume at 100% PJ coverage (L)
     * @param {number} totalVolume - Total tank volume (L)
     * @returns {boolean} True if valid
     */
    isVolumeValid: (volume100PJ, totalVolume) => {
        return volume100PJ <= totalVolume * 1.001; // Allow 0.1% tolerance
    },

    /**
     * Comprehensive validation of all physical constraints.
     * Returns detailed error messages if any constraint is violated.
     * 
     * @param {object} metrics - Tank metrics to validate
     * @returns {object} { valid: boolean, errors: string[] }
     */
    validateMetrics: (metrics) => {
        const errors = [];

        if (!ValidationUtils.isWettedAreaValid(metrics.shellAreaWetted, metrics.pjAreaTotal)) {
            errors.push(`Wetted area (${metrics.shellAreaWetted.toFixed(3)} m²) exceeds PJ area (${metrics.pjAreaTotal.toFixed(3)} m²)`);
        }

        if (!ValidationUtils.isCoverageValid(metrics.pctWetShellOfPJ)) {
            errors.push(`Coverage percentage (${metrics.pctWetShellOfPJ.toFixed(1)}%) exceeds 100%`);
        }

        if (metrics.volFilled > metrics.volGross * 1.001) {
            errors.push(`Filled volume (${metrics.volFilled.toFixed(1)} L) exceeds total volume (${metrics.volGross.toFixed(1)} L)`);
        }

        return {
            valid: errors.length === 0,
            errors
        };
    }
};

// ============================================================================
// SECTION 4: INVERSE SOLVERS - For 100% PJ Coverage
// ============================================================================

const InverseSolvers = {
    /**
     * Solves for the liquid volume required to achieve 100% pillow jacket coverage.
     * Uses bisection method for elliptical tanks.
     * 
     * @param {number} a - Semi-major axis (m)
     * @param {number} b - Semi-minor axis (m)
     * @param {number} length - Tank length (m)
     * @param {number} pjPerimeter - PJ perimeter (m)
     * @param {number} tolerance - Convergence tolerance (default: 0.001)
     * @returns {object} { height: number, volume: number, iterations: number }
     */
    solveEllipticalFor100PJ: (a, b, length, pjPerimeter, tolerance = 0.001) => {
        const totalPerimeter = MathUtils.calculatePerimeter(a, b);

        // If PJ perimeter >= total perimeter, full tank achieves 100%
        if (pjPerimeter >= totalPerimeter) {
            const fullVolume = Math.PI * a * b * length * 1000; // Convert to liters
            return {
                height: 2 * b * 1000, // Convert to mm
                volume: fullVolume,
                iterations: 0,
                coverage: 100
            };
        }

        // Bisection method to find height where wetted perimeter = PJ perimeter
        let hMin = 0;
        let hMax = 2 * b;
        let iterations = 0;
        const maxIterations = 100;

        while (iterations < maxIterations && (hMax - hMin) > tolerance) {
            const hMid = (hMin + hMax) / 2;
            const wettedPerim = MathUtils.calculateWettedPerimeter(a, b, hMid);

            if (wettedPerim < pjPerimeter) {
                hMin = hMid;
            } else {
                hMax = hMid;
            }
            iterations++;
        }

        const heightFor100PJ = (hMin + hMax) / 2;
        const areaFilled = MathUtils.calculatePartialArea(a, b, heightFor100PJ);
        const volumeFor100PJ = areaFilled * length * 1000; // Convert to liters

        return {
            height: heightFor100PJ * 1000, // Convert to mm
            volume: volumeFor100PJ,
            iterations,
            coverage: 100
        };
    },

    /**
     * Solves for the liquid volume required to achieve 100% pillow jacket coverage.
     * Analytical solution for cylindrical tanks.
     * 
     * @param {number} r - Radius (m)
     * @param {number} length - Tank length (m)
     * @param {number} pjPerimeter - PJ perimeter (m)
     * @returns {object} { height: number, volume: number }
     */
    solveCylindricalFor100PJ: (r, length, pjPerimeter) => {
        const totalPerimeter = CylindricalMathUtils.calculateCirclePerimeter(r);

        // If PJ perimeter >= total perimeter, full tank achieves 100%
        if (pjPerimeter >= totalPerimeter) {
            const fullVolume = Math.PI * r * r * length * 1000; // Convert to liters
            return {
                height: 2 * r * 1000, // Convert to mm (diameter)
                volume: fullVolume,
                coverage: 100
            };
        }

        // For cylindrical tank: wetted perimeter = 2 * r * θ
        // We need: 2 * r * θ = pjPerimeter
        // So: θ = pjPerimeter / (2 * r)
        const theta = pjPerimeter / (2 * r);

        // From θ = arccos((r - h) / r), we can solve for h:
        // cos(θ) = (r - h) / r
        // r * cos(θ) = r - h
        // h = r - r * cos(θ) = r * (1 - cos(θ))
        const heightFor100PJ = r * (1 - Math.cos(theta));

        // Calculate volume at this height
        const areaFilled = CylindricalMathUtils.calculatePartialArea(r, heightFor100PJ);
        const volumeFor100PJ = areaFilled * length * 1000; // Convert to liters

        return {
            height: heightFor100PJ * 1000, // Convert to mm
            volume: volumeFor100PJ,
            coverage: 100
        };
    }
};

if (typeof module !== 'undefined') {
    module.exports = {
        MathUtils,
        CylindricalMathUtils,
        JacketUtils,
        ValidationUtils,
        InverseSolvers
    };
}
