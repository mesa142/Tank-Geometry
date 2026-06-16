// Main Application Script

// Constants
const DENSITY_SS304 = 8000; // kg/m^3

// Global State
let tankChart = null;
let optimizerChart = null;
let reportQueue = [];
let optimizerResults = []; // Store full grid results
let currentTankType = 'elliptical'; // 'elliptical' or 'cylindrical'

document.addEventListener('DOMContentLoaded', () => {
    setupTabs();
    setupTankTypeSelector();
    setupCalculatorListeners();
    setupOptimizerListeners();
    setupReportListeners();

    // Initial Calculation
    calculateCase1();
});

// --- Tank Type Handling ---
function setupTankTypeSelector() {
    const selector = document.getElementById('tank-type-selector');
    if (selector) {
        selector.addEventListener('change', (e) => {
            currentTankType = e.target.value;
            updateTankTypeUI();
            calculateCase1();
        });
    }
}

function updateTankTypeUI() {
    const isElliptical = currentTankType === 'elliptical';

    // Calculator inputs
    document.getElementById('elliptical-inputs')?.classList.toggle('hidden', !isElliptical);
    document.getElementById('cylindrical-inputs')?.classList.toggle('hidden', isElliptical);

    // Optimizer inputs
    document.querySelectorAll('.opt-elliptical-input').forEach(el => el.classList.toggle('hidden', !isElliptical));
    document.querySelectorAll('.opt-cylindrical-input').forEach(el => el.classList.toggle('hidden', isElliptical));

    // Update Pf input and slider max based on tank type
    const pfInput = document.getElementById('calc-Pf');
    const slider = document.getElementById('calc-Pf-slider');

    if (isElliptical) {
        // For elliptical tank: max is B (minor axis height)
        const B = parseFloat(document.getElementById('calc-B').value) || 0;
        pfInput.max = B;
        pfInput.min = 0;

        // Update slider position based on current Pf value relative to B
        const currentPf = parseFloat(pfInput.value) || 0;
        slider.value = B > 0 ? (currentPf / B) * 100 : 0;
    } else {
        // For cylindrical tank: max is D (diameter)
        const D = parseFloat(document.getElementById('calc-D').value) || 0;
        pfInput.max = D;
        pfInput.min = 0;

        // Update slider position based on current Pf value relative to D
        const currentPf = parseFloat(pfInput.value) || 0;
        slider.value = D > 0 ? (currentPf / D) * 100 : 0;
    }
}

// --- Tab Handling ---
function setupTabs() {
    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));

            tab.classList.add('active');
            const tabId = tab.dataset.tab;
            document.getElementById(tabId).classList.add('active');
        });
    });
}

// --- Case 1: Calculator Logic ---
function setupCalculatorListeners() {
    const inputs = ['calc-A', 'calc-B', 'calc-D', 'calc-L', 'calc-Pf', 'calc-Pj', 'calc-ts', 'calc-tj'];
    inputs.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', calculateCase1);
    });

    document.getElementById('calc-range-mode').addEventListener('change', (e) => {
        const isRange = e.target.checked;
        document.getElementById('single-length-input').classList.toggle('hidden', isRange);
        document.getElementById('range-length-input').classList.toggle('hidden', !isRange);
    });

    document.getElementById('btn-run-range').addEventListener('click', runRangeAnalysis);

    const pfInput = document.getElementById('calc-Pf');
    const bInput = document.getElementById('calc-B');
    const dInput = document.getElementById('calc-D');
    const slider = document.getElementById('calc-Pf-slider');

    // When Pf input changes, update slider position
    pfInput.addEventListener('input', () => {
        const val = parseFloat(pfInput.value) || 0;
        // Get the correct max based on tank type
        const max = currentTankType === 'cylindrical'
            ? (parseFloat(dInput.value) || 1)
            : (parseFloat(bInput.value) || 1);
        slider.value = (val / max) * 100;
        calculateCase1();
    });

    // When slider changes, update Pf input
    slider.addEventListener('input', () => {
        const pct = parseFloat(slider.value);
        // Get the correct max based on tank type
        const max = currentTankType === 'cylindrical'
            ? (parseFloat(dInput.value) || 0)
            : (parseFloat(bInput.value) || 0);
        pfInput.value = Math.round((pct / 100) * max);
        calculateCase1();
    });

    // When B changes (elliptical), update Pf max and recalculate
    bInput.addEventListener('input', () => {
        if (currentTankType === 'elliptical') {
            const B = parseFloat(bInput.value) || 0;
            pfInput.max = B;
            // Keep Pf within bounds
            const currentPf = parseFloat(pfInput.value) || 0;
            if (currentPf > B) {
                pfInput.value = B;
            }
            // Update slider
            slider.value = B > 0 ? (parseFloat(pfInput.value) / B) * 100 : 0;
        }
    });

    // When D changes (cylindrical), update Pf max and recalculate
    dInput.addEventListener('input', () => {
        if (currentTankType === 'cylindrical') {
            const D = parseFloat(dInput.value) || 0;
            pfInput.max = D;
            // Keep Pf within bounds
            const currentPf = parseFloat(pfInput.value) || 0;
            if (currentPf > D) {
                pfInput.value = D;
            }
            // Update slider
            slider.value = D > 0 ? (parseFloat(pfInput.value) / D) * 100 : 0;
        }
    });

    document.getElementById('btn-level-chart').addEventListener('click', generateLevelChart);
}

function calculateCase1() {
    if (document.getElementById('calc-range-mode').checked) return;

    const data = getCase1Inputs();
    if (!data) return;

    let results;
    if (currentTankType === 'cylindrical') {
        results = computeCylindricalTankMetrics(data);
        updateUI(results);
        drawCylindricalTankCanvas(data.D, data.Pf, data.ts, data.tj);
    } else {
        results = computeTankMetrics(data);
        updateUI(results);
        drawTankCanvas(data.A, data.B, data.Pf, data.ts, data.tj);
    }
}

function getCase1Inputs() {
    const L = parseFloat(document.getElementById('calc-L').value) || 0;
    const Pf = parseFloat(document.getElementById('calc-Pf').value) || 0;
    const Pj = parseFloat(document.getElementById('calc-Pj').value) || 0;
    const ts = parseFloat(document.getElementById('calc-ts').value) || 0;
    const tj = parseFloat(document.getElementById('calc-tj').value) || 0;

    if (currentTankType === 'cylindrical') {
        const D = parseFloat(document.getElementById('calc-D').value) || 0;
        if (D <= 0) return null;
        return { D, L, Pf, Pj, ts, tj, tankType: 'cylindrical' };
    } else {
        const A = parseFloat(document.getElementById('calc-A').value) || 0;
        const B = parseFloat(document.getElementById('calc-B').value) || 0;
        if (A <= 0 || B <= 0) return null;
        return { A, B, L, Pf, Pj, ts, tj, tankType: 'elliptical' };
    }
}

function computeTankMetrics(data) {
    const Am = data.A / 1000;
    const Bm = data.B / 1000;
    const Lm = data.L / 1000;
    const Pfm = data.Pf / 1000;
    const Pjm = data.Pj / 1000;
    const tsm = data.ts / 1000;
    const tjm = data.tj / 1000;

    const a = Am / 2;
    const b = Bm / 2;

    const areaTotal = MathUtils.calculateEllipseArea(a, b);
    const periTotal = MathUtils.calculatePerimeter(a, b);

    const volGross = areaTotal * Lm * 1000;
    const areaFilled = MathUtils.calculatePartialArea(a, b, Pfm);
    const volFilled = areaFilled * Lm * 1000;
    const pctFilled = (volGross > 0) ? (volFilled / volGross) * 100 : 0;

    const periWetted = MathUtils.calculateWettedPerimeter(a, b, Pfm);
    const periPJ = Pjm;

    const shellAreaTotal = periTotal * Lm;
    const pjAreaTotal = Pjm * Lm;

    // CRITICAL FIX: Apply physical constraint - wetted area cannot exceed total PJ area
    const shellAreaWetted = JacketUtils.getCappedWettedArea(periWetted, Lm, pjAreaTotal);
    const pjAreaWetted = JacketUtils.getPJWettedArea(periWetted, Pjm, Lm);
    const pctWetShellOfPJ = JacketUtils.getCoveragePercentage(shellAreaWetted, pjAreaTotal);

    // Calculate 100% PJ coverage metrics (inverse solver)
    const pjCoverage100 = InverseSolvers.solveEllipticalFor100PJ(a, b, Lm, Pjm);

    const volShellMat = periTotal * Lm * tsm;
    const weightShell = volShellMat * DENSITY_SS304;

    const volJacketMat = Pjm * Lm * tjm;
    const weightJacket = volJacketMat * DENSITY_SS304;
    const weightTotal = weightShell + weightJacket;

    return {
        ...data,
        volGross,
        volFilled,
        pctFilled,
        periTotal,
        periWetted,
        periPJ,
        shellAreaTotal,
        pjAreaTotal,
        shellAreaWetted,
        pjAreaWetted,
        pctWetShellOfPJ,
        // 100% PJ Coverage metrics
        heightFor100PJ: pjCoverage100.height,
        volumeFor100PJ: pjCoverage100.volume,
        // Weight
        weightShell,
        weightJacket,
        weightTotal
    };
}

/**
 * Compute metrics for horizontal cylindrical tank
 * Uses D (diameter) instead of A and B
 */
function computeCylindricalTankMetrics(data) {
    const Dm = data.D / 1000;  // Diameter in meters
    const Lm = data.L / 1000;
    const Pfm = data.Pf / 1000;
    const Pjm = data.Pj / 1000;
    const tsm = data.ts / 1000;
    const tjm = data.tj / 1000;

    const r = Dm / 2;  // Radius

    const areaTotal = CylindricalMathUtils.calculateCircleArea(r);
    const periTotal = CylindricalMathUtils.calculateCirclePerimeter(r);

    const volGross = areaTotal * Lm * 1000;  // Convert m³ to liters
    const areaFilled = CylindricalMathUtils.calculatePartialArea(r, Pfm);
    const volFilled = areaFilled * Lm * 1000;
    const pctFilled = (volGross > 0) ? (volFilled / volGross) * 100 : 0;

    const periWetted = CylindricalMathUtils.calculateWettedPerimeter(r, Pfm);
    const periPJ = Pjm;

    const shellAreaTotal = periTotal * Lm;
    const pjAreaTotal = Pjm * Lm;

    // CRITICAL FIX: Apply physical constraint - wetted area cannot exceed total PJ area
    const shellAreaWetted = JacketUtils.getCappedWettedArea(periWetted, Lm, pjAreaTotal);
    const pjAreaWetted = JacketUtils.getPJWettedArea(periWetted, Pjm, Lm);
    const pctWetShellOfPJ = JacketUtils.getCoveragePercentage(shellAreaWetted, pjAreaTotal);

    // Calculate 100% PJ coverage metrics (inverse solver)
    const pjCoverage100 = InverseSolvers.solveCylindricalFor100PJ(r, Lm, Pjm);

    const volShellMat = periTotal * Lm * tsm;
    const weightShell = volShellMat * DENSITY_SS304;

    const volJacketMat = Pjm * Lm * tjm;
    const weightJacket = volJacketMat * DENSITY_SS304;
    const weightTotal = weightShell + weightJacket;

    return {
        ...data,
        // For compatibility with elliptical UI, map D to A and B
        A: data.D,  // Width = D for display purposes
        B: data.D,  // Height = D for circular cross-section
        volGross,
        volFilled,
        pctFilled,
        periTotal,
        periWetted,
        periPJ,
        shellAreaTotal,
        pjAreaTotal,
        shellAreaWetted,
        pjAreaWetted,
        pctWetShellOfPJ,
        // 100% PJ Coverage metrics
        heightFor100PJ: pjCoverage100.height,
        volumeFor100PJ: pjCoverage100.volume,
        // Weight
        weightShell,
        weightJacket,
        weightTotal
    };
}

function updateUI(res) {
    document.getElementById('c1-vol-total').textContent = res.volGross.toFixed(1);
    document.getElementById('c1-vol-fill').textContent = res.volFilled.toFixed(1);
    document.getElementById('c1-vol-pct').textContent = res.pctFilled.toFixed(1) + '%';

    document.getElementById('c2-peri-total').textContent = (res.periTotal * 1000).toFixed(1);
    document.getElementById('c2-peri-pj').textContent = (res.periPJ * 1000).toFixed(1);
    document.getElementById('c2-peri-wet').textContent = (res.periWetted * 1000).toFixed(1);

    document.getElementById('c3-area-total').textContent = res.shellAreaTotal.toFixed(2);
    document.getElementById('c3-area-pj').textContent = res.pjAreaTotal.toFixed(2);
    document.getElementById('c3-area-wet').textContent = res.shellAreaWetted.toFixed(2);
    document.getElementById('c3-area-pct-pj').textContent = res.pctWetShellOfPJ.toFixed(1) + '%';

    document.getElementById('c4-wt-shell').textContent = res.weightShell.toFixed(1);
    document.getElementById('c4-wt-jacket').textContent = res.weightJacket.toFixed(1);
    document.getElementById('c4-wt-total').textContent = res.weightTotal.toFixed(1);
}

/**
 * Draw Front View - FIXED SIZE geometry (representational only)
 * Ellipse size is constant; only fill level changes based on Pf/B ratio
 */
function drawTankCanvas(A, B, Pf, ts, tj) {
    const canvas = document.getElementById('tankCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const parent = canvas.parentElement;

    // Set canvas size to fill parent
    canvas.width = parent.clientWidth;
    canvas.height = parent.clientHeight - 20;

    const cw = canvas.width;
    const ch = canvas.height;
    ctx.clearRect(0, 0, cw, ch);

    // Calculate optimal size - LARGER to fill space
    const padding = 30;
    const availableWidth = cw - padding * 2;
    const availableHeight = ch - padding * 2;

    const cx = cw / 2;
    const cy = ch / 2 + 5;
    const rx = Math.min(availableWidth * 0.42, availableHeight * 0.58);  // Wider ellipse
    const ry = Math.min(availableHeight * 0.42, rx * 0.72);  // Consistent aspect ratio

    // Calculate fill percentage (only this is dynamic)
    const fillRatio = B > 0 ? Math.min(Pf / B, 1) : 0;
    const fillHeight = fillRatio * (ry * 2);
    const liquidTop = (cy + ry) - fillHeight;

    // Draw liquid fill (clipped to ellipse)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
    ctx.clip();

    if (fillRatio > 0) {
        ctx.fillStyle = 'rgba(59, 130, 246, 0.45)';
        ctx.fillRect(cx - rx, liquidTop, rx * 2, fillHeight);
    }
    ctx.restore();

    // Draw shell outline
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw jacket outline (dashed)
    const jacketGap = 6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + jacketGap, ry + jacketGap, 0, 0, 2 * Math.PI);
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Dimension labels (text only - annotations)
    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px Inter';
    ctx.textAlign = 'center';

    // A label (horizontal) - above ellipse
    ctx.fillText(`A: ${A} mm`, cx, cy - ry - jacketGap - 8);

    // B label (vertical) - right side
    ctx.save();
    ctx.translate(cx + rx + jacketGap + 12, cy);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(`B: ${B} mm`, 0, 0);
    ctx.restore();

    // Fill level indicator
    if (fillRatio > 0) {
        ctx.fillStyle = '#60a5fa';
        ctx.font = '9px JetBrains Mono';
        ctx.fillText(`Pf: ${Pf} mm (${(fillRatio * 100).toFixed(0)}%)`, cx, cy + ry + jacketGap + 14);
    }

    // Draw side view
    drawSideCanvas(A, B, Pf, ts, tj);
}

/**
 * Draw Side View - Rectangle showing Length L
 */
function drawSideCanvas(A, B, Pf, ts, tj) {
    const canvas = document.getElementById('sideCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const parent = canvas.parentElement;

    canvas.width = parent.clientWidth;
    canvas.height = parent.clientHeight - 20;

    const cw = canvas.width;
    const ch = canvas.height;
    ctx.clearRect(0, 0, cw, ch);

    // Get L value
    const L = parseFloat(document.getElementById('calc-L').value) || 0;

    // Calculate optimal size - MUST match front view height exactly
    const padding = 30;
    const availableWidth = cw - padding * 2;
    const availableHeight = ch - padding * 2;

    // Match front view: rx = min(width*0.42, height*0.58), ry = min(height*0.42, rx*0.72)
    const frontRx = Math.min(availableWidth * 0.42, availableHeight * 0.58);
    const frontRy = Math.min(availableHeight * 0.42, frontRx * 0.72);

    // Side view height = front view B height (ry * 2)
    const rectHeight = frontRy * 2;
    const rectWidth = Math.min(availableWidth * 0.80, rectHeight * 2.2);  // L is wider
    const rx = (cw - rectWidth) / 2;
    const ry = (ch - rectHeight) / 2 + 5;

    // Calculate fill percentage
    const fillRatio = B > 0 ? Math.min(Pf / B, 1) : 0;
    const fillHeight = fillRatio * rectHeight;

    // Draw liquid fill
    if (fillRatio > 0) {
        ctx.fillStyle = 'rgba(59, 130, 246, 0.45)';
        ctx.fillRect(rx, ry + rectHeight - fillHeight, rectWidth, fillHeight);
    }

    // Draw shell outline
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx, ry, rectWidth, rectHeight);

    // Draw jacket (dashed outline)
    const jacketGap = 4;
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 3]);
    ctx.strokeRect(rx - jacketGap, ry - jacketGap, rectWidth + jacketGap * 2, rectHeight + jacketGap * 2);
    ctx.setLineDash([]);

    // Dimension labels
    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px Inter';
    ctx.textAlign = 'center';

    // L label (horizontal) - above rectangle
    ctx.fillText(`L: ${L} mm`, rx + rectWidth / 2, ry - jacketGap - 8);

    // B label (vertical) - right side
    ctx.save();
    ctx.translate(rx + rectWidth + jacketGap + 10, ry + rectHeight / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(`B: ${B} mm`, 0, 0);
    ctx.restore();
}

/**
 * Draw Cylindrical Tank Front View - Circle cross-section
 * Only fill level changes based on Pf/D ratio
 */
function drawCylindricalTankCanvas(D, Pf, ts, tj) {
    const canvas = document.getElementById('tankCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const parent = canvas.parentElement;

    // Set canvas size to fill parent
    canvas.width = parent.clientWidth;
    canvas.height = parent.clientHeight - 20;

    const cw = canvas.width;
    const ch = canvas.height;
    ctx.clearRect(0, 0, cw, ch);

    // Calculate optimal size
    const padding = 30;
    const availableWidth = cw - padding * 2;
    const availableHeight = ch - padding * 2;

    const cx = cw / 2;
    const cy = ch / 2 + 5;
    // Use same radius in both directions for CIRCLE
    const r = Math.min(availableWidth * 0.4, availableHeight * 0.4);

    // Calculate fill percentage (only this is dynamic)
    const fillRatio = D > 0 ? Math.min(Pf / D, 1) : 0;
    const fillHeight = fillRatio * (r * 2);
    const liquidTop = (cy + r) - fillHeight;

    // Draw liquid fill (clipped to circle)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.clip();

    if (fillRatio > 0) {
        ctx.fillStyle = 'rgba(59, 130, 246, 0.45)';
        ctx.fillRect(cx - r, liquidTop, r * 2, fillHeight);
    }
    ctx.restore();

    // Draw shell outline (CIRCLE)
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw jacket outline (dashed)
    const jacketGap = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, r + jacketGap, 0, 2 * Math.PI);
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Dimension labels (text only - annotations)
    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px Inter';
    ctx.textAlign = 'center';

    // D label (diameter) - above circle
    ctx.fillText(`D: ${D} mm`, cx, cy - r - jacketGap - 8);

    // Fill level indicator
    if (fillRatio > 0) {
        ctx.fillStyle = '#60a5fa';
        ctx.font = '9px JetBrains Mono';
        ctx.fillText(`Pf: ${Pf} mm (${(fillRatio * 100).toFixed(0)}%)`, cx, cy + r + jacketGap + 14);
    }

    // Draw side view for cylindrical tank
    drawCylindricalSideCanvas(D, Pf, ts, tj);
}

/**
 * Draw Cylindrical Side View - Rectangle showing Length L
 */
function drawCylindricalSideCanvas(D, Pf, ts, tj) {
    const canvas = document.getElementById('sideCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const parent = canvas.parentElement;

    canvas.width = parent.clientWidth;
    canvas.height = parent.clientHeight - 20;

    const cw = canvas.width;
    const ch = canvas.height;
    ctx.clearRect(0, 0, cw, ch);

    // Get L value
    const L = parseFloat(document.getElementById('calc-L').value) || 0;

    // Calculate optimal size - match front view height (circle diameter)
    const padding = 30;
    const availableWidth = cw - padding * 2;
    const availableHeight = ch - padding * 2;

    // Match front view circle radius
    const frontR = Math.min(availableWidth * 0.4, availableHeight * 0.4);

    // Side view height = circle diameter
    const rectHeight = frontR * 2;
    const rectWidth = Math.min(availableWidth * 0.80, rectHeight * 2.2);
    const rx = (cw - rectWidth) / 2;
    const ry = (ch - rectHeight) / 2 + 5;

    // Calculate fill percentage
    const fillRatio = D > 0 ? Math.min(Pf / D, 1) : 0;
    const fillHeight = fillRatio * rectHeight;

    // Draw liquid fill
    if (fillRatio > 0) {
        ctx.fillStyle = 'rgba(59, 130, 246, 0.45)';
        ctx.fillRect(rx, ry + rectHeight - fillHeight, rectWidth, fillHeight);
    }

    // Draw shell outline
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx, ry, rectWidth, rectHeight);

    // Draw jacket (dashed outline)
    const jacketGap = 4;
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 3]);
    ctx.strokeRect(rx - jacketGap, ry - jacketGap, rectWidth + jacketGap * 2, rectHeight + jacketGap * 2);
    ctx.setLineDash([]);

    // Dimension labels
    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px Inter';
    ctx.textAlign = 'center';

    // L label (horizontal) - above rectangle
    ctx.fillText(`L: ${L} mm`, rx + rectWidth / 2, ry - jacketGap - 8);

    // D label (vertical) - right side
    ctx.save();
    ctx.translate(rx + rectWidth + jacketGap + 10, ry + rectHeight / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(`D: ${D} mm`, 0, 0);
    ctx.restore();
}

// --- Features: Reporting & Range ---

function setupReportListeners() {
    document.getElementById('btn-add-report').addEventListener('click', () => {
        const data = getCase1Inputs();
        if (document.getElementById('calc-range-mode').checked) {
            alert("Please use 'Run Range Analysis' to add range data.");
            return;
        }
        if (data) {
            const res = currentTankType === 'cylindrical'
                ? computeCylindricalTankMetrics(data)
                : computeTankMetrics(data);
            addToReport([res]);
        }
    });

    document.getElementById('btn-export-csv').addEventListener('click', exportReportCSV);

    document.getElementById('btn-clear-report').addEventListener('click', () => {
        reportQueue = [];
        renderReportTable();
    });
}

function runRangeAnalysis() {
    const Pf = parseFloat(document.getElementById('calc-Pf').value) || 0;
    const Pj = parseFloat(document.getElementById('calc-Pj').value) || 0;
    const ts = parseFloat(document.getElementById('calc-ts').value) || 0;
    const tj = parseFloat(document.getElementById('calc-tj').value) || 0;

    const minL = parseFloat(document.getElementById('calc-L-min').value);
    const maxL = parseFloat(document.getElementById('calc-L-max').value);
    const stepL = parseFloat(document.getElementById('calc-L-step').value);

    if (minL <= 0 || maxL < minL || stepL <= 0) {
        alert("Invalid Range parameters");
        return;
    }

    const batchResults = [];

    if (currentTankType === 'cylindrical') {
        const D = parseFloat(document.getElementById('calc-D').value) || 0;
        for (let currentL = minL; currentL <= maxL; currentL += stepL) {
            const data = { D, L: currentL, Pf, Pj, ts, tj, tankType: 'cylindrical' };
            batchResults.push(computeCylindricalTankMetrics(data));
        }
    } else {
        const A = parseFloat(document.getElementById('calc-A').value) || 0;
        const B = parseFloat(document.getElementById('calc-B').value) || 0;
        for (let currentL = minL; currentL <= maxL; currentL += stepL) {
            const data = { A, B, L: currentL, Pf, Pj, ts, tj, tankType: 'elliptical' };
            batchResults.push(computeTankMetrics(data));
        }
    }

    addToReport(batchResults);
}

function addToReport(resultsArray) {
    reportQueue = [...reportQueue, ...resultsArray];
    renderReportTable();
}

function renderReportTable() {
    const tbody = document.getElementById('report-body');
    tbody.innerHTML = '';

    reportQueue.forEach((res, i) => {
        const row = document.createElement('tr');
        // Determine dimension string based on tank type
        const dimStr = (res.tankType === 'cylindrical' || res.D !== undefined)
            ? `${res.D} x ${res.L}`
            : `${res.A} x ${res.B} x ${res.L}`;
        const totalW = res.weightTotal;

        row.innerHTML = `
            <td>${i + 1}</td>
            <td>${dimStr}</td>
            <td>${res.volGross.toFixed(0)}</td>
            <td>${res.pctFilled.toFixed(1)}%</td>
            <td>${res.pctWetShellOfPJ.toFixed(1)}%</td>
            <td>${totalW.toFixed(0)}</td>
        `;
        tbody.appendChild(row);
    });
}

function exportReportCSV() {
    if (reportQueue.length === 0) return;

    // Detect tank type from first entry
    const isCylindrical = reportQueue[0].tankType === 'cylindrical' || reportQueue[0].D !== undefined;

    const headers = isCylindrical ? [
        "Case ID", "D (mm)", "L (mm)", "Pf (mm)",
        "Total Vol (L)", "Filled Vol (L)", "% Filled",
        "Total Shell Perim (mm)", "PJ Perim (mm)", "Wetted Perim (mm)",
        "Total Shell Area (m2)", "Total PJ Area (m2)", "Wetted Shell Area (m2)", "% Wetted / PJ",
        "Shell Wt (kg)", "Jacket Wt (kg)", "Total Wt (kg)"
    ] : [
        "Case ID", "A (mm)", "B (mm)", "L (mm)", "Pf (mm)",
        "Total Vol (L)", "Filled Vol (L)", "% Filled",
        "Total Shell Perim (mm)", "PJ Perim (mm)", "Wetted Perim (mm)",
        "Total Shell Area (m2)", "Total PJ Area (m2)", "Wetted Shell Area (m2)", "% Wetted / PJ",
        "Shell Wt (kg)", "Jacket Wt (kg)", "Total Wt (kg)"
    ];

    const rows = reportQueue.map((res, i) => isCylindrical ? [
        i + 1, res.D, res.L, res.Pf,
        res.volGross.toFixed(2), res.volFilled.toFixed(2), res.pctFilled.toFixed(2),
        (res.periTotal * 1000).toFixed(1), (res.periPJ * 1000).toFixed(1), (res.periWetted * 1000).toFixed(1),
        res.shellAreaTotal.toFixed(3), res.pjAreaTotal.toFixed(3), res.shellAreaWetted.toFixed(3), res.pctWetShellOfPJ.toFixed(2),
        res.weightShell.toFixed(2), res.weightJacket.toFixed(2), res.weightTotal.toFixed(2)
    ] : [
        i + 1, res.A, res.B, res.L, res.Pf,
        res.volGross.toFixed(2), res.volFilled.toFixed(2), res.pctFilled.toFixed(2),
        (res.periTotal * 1000).toFixed(1), (res.periPJ * 1000).toFixed(1), (res.periWetted * 1000).toFixed(1),
        res.shellAreaTotal.toFixed(3), res.pjAreaTotal.toFixed(3), res.shellAreaWetted.toFixed(3), res.pctWetShellOfPJ.toFixed(2),
        res.weightShell.toFixed(2), res.weightJacket.toFixed(2), res.weightTotal.toFixed(2)
    ]);

    downloadCSV("tank_report.csv", headers, rows);
}

function generateLevelChart() {
    const data = getCase1Inputs();
    const step = parseFloat(document.getElementById('level-step').value) || 50;

    const rows = [];
    const headers = [
        "Height (mm)", "Filled Vol (L)", "% Filled",
        "Wetted Perim (mm)", "Wetted Area (m2)", "% Wetted / PJ"
    ];

    const isCylindrical = currentTankType === 'cylindrical';
    const maxHeight = isCylindrical ? data.D : data.B;
    const computeFunc = isCylindrical ? computeCylindricalTankMetrics : computeTankMetrics;

    for (let h = 0; h <= maxHeight; h += step) {
        const temp = { ...data, Pf: h };
        const res = computeFunc(temp);
        rows.push([
            h,
            res.volFilled.toFixed(2),
            res.pctFilled.toFixed(2),
            (res.periWetted * 1000).toFixed(1),
            res.shellAreaWetted.toFixed(3),
            res.pctWetShellOfPJ.toFixed(2)
        ]);
    }

    const initialRes = computeFunc(data);
    const projectType = isCylindrical ? "Cylindrical Tank Level Chart" : "Elliptical Tank Level Chart";
    const dimStr = isCylindrical
        ? `${data.D} x ${data.L} mm (D x L)`
        : `${data.A} x ${data.B} x ${data.L} mm (A x B x L)`;

    const summary = [
        ["Project", projectType],
        ["Dimensions", dimStr],
        ["Thickness", `Shell: ${data.ts}mm, Jacket: ${data.tj}mm`],
        ["Total Volume", `${initialRes.volGross.toFixed(2)} L`],
        ["Shell Weight", `${initialRes.weightShell.toFixed(2)} kg`],
        ["PJ Weight", `${initialRes.weightJacket.toFixed(2)} kg`],
        [],
        headers
    ];

    const finalContent = [
        ...summary,
        ...rows
    ];

    const csvContent = finalContent.map(r => r.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    const filename = isCylindrical
        ? `level_report_${data.D}x${data.L}.csv`
        : `level_report_${data.A}x${data.B}.csv`;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function downloadCSV(filename, headers, rows) {
    const csvContent = [
        headers.join(","),
        ...rows.map(r => r.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}

// --- Case 2: Optimizer Logic ---
function setupOptimizerListeners() {
    document.getElementById('btn-optimize').addEventListener('click', runOptimization);
    document.getElementById('btn-export-opt').addEventListener('click', exportOptimizerCSV);
    setupTableSorting();
}

function setupTableSorting() {
    const table = document.getElementById('opt-results-table');
    if (!table) return;

    const headers = table.querySelectorAll('th[data-sort]');
    headers.forEach(header => {
        header.style.cursor = 'pointer';
        header.addEventListener('click', () => {
            const sortKey = header.dataset.sort;
            sortOptimizerResults(sortKey);
        });
    });
}

let currentSortKey = 'rank';
let sortAscending = true;

function sortOptimizerResults(key) {
    if (currentSortKey === key) {
        sortAscending = !sortAscending;
    } else {
        currentSortKey = key;
        sortAscending = true;
    }

    const keyMap = {
        'rank': 'percentileRank',
        'B': 'B',
        'L': 'L',
        'Pj': 'Pj',
        'vol': 'volGross',
        'pjArea': 'pjAreaTotal',
        'wettedArea': 'shellAreaWetted',
        'weight': 'weightTotal',
        'cost': 'totalCost'
    };

    const prop = keyMap[key] || 'percentileRank';

    optimizerResults.sort((a, b) => {
        const valA = a[prop] || 0;
        const valB = b[prop] || 0;
        return sortAscending ? valA - valB : valB - valA;
    });

    renderOptimizationResults(optimizerResults);
}

function runOptimization() {
    const status = document.getElementById('opt-status');
    status.textContent = 'Running Grid Search...';

    setTimeout(() => {
        executeOptimization();
        status.textContent = `Complete: ${optimizerResults.length} designs found`;
    }, 50);
}

function executeOptimization() {
    const ts_mm = parseFloat(document.getElementById('opt-ts').value) || 2;
    const tj_mm = parseFloat(document.getElementById('opt-tj').value) || 0.8;

    // Volume Filter
    const Vmin = parseFloat(document.getElementById('opt-Vmin').value) || 0;
    const Vmax = parseFloat(document.getElementById('opt-Vmax').value) || Infinity;

    // Cost Rates
    const matRate = parseFloat(document.getElementById('opt-mat-rate').value) || 0;
    const procRate = parseFloat(document.getElementById('opt-proc-rate').value) || 0;

    // Range inputs (B for elliptical, not used for cylindrical single-D mode)
    const minB = parseFloat(document.getElementById('opt-min-B').value);
    const maxB = parseFloat(document.getElementById('opt-max-B').value);
    const stepB = parseFloat(document.getElementById('opt-step-B').value);

    // Length Range
    const minL = parseFloat(document.getElementById('opt-min-L').value);
    const maxL = parseFloat(document.getElementById('opt-max-L').value);
    const stepL = parseFloat(document.getElementById('opt-step-L').value);

    // Pillow Jacket Width Range (NEW)
    const minPj = parseFloat(document.getElementById('opt-min-Pj').value);
    const maxPj = parseFloat(document.getElementById('opt-max-Pj').value);
    const stepPj = parseFloat(document.getElementById('opt-step-Pj').value);

    optimizerResults = [];

    if (currentTankType === 'cylindrical') {
        // Cylindrical Tank: Fixed D, vary L and Pj
        const D_mm = parseFloat(document.getElementById('opt-D').value);
        const r_m = (D_mm / 1000) / 2;
        const maxVolumePerMeter = Math.PI * r_m * r_m * 1000; // Max volume per meter of length (in liters)

        for (let L_mm = minL; L_mm <= maxL; L_mm += stepL) {
            // EARLY REJECTION: Skip if this L cannot possibly meet volume requirements
            const L_m = L_mm / 1000;
            const estimatedVolume = maxVolumePerMeter * L_m;
            if (estimatedVolume < Vmin || estimatedVolume > Vmax) {
                continue; // Skip this L entirely
            }

            for (let Pj_mm = minPj; Pj_mm <= maxPj; Pj_mm += stepPj) {
                const candidate = processCylindricalOptCandidate(D_mm, L_mm, ts_mm, tj_mm, Pj_mm, matRate, procRate);

                // Apply volume filter
                if (candidate.volGross >= Vmin && candidate.volGross <= Vmax) {
                    optimizerResults.push(candidate);
                }
            }
        }
    } else {
        // Elliptical Tank: Fixed A, vary B, L, and Pj
        const A_mm = parseFloat(document.getElementById('opt-A').value);
        const a_m = (A_mm / 1000) / 2;

        for (let B_mm = minB; B_mm <= maxB; B_mm += stepB) {
            const b_m = (B_mm / 1000) / 2;
            const maxVolumePerMeter = Math.PI * a_m * b_m * 1000; // Max volume per meter (liters)

            for (let L_mm = minL; L_mm <= maxL; L_mm += stepL) {
                // EARLY REJECTION: Skip if this B×L cannot possibly meet volume requirements
                const L_m = L_mm / 1000;
                const estimatedVolume = maxVolumePerMeter * L_m;
                if (estimatedVolume < Vmin || estimatedVolume > Vmax) {
                    continue; // Skip this L entirely
                }

                for (let Pj_mm = minPj; Pj_mm <= maxPj; Pj_mm += stepPj) {
                    const candidate = processOptCandidate(A_mm, B_mm, L_mm, ts_mm, tj_mm, Pj_mm, matRate, procRate);

                    // Apply volume filter (redundant but ensures correctness)
                    if (candidate.volGross >= Vmin && candidate.volGross <= Vmax) {
                        optimizerResults.push(candidate);
                    }
                }
            }
        }
    }

    // Apply Percentile Ranking
    applyPercentileRanking(optimizerResults);

    // Sort by percentile (highest first)
    optimizerResults.sort((a, b) => b.percentileRank - a.percentileRank);

    renderOptimizationResults(optimizerResults);
}

function processOptCandidate(A, B, L, ts, tj, Pj, matRate, procRate) {
    // Calculate at 100% fill for total volume
    const dataFull = { A, B, L, Pf: B, Pj, ts, tj };
    const resFull = computeTankMetrics(dataFull);

    // --- Condition A: At 50% of Total Volume ---
    // Find Pf that gives 50% volume using binary search
    const targetVol50 = resFull.volGross * 0.5;
    const pf50 = findFillHeightForVolume(A, B, L, targetVol50);
    const data50 = { A, B, L, Pf: pf50, Pj, ts, tj };
    const res50 = computeTankMetrics(data50);

    // --- Condition B: At 100% Pillow Jacket Coverage ---
    // Find Pf where wetted perimeter = Pj (full jacket coverage)
    const pf100PJ = findFillHeightForWettedPerim(A, B, Pj);
    const data100PJ = { A, B, L, Pf: pf100PJ, Pj, ts, tj };
    const res100PJ = computeTankMetrics(data100PJ);
    const vol100PJ = res100PJ.volFilled;
    const pctVol100PJ = (resFull.volGross > 0) ? (vol100PJ / resFull.volGross) * 100 : 0;

    // --- CRITICAL: Cap wetted area to never exceed PJ area ---
    const shellAreaWetted = Math.min(res50.shellAreaWetted, resFull.pjAreaTotal);
    const pctWetOfPJ_50 = Math.min(res50.pctWetShellOfPJ, 100);

    // --- Minimum volume for 100% PJ coverage (same as vol100PJ) ---
    const minVol100PJ = vol100PJ;

    // --- Cost Calculation ---
    const materialCost = resFull.weightTotal * matRate;
    const processCost = resFull.pjAreaTotal * procRate;
    const totalCost = materialCost + processCost;

    return {
        A, B, L, ts, tj, Pj,
        volGross: resFull.volGross,
        shellAreaTotal: resFull.shellAreaTotal,
        shellAreaWetted: shellAreaWetted,           // CAPPED: wetted area at 50% volume
        pctWetOfPJ_50: pctWetOfPJ_50,               // CAPPED: % of PJ wetted at 50%
        periWetted50: res50.periWetted * 1000,
        vol100PJ: vol100PJ,                         // Volume at 100% PJ coverage
        minVol100PJ: minVol100PJ,                   // NEW: Min volume for 100% PJ
        pctVol100PJ: pctVol100PJ,
        periTotal: resFull.periTotal * 1000,
        weightShell: resFull.weightShell,
        weightJacket: resFull.weightJacket,
        weightTotal: resFull.weightTotal,
        matRate,
        procRate,
        materialCost,
        processCost,
        totalCost,
        pjAreaTotal: resFull.pjAreaTotal
    };
}

function findFillHeightForVolume(A, B, L, targetVol) {
    // Binary search for Pf that gives target volume
    let low = 0, high = B, mid;
    for (let i = 0; i < 20; i++) {  // 20 iterations for precision
        mid = (low + high) / 2;
        const data = { A, B, L, Pf: mid, Pj: 0, ts: 0, tj: 0 };
        const res = computeTankMetrics(data);
        if (res.volFilled < targetVol) {
            low = mid;
        } else {
            high = mid;
        }
    }
    return mid;
}

function findFillHeightForWettedPerim(A, B, Pj) {
    // Binary search for Pf where wetted perimeter = Pj
    const Am = A / 1000;
    const Bm = B / 1000;
    const Pjm = Pj / 1000;
    const a = Am / 2;
    const b = Bm / 2;

    let low = 0, high = B, mid;
    for (let i = 0; i < 20; i++) {
        mid = (low + high) / 2;
        const midM = mid / 1000;
        const wettedPerim = MathUtils.calculateWettedPerimeter(a, b, midM);
        if (wettedPerim < Pjm) {
            low = mid;
        } else {
            high = mid;
        }
    }
    return mid;
}

/**
 * Process cylindrical tank optimizer candidate
 * Uses D (diameter) instead of A and B
 */
function processCylindricalOptCandidate(D, L, ts, tj, Pj, matRate, procRate) {
    // Calculate at 100% fill for total volume
    const dataFull = { D, L, Pf: D, Pj, ts, tj };
    const resFull = computeCylindricalTankMetrics(dataFull);

    // --- Condition A: At 50% of Total Volume ---
    // Find Pf that gives 50% volume using binary search
    const targetVol50 = resFull.volGross * 0.5;
    const pf50 = findCylindricalFillHeightForVolume(D, L, targetVol50);
    const data50 = { D, L, Pf: pf50, Pj, ts, tj };
    const res50 = computeCylindricalTankMetrics(data50);

    // --- Condition B: At 100% Pillow Jacket Coverage ---
    // Find Pf where wetted perimeter = Pj (full jacket coverage)
    const pf100PJ = findCylindricalFillHeightForWettedPerim(D, Pj);
    const data100PJ = { D, L, Pf: pf100PJ, Pj, ts, tj };
    const res100PJ = computeCylindricalTankMetrics(data100PJ);
    const vol100PJ = res100PJ.volFilled;
    const pctVol100PJ = (resFull.volGross > 0) ? (vol100PJ / resFull.volGross) * 100 : 0;

    // --- CRITICAL: Cap wetted area to never exceed PJ area ---
    const shellAreaWetted = Math.min(res50.shellAreaWetted, resFull.pjAreaTotal);
    const pctWetOfPJ_50 = Math.min(res50.pctWetShellOfPJ, 100);

    // --- Minimum volume for 100% PJ coverage (same as vol100PJ) ---
    const minVol100PJ = vol100PJ;

    // --- Cost Calculation ---
    const materialCost = resFull.weightTotal * matRate;
    const processCost = resFull.pjAreaTotal * procRate;
    const totalCost = materialCost + processCost;

    return {
        // Map D to both A and B for table compatibility
        A: D, B: D, D, L, ts, tj, Pj,
        volGross: resFull.volGross,
        shellAreaTotal: resFull.shellAreaTotal,
        shellAreaWetted: shellAreaWetted,           // CAPPED: wetted area at 50% volume
        pctWetOfPJ_50: pctWetOfPJ_50,               // CAPPED: % of PJ wetted at 50%
        periWetted50: res50.periWetted * 1000,
        vol100PJ: vol100PJ,                         // Volume at 100% PJ coverage
        minVol100PJ: minVol100PJ,                   // NEW: Min volume for 100% PJ
        pctVol100PJ: pctVol100PJ,
        periTotal: resFull.periTotal * 1000,
        weightShell: resFull.weightShell,
        weightJacket: resFull.weightJacket,
        weightTotal: resFull.weightTotal,
        matRate,
        procRate,
        materialCost,
        processCost,
        totalCost,
        pjAreaTotal: resFull.pjAreaTotal
    };
}

function findCylindricalFillHeightForVolume(D, L, targetVol) {
    // Binary search for Pf that gives target volume
    let low = 0, high = D, mid;
    for (let i = 0; i < 20; i++) {
        mid = (low + high) / 2;
        const data = { D, L, Pf: mid, Pj: 0, ts: 0, tj: 0 };
        const res = computeCylindricalTankMetrics(data);
        if (res.volFilled < targetVol) {
            low = mid;
        } else {
            high = mid;
        }
    }
    return mid;
}

function findCylindricalFillHeightForWettedPerim(D, Pj) {
    // Binary search for Pf where wetted perimeter = Pj
    const Dm = D / 1000;
    const Pjm = Pj / 1000;
    const r = Dm / 2;

    let low = 0, high = D, mid;
    for (let i = 0; i < 20; i++) {
        mid = (low + high) / 2;
        const midM = mid / 1000;
        const wettedPerim = CylindricalMathUtils.calculateWettedPerimeter(r, midM);
        if (wettedPerim < Pjm) {
            low = mid;
        } else {
            high = mid;
        }
    }
    return mid;
}

function applyPercentileRanking(candidates) {
    if (candidates.length === 0) return;

    const n = candidates.length;

    // NEW RANKING LOGIC:
    // Priority 1: Total Pillow Jacket Area (highest = rank 1)
    const byPjArea = [...candidates].sort((a, b) => b.pjAreaTotal - a.pjAreaTotal);
    byPjArea.forEach((c, i) => c.rankPjArea = i + 1);

    // Priority 2: Wetted Area at Minimum Operating Volume (highest = rank 1)
    // Note: shellAreaWetted is calculated at 50% volume in processOptCandidate
    // For min volume ranking, we use the wetted area from the results
    const byWettedArea = [...candidates].sort((a, b) => b.shellAreaWetted - a.shellAreaWetted);
    byWettedArea.forEach((c, i) => c.rankWettedArea = i + 1);

    // Priority 3: Total Cost (lowest = rank 1) - tie-breaker
    const byCost = [...candidates].sort((a, b) => a.totalCost - b.totalCost);
    byCost.forEach((c, i) => c.rankCost = i + 1);

    // Combined rank (sum of ranks - lower is better)
    // Weights: PJ Area (most important), Wetted Area (second), Cost (tie-breaker)
    candidates.forEach(c => {
        c.combinedRank = c.rankPjArea + c.rankWettedArea + c.rankCost;
    });

    // Calculate percentile (lower combined rank = better = higher percentile)
    const maxRank = Math.max(...candidates.map(c => c.combinedRank));
    const minRank = Math.min(...candidates.map(c => c.combinedRank));
    const range = maxRank - minRank || 1;

    candidates.forEach(c => {
        c.percentileRank = ((maxRank - c.combinedRank) / range) * 100;
    });
}

function renderOptimizationResults(candidates) {
    const tbody = document.getElementById('opt-results-body');
    tbody.innerHTML = '';

    // Show top 30
    candidates.slice(0, 30).forEach((c, index) => {
        const row = document.createElement('tr');
        // For cylindrical, B and D are the same (D); for elliptical, show B
        const geomValue = currentTankType === 'cylindrical' ? c.D : c.B;
        row.innerHTML = `
            <td><span class="rank-badge">${c.percentileRank.toFixed(0)}%</span></td>
            <td>${geomValue.toFixed(0)}</td>
            <td>${c.L.toFixed(0)}</td>
            <td>${c.Pj.toFixed(0)}</td>
            <td>${c.volGross.toFixed(0)}</td>
            <td>${c.pjAreaTotal.toFixed(2)}</td>
            <td>${c.shellAreaWetted.toFixed(2)}</td>
            <td>${c.weightTotal.toFixed(1)}</td>
            <td>${(c.totalCost / 1000).toFixed(1)}k</td>
        `;
        tbody.appendChild(row);
    });

    renderOptimizationChart(candidates);
}

function renderOptimizationChart(candidates) {
    const ctx = document.getElementById('optChart').getContext('2d');

    if (optimizerChart) optimizerChart.destroy();

    // Plot: Percentile vs Volume with color by cost
    const plotData = [...candidates].sort((a, b) => a.volGross - b.volGross);

    optimizerChart = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [
                {
                    label: 'Percentile Rank vs Volume',
                    data: plotData.map(c => ({ x: c.volGross, y: c.percentileRank })),
                    backgroundColor: plotData.map(c => {
                        const pct = c.percentileRank / 100;
                        return `rgba(${Math.round(255 * (1 - pct))}, ${Math.round(180 * pct)}, ${Math.round(100 + 100 * pct)}, 0.7)`;
                    }),
                    pointRadius: 4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { title: { display: true, text: 'Volume (L)' }, type: 'linear' },
                y: { title: { display: true, text: 'Percentile Rank (%)' }, min: 0, max: 100 }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function (ctx) {
                            const pt = plotData[ctx.dataIndex];
                            return `${pt.B}x${pt.L}mm | ${pt.percentileRank.toFixed(0)}% | ₹${(pt.totalCost / 1000).toFixed(1)}k`;
                        }
                    }
                }
            }
        }
    });
}

function exportOptimizerCSV() {
    if (optimizerResults.length === 0) {
        alert('No optimization results to export');
        return;
    }

    // Tank-type-aware headers - Elliptical uses A and B, Cylindrical uses D
    const geomHeaders = currentTankType === 'cylindrical'
        ? ["D Diameter (mm)"]
        : ["A Major Axis (mm)", "B Minor Axis (mm)"];

    const headers = [
        "Percentile Rank",
        ...geomHeaders,
        "L Length (mm)",
        "Shell Thickness (mm)",
        "Jacket Thickness (mm)",
        "Pillow Jacket Width (mm)",
        "Total Volume (L)",
        "Total Shell Area (m²)",
        "Total Shell Perimeter (mm)",
        "Wetted Area @ 50% Vol (m²)",
        "Wetted Perimeter @ 50% (mm)",
        "% Wetted/PJ @ 50% Vol",
        "Volume @ 100% PJ (L)",
        "% Volume @ 100% PJ",
        "Shell Weight (kg)",
        "Jacket Weight (kg)",
        "Total Weight (kg)",
        "Material Rate (₹/kg)",
        "Process Rate (₹/m²)",
        "Material Cost (₹)",
        "Process Cost (₹)",
        "Total Cost (₹)",
        // NEW COLUMNS APPENDED:
        "Total Pillow Jacket Area (m²)",
        "Min Volume for 100% PJ Coverage (L)"
    ];

    const rows = optimizerResults.map(res => {
        // Tank-type-aware geometry values
        const geomValues = currentTankType === 'cylindrical'
            ? [res.D.toFixed(0)]
            : [res.A.toFixed(0), res.B.toFixed(0)];

        return [
            res.percentileRank.toFixed(1),
            ...geomValues,
            res.L.toFixed(0),
            res.ts.toFixed(1),
            res.tj.toFixed(1),
            res.Pj.toFixed(0),
            res.volGross.toFixed(1),
            res.shellAreaTotal.toFixed(3),
            res.periTotal.toFixed(0),
            res.shellAreaWetted.toFixed(3),
            res.periWetted50.toFixed(0),
            res.pctWetOfPJ_50.toFixed(1),
            res.vol100PJ.toFixed(1),
            res.pctVol100PJ.toFixed(1),
            res.weightShell.toFixed(2),
            res.weightJacket.toFixed(2),
            res.weightTotal.toFixed(2),
            res.matRate.toFixed(0),
            res.procRate.toFixed(0),
            res.materialCost.toFixed(0),
            res.processCost.toFixed(0),
            res.totalCost.toFixed(0),
            // NEW COLUMNS APPENDED:
            res.pjAreaTotal.toFixed(3),
            res.minVol100PJ.toFixed(1)
        ];
    });

    const filename = currentTankType === 'cylindrical'
        ? "cylindrical_optimizer_results.csv"
        : "elliptical_optimizer_results.csv";

    downloadCSV(filename, headers, rows);
}
