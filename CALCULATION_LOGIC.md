# Tank Geometry Calculator & Optimizer: Memory Layer

## Overview
This application is a web-based tool for calculating dimensions, volume, area, weight, and optimization logic for Elliptical and Cylindrical tanks. The application features two main tabs:
1. **Calculator**: For single-case and range analysis.
2. **Optimizer**: For grid search optimization to find the best tank geometry based on specific constraints and cost metrics.

## 1. User Interface (UI) & Application Structure

### 1.1 Tank Type Selector
Allows users to switch between **Elliptical Tank** and **Cylindrical Tank**. The UI dynamically updates input fields based on the selected type.

### 1.2 Input Parameters
#### Elliptical Tank Inputs
- **A (Major Axis Width)** [mm]
- **B (Minor Axis Height)** [mm]

#### Cylindrical Tank Inputs
- **D (Diameter)** [mm]

#### Common Inputs
- **L (Straight Length)** [mm]: Can be a single input or a range (L Min, L Max, Step).
- **Pf (Fill Height)** [mm]: Controlled by a number input or a percentage slider.
- **Pj (Jacket Perimeter)** [mm]: Total width of the pillow jacket.
- **ts (Shell Thickness)** [mm]
- **tj (Jacket Thickness)** [mm]

### 1.3 Outputs & Metrics
- **Volume (L)**: Total volume, Filled volume, Fill percentage.
- **Perimeter (mm)**: Total shell perimeter, Pillow jacket perimeter, Wetted perimeter.
- **Area (m²)**: Total shell area, Total PJ area, Wetted shell area, Percentage of PJ wetted.
- **Weight (kg)**: Shell weight, Jacket weight, Total weight.
- **Geometry Views**: Representational front and side canvas visualizations showing fill levels and jacket gaps.
- **Reporting**: Level Chart generation (CSV export), Report Queue table for logging multiple scenarios.

---

## 2. Calculation Logic (`math_utils.js`)

### 2.1 Pure Geometry Math

#### Elliptical Tanks
- **Total Area**: $Area = \pi \cdot a \cdot b$ (where $a=A/2$, $b=B/2$)
- **Total Perimeter**: Ramanujan's 1st approximation:
  $P \approx \pi [ 3(a+b) - \sqrt{(3a+b)(a+3b)} ]$
- **Partial Filled Area**: Area of ellipse segment filled to height $h$.
  $Area_{filled} = a \cdot b \cdot [\arccos(-y/b) - (-y/b)\sqrt{1 - (-y/b)^2}]$ where $y = h - b$.
- **Wetted Perimeter**: Numerical Integration (Simpson's Rule) for the arc length:
  Integral of $\sqrt{a^2 \cos^2 t + b^2 \sin^2 t} \ dt$ from $-\pi/2$ to $\theta_f$.

#### Cylindrical Tanks (Horizontal)
- **Total Area**: $Area = \pi \cdot r^2$ (where $r=D/2$)
- **Total Perimeter**: $P = 2 \cdot \pi \cdot r$
- **Partial Filled Area**: Circular segment area.
  $Area_{filled} = r^2 \cdot [\arccos((r-h)/r)] - (r-h)\sqrt{2rh - h^2}$
- **Wetted Perimeter**: Arc length for filled height $h$.
  $P_{wet} = 2 \cdot r \cdot \arccos((r-h)/r)$

### 2.2 Thermal/Jacket Logic & Physical Constraints
- **Wetted Area Capping**: Wetted area is strictly bounded by the total pillow jacket area.
  `Capped Wetted Area = min(rawWettedPerimeter * L, totalPJArea)`
- **PJ Coverage Percentage**: `(wettedArea / totalPJArea) * 100` (capped at 100%).
- **Inverse Solvers (100% PJ Coverage)**:
  - For elliptical tanks, a bisection method finds the exact liquid height (and volume) where the wetted perimeter equals the PJ perimeter.
  - For cylindrical tanks, an analytical solution calculates the liquid height: $h = r(1 - \cos(\theta))$ where $\theta = P_j / (2r)$.

---

## 3. Optimization Logic

The Optimizer tab runs a **Grid Search** across various dimensions and parameters to identify the most efficient tank design based on ranking logic.

### 3.1 Optimizer Parameters
- **Fixed Dimensions**: `A` (for elliptical) or `D` (for cylindrical).
- **Varying Dimensions**:
  - `B` Range (Min, Max, Step) [Elliptical only]
  - `L` Range (Min, Max, Step)
  - `Pj` (Pillow Jacket Width) Range (Min, Max, Step)
- **Constraints**:
  - Volume Filter (Minimum and Maximum Volume limit).
- **Cost Metrics**:
  - Material Cost [₹/kg]
  - Process Cost [₹/m²]

### 3.2 Evaluation Conditions
For every candidate combination of $B \times L \times P_j$ (or $L \times P_j$ for Cylindrical):
1. Calculates properties for a **100% Full Tank** to get the Total Volume.
2. If total volume falls within `[Vmin, Vmax]`, the candidate proceeds.
3. Evaluates properties at **50% Total Volume** (using binary search to find exact height).
4. Evaluates properties at **100% PJ Coverage** (finds min volume for full coverage).

### 3.3 Cost Calculation
- **Material Cost**: `Total Weight * Material Rate`
- **Process Cost**: `Total PJ Area * Process Rate`
- **Total Cost**: `Material Cost + Process Cost`

### 3.4 Percentile Ranking Logic
Candidates are ranked across three weighted priorities:
1. **Priority 1 (Total PJ Area)**: Highest area gets Rank 1.
2. **Priority 2 (Wetted Area @ 50% Vol)**: Highest area gets Rank 1.
3. **Priority 3 (Total Cost)**: Lowest cost gets Rank 1.

The individual ranks are summed to generate a `combinedRank`. A percentile rank is then derived:
`Percentile Rank = ((maxCombinedRank - candidateRank) / rankRange) * 100`.
Higher percentile indicates a better overall candidate.

### 3.5 Output & Visualization
- Renders the top 30 candidates in a sortable table.
- Plots results on a Scatter Chart: **Percentile Rank vs. Volume**, colored by total cost.
- Export to CSV includes all geometrical metrics, calculated weights, and detailed costs.