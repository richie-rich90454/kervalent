# The moving archipelago

Kervalent is a discrete strategy model of settlements on moving islands. This monograph specifies the parts of the model that govern a decision. It separates statements proved for a restricted operator, empirical checks of a particular run and deliberate game abstractions. All quantities are fictional. One map unit has no prescribed length in meters. Cargo units, work units and monetary units are internally comparable within their categories. Calendar labels use 52 weeks per year.

## 1. State and order of operations

Let I be the set of islands, J the set of wards, K the sixteen commodities, S the twelve industries and H the ordered manifests. A ward belongs to exactly one island. The world contains a continuous part, integer cohorts, graph edges, policy weights, counters and a 32-bit random stream. The command log defines a sequence of interventions at integer weeks. With the generator state included, a weekly transition is deterministic in a given arithmetic environment.

$$
X_{n+1}=(\mathcal{O}\circ\mathcal{D}\circ\mathcal{B}\circ\mathcal{Y}\circ\mathcal{Q}
\circ\mathcal{G}\circ\mathcal{P}^{4}\circ\mathcal{C}) (U_n X_n).
$$

Read from right to left. Apply player commands in their recorded order, update climate, integrate four mechanical substeps, construct the network, serve and land existing consignments, produce and consume, book trade, update demographics and sample objectives. In the implementation the tick increments immediately before climate. The projection fallback can end a mechanical step early. A command rebuilds the graph immediately, before the next weekly update.

The attribute table in src/world.ts defines initial stores, prices, capacities and climate. Layouts use scenario coordinates with seeded perturbations or a jittered sandbox lattice. Wards start with roughly 88–122 people times the population factor, 21% children and 15% elders after flooring, and housing near 111% of initial population. Initial capital varies by region. The stochastic generator supplies the remaining variation.

The split model has real delays. Risk sees the previous network. A newly ordered cargo cannot become an input that same week. The observation of a later shortage is therefore consistent with a large inbound order. There is no error-order claim for the entire discontinuous transition.

## 2. Constrained island mechanics

The renderer embeds planar motion in three dimensions using the map plane x,z and the vertical axis y. Each pose consists of translation and a yaw. For a point in a local mesh the homogeneous transform is

$$
g_i=\begin{bmatrix}
\cos\theta_i&0&\sin\theta_i&x_i\\
0&1&0&0\\
-\sin\theta_i&0&\cos\theta_i&z_i\\
0&0&0&1
\end{bmatrix},\qquad
\mathsf{M}_i=\operatorname{diag}(m_i,m_i,J_i),\qquad
J_i=\tfrac12 m_i r_i^2.
$$

The mass is the square radius multiplied by one plus 0.06 times the zero-based region index. The generalized inertia tensor defines the quadratic kinetic energy. Linear momentum is mass times velocity and yaw momentum is inertia times angular speed. An anchored body is modeled by zero inverse mass with its velocities reset. This treats the anchor as an external constraint which can exchange momentum with the world.

In src/ocean.ts the drift routine uses the local current u, wind exposure w, player drift setting d and the following already time-scaled impulses. The angular forcing is a game torque. The two coefficients are damping factors per substep.

$$
\begin{aligned}
k_i&=0.58d(0.18+0.9w_i),\\
v_i^+&=0.853(v_i+k_i u_i/m_i),\\
\omega_i^+&=0.89\left(\omega_i+0.065k_i
 (u_{ix}\cos\theta_i+u_{iz}\sin\theta_i)/J_i\right),\\
p_i^+&=p_i+\tfrac14v_i^+,\qquad
\theta_i^+=\theta_i+\tfrac14\omega_i^+.
\end{aligned}
$$

Positions use updated velocities. This is a damped kick and drift scheme, with neither an energy-preservation claim nor unrestricted motion in six degrees of freedom. With bounded forcing and no user actions, unconstrained speed is bounded by a geometric series because each damping factor is strictly below one. Contact projection changes that calculation.

### Contact as a minimum-displacement correction

Let the gap be center distance minus both radii. It must exceed 0.14, and on a bound pair it must also stay at most 1.05. For a violated lower or upper limit let e be gap minus that limit, and let n point from i toward j. The linearized correction solves

$$
\min_{\delta_i,\delta_j}\frac{m_i}{2}\|\delta_i\|^2+
\frac{m_j}{2}\|\delta_j\|^2
\quad \text{subject to}\quad n^\top(\delta_j-\delta_i)=-e.
$$

Stationarity gives a pair of opposite mass-weighted displacements. With inverse masses a and b the first correction is ae n divided by a+b, and the second is minus be n divided by a+b. Substituting into the constraint proves the required normal change. If both ends are fixed there is no correction. A fixed axis is used to resolve a coincident pair.

If relative normal speed times e is positive, the violation is worsening. The pair impulse is 1.08 times relative normal speed divided by a+b. For two free bodies, multiplying the velocity corrections by their masses and adding gives zero. The normal relative velocity reverses with magnitude 0.08 of the preceding value. The world wall, drag and anchor are external interventions, so total system momentum need not be constant.

The solver visits pairs sequentially and clips positions to a square inset by the radius. It stops below a measured sweep error of 0.00004 or a sweep budget, normally 22, 50 on drag and 100 at initialization. Motion with residual above 0.0008 reverts translations and stops their velocity. An infeasible drag restores its preceding coordinates and velocities. Sweep error is an observed constraint diagnostic. It does not prove global convergence of nonconvex position projection. The pair loop is quadratic per sweep before the cost of testing bond membership.

## 3. Terrain and rendering coordinates

The implementation in src/terrain.ts samples a positive radial function, so the rings are star shaped around a common center. The island-specific phase is a reproducible draw.

$$
\rho(t)=.925+.063\sin(3t+\phi)+.044\cos(5t+3\phi)+.025\sin(9t+\phi)+.015\cos(17t).
$$

The triangle inequality gives a lower bound of 0.778. Ordered sampling at 36 or 72 azimuths and decreasing scales defines adjacent coast rings. Each pair of ring samples contributes two triangles. Peaks use separate folded rings. A river follows a sinusoidal path with ribbons for the bank and channel. Its discharge is visual. Rain and wetness couple to the farms independently. The physical exclusion radius approximates the shore, so the analytic radial bound alone does not certify clearance for every decorative rock or pier.

The coarse mesh is used in large panoramic views. Construction adds up to eight additional visible blocks per island using its ward and project counts. These are aggregate marks of development. The camera projects the plane orthographically and reconstructs the drag target by intersecting its viewing ray with the plane. Water highlights, foam and shaded shallows are optical effects. Weather advection is computed separately.

## 4. A conservative weather operator

A 14 by 14 periodic cell grid holds a scalar weather intensity between zero and one. Cell width and week are normalized in the stencil. Prescribed velocities in cells per week are sampled by row and column at seasonal phase t equal to week times pi divided by 26.

$$
u_x=.125\sin(.9y+.46t)+.033\cos t,\qquad
u_z=.124\cos(.9x-.53t).
$$

The x velocity is independent of x and the z velocity independent of z. The face field has zero discrete divergence on the torus. For each positive-direction face from i to j, src/ocean.ts computes an upwind advective flux and centered diffusive exchange with coefficient 0.075.

$$
F_{ij}=\max(u,0)h_i+\min(u,0)h_j+\nu(h_i-h_j),\qquad
h^*=h-BF.
$$

Here a column of the incidence operator B has positive sign at the source and negative sign at the destination. Each column sums to zero. Summing the update over cells therefore cancels all internal fluxes, including wraparound faces. This conservation argument applies before forcing and clipping.

For this velocity field the coefficient of the previous center cell is at least one minus 0.158 minus 0.124 minus four times 0.075, or 0.418. Neighbor coefficients are nonnegative and the row sums are one. Hence the transport step preserves constants, cannot create a new scalar extremum and is nonexpansive in the maximum norm for a fixed field. These conclusions rely on the stated stencil and time unit. With refined physical resolution the coefficients must be scaled again.

### Reversion and fronts

Let s be storm forcing, ξ a fresh uniform draw minus one half, and J the indicator of membership in a storm patch. Brackets denote clipping to the unit interval.

$$
h_{n+1}=\left[.905 h^*+.095(.77s+.1\cos(x+t))+.067\xi+.53J\right]_0^1.
$$

The front probability is 0.08 plus 0.12s. Its random center affects cells within one column and one row. Front support is clipped at the grid edge even though subsequent transport wraps. The forcing is a seasonal sine plus a base setting and, in Survival, 0.34 times the logarithm of one plus week divided by 36, clipped to the interval from zero to 1.55. This is a forced bounded lattice process. Shallow-water depth, pressure and momentum are absent. A full pressure projection or three-dimensional fluid solve would not inform the existing trading decisions at this scale.

### Manufactured diffusion solution

With velocity zero and a single sine mode along x, the centered discrete negative Laplacian eigenvalue is four times the squared sine of pi divided by 14. Hold this mesh fixed and integrate a diffusion interval 0.12 in m forward steps. The exact semidiscrete and computed amplitudes are

$$
A=e^{-.12\lambda},\qquad A_m=(1-.12\lambda/m)^m,\qquad
\log A_m=-.12\lambda-\frac{(.12\lambda)^2}{2m}+O(m^{-2}).
$$

The expansion predicts first-order temporal error for this smooth mode. The verification code compares the pointwise maximum error with the semidiscrete reference. It also checks total mass. This experiment does not estimate spatial convergence or validate a climate forecast.

| Substeps | Maximum absolute error |
| --- | --- |
| 1 | 0.0002731962 |
| 2 | 0.0001355137 |
| 4 | 0.0000674894 |
| 8 | 0.0000336783 |
| 16 | 0.0000168226 |
| 32 | 0.0000084072 |

## 5. Climate, ecology and cascades

Each island samples an Eulerian cell with nearest-cell lookup. Wind w equals clipped weather plus one half of current speed. Temperature T is in nominal degrees Celsius. Rain P, wetness M, vegetation V, smog S and damage are dimensionless. An indicator H marks highlands. The code uses new values in subsequent lines.

$$
\begin{aligned}
T'&=.77T+.23(21+6\sin t+.64z-5h-5H),\\
P'&=[.21+.78h+.15\cos(t+.28x)]_0^1,\\
M'&=[.83M+.23P'-.0026(T'-8)+.043V]_0^1,\\
V'&=[V+.099V(1-V)M'+.008M'-.023(1-M')V-.018S]_{.04}^1 .
\end{aligned}
$$

Vegetation has a logistic growth term with moisture-dependent gain. Forestry and remedy production reference canopy. Farming responds to thermal distance from 20 degrees, available moisture, weather, local advantages, capital, labor and usable tools. Iron, bricks and ore add smog. The smog recurrence runs once per ward in the current implementation, so multi-ward islands update faster. At an island crossing a cell boundary, intensity can jump.

Risk propagates over the preceding network. If a neighbor exceeds a threshold, a bridge transmits twice the excess pressure of a sea route. With utilization U, exposure R, anchoring indicator A, harbor infrastructure L, damage D and Survival logarithm b, the local equations are

$$
\begin{aligned}
C_i&=\sum_{j\sim i}(.12+.12\mathbf{1}_{ij\text{ bound}})\max(R_j-.41,0),\\
R_i'&=[.52R_i+.48((.68+.08b)w_i^2+.29U_i^2+.16S_i+C_i+.06-.15A_i)]_0^1,\\
D_i'&=[D_i+.32\max(R_i'-.54,0)-.032L_i]_0^{.86}.
\end{aligned}
$$

All neighbor risks are read from the previous snapshot. This prevents a high-index island from receiving an extra generation of contagion within the same week. With fixed environment and graph, the maximum row sum of the piecewise linear risk derivative is bounded by 0.52 plus 0.48 times the sum of neighbor couplings. A value below one suffices for contraction of that frozen risk map. It says nothing conclusive about the full coupled market.

## 6. Network geometry and spectra

Let d be center distance, g the gap, f the average of each local pier direction dotted with the corresponding outward route unit vector. A maritime edge exists at gaps up to 1.92 minus 0.56 times the sum of the two winds. A bond overrides the sea threshold. The port direction is the transformed local positive z axis. The service factor multiplies the smaller harbor capacity, remaining health at the weaker endpoint and 0.87 per anchored end.

$$
\begin{aligned}
B_{ij}&=\min(L_i,L_j)(1-\max(D_i,D_j))(.87)^{A_i+A_j},\\
K_{ij}&=B_{ij}
\begin{cases}21&\text{bridge},\\
8.2(1-.34(w_i+w_j))(1+.44 f)&\text{sea},
\end{cases}\\
c_{ij}&=\frac{(1+.4(U_i+U_j)+.18(W_i+W_j))}{.5+K_{ij}/12}
\begin{cases}.37&\text{bridge},\\1+.4g&\text{sea}.\end{cases}
\end{aligned}
$$

The queue measure W is a scaled backlog. All costs are positive. A deterministic array-based implementation of Dijkstra’s algorithm chooses one path per reachable ordered pair. All-source work is bounded by a constant times the number of islands squared times the sum of island and edge counts, plus copying paths. The simple scan suits at most 48 nodes. It should be revisited before increasing the world cap.

The structural graph, available routes, ordered booked cargo paths and cumulative realized origin–destination flow are distinct layers. A topological cut is tested by deleting one edge and recounting connected components. Weighted degree is the diagonal of the conductance Laplacian. For one arbitrarily oriented incidence column per route,

$$
L=B\operatorname{diag}(1/c_e)B^\top,\qquad
x^\top L x=\sum_{ij\in E}\frac{(x_i-x_j)^2}{c_{ij}}.
$$

Every term is nonnegative. Zero energy requires equal values across each edge and therefore one constant on each component. This proves positive semidefiniteness and the relation between zero multiplicity and component count. The second eigenvalue measures algebraic connectivity. A disconnected graph has zero algebraic connectivity up to rounding.

The Observatory diagonalizes L with cyclic plane rotations. A sweep stops when the largest visited off-diagonal magnitude is below 1e-10 or after 24 sweeps. Entries below 1e-11 are skipped. For eigenpairs with eigenvalues above 1e-9 the effective resistance of a connected pair is

$$
R_{ij}^{\mathrm{eff}}=(e_i-e_j)^\top L^\dagger(e_i-e_j)
=\sum_{\lambda_k>10^{-9}}\frac{(v_{ik}-v_{jk})^2}{\lambda_k}.
$$

Only existing edges are reported. The expression on a disconnected pair would require special handling. Dense sweeps cost cubic time and quadratic memory, so this diagnostic is computed on demand. For a path of three unit conductances the implementation recovers eigenvalues 0, 1, 3 and adjacent resistances one within 1e-8. The displayed reciprocal maximum degree is a sufficient nonnegative-step restriction for a hypothetical explicit graph diffusion. It is a diagnostic, not a second hidden economic integrator.

## 7. Bids, capacity and optimal transport

There is one candidate bid per seller, buyer and good with a positive margin above 0.035, a seller surplus above 0.28 and a buyer gap above 0.25. Sellers hold a reserve proportional to population and the resource’s base requirement. The buyer’s gap subtracts what it has already ordered. A ward rich in mining capital reserves extra grain. Each bid uses a fixed least-cost route. For bid b let k denote its good, s and t its wards, P its path and f the freight charge per unit.

$$
 f_b=.055\sum_{e\in P_b}c_e,\qquad
 d_b=\gamma_k(p_{tk}-p_{sk}-f_b),\qquad
 \gamma_k=\begin{cases}1.8&k\in\{\text{grain, fish, water}\},\\1&\text{otherwise}.\end{cases}
$$

The decision x is a vector of nonnegative fractional orders. Let S be exportable surplus, H the open demand gap and B the funds available before the auction. The path packing program is

$$
\begin{aligned}
\max_{x\ge0}\quad &d^\top x\\
\sum_{b:s_b=i,k_b=k}x_b&\le S_{ik},\qquad
\sum_{b:t_b=j,k_b=k}x_b\le H_{jk},\\
\sum_{b:e\in P_b}x_b&\le K_e,\qquad
\sum_{b:t_b=j}(p_{s_bk_b}+f_b)x_b\le B_j,\qquad x_b\le 3.5.
\end{aligned}
$$

A route has shared capacity across directions and commodities. All right-hand sides are nonnegative. The zero booking is feasible. In matrix form write the constraints as Ax at most b. Introducing a nonnegative shadow price for each row bounds every feasible objective from above.

$$
\min_{y\ge0}\ b^\top y\quad\text{subject to}\quad A^\top y\ge d,\qquad
d^\top x\le y^\top A x\le y^\top b.
$$

This inequality proves the certificate used in src/dispatch.ts. The solver starts from slack variables, selects entering columns in index order, breaks ratio ties by basis index and performs at most 256 pivots. It reads shadow prices from the slack columns of the final objective row. A proposed allocation is used only if the maximum primal or dual violation is below 1e-7 and the absolute objective gap below 1e-6. Rounding guards then clip each executed quantity to the residual constraints. Quantities below 1e-8 are omitted on the LP path.

For m constraints, n variables and p pivots the dense tableau takes order m times (m+n) memory and order p times m times (m+n) work. The game solves this program for up to 48 eligible bids. Beyond that boundary, or if the numerical certificate is inadequate, it uses descending weighted gain and allocates residual stock, need, funds and route capacity in order. The fallback skips loads below 0.18. It can recycle sales proceeds within the same week. This creates a real difference at the large-market boundary.

The certificate applies to a restricted fractional problem with preselected routes and fixed prices. It cannot establish global economic welfare, optimal rerouting, integer feasibility or intertemporal optimality. A small counterexample motivates the solver. Two lanes each hold one unit. A through order offers seven and consumes both. Independent orders offer five and four. Greedy revenue is seven. The tableau attains nine. Two shadow prices of five and four prove no feasible solution can do better. The suite also enumerates 120 two-variable integer-capacity examples whose constraint normals define integral vertices.

## 8. Manifests, queues and conservation

An accepted order immediately debits seller stock, transfers the commodity price to the seller and charges freight to the buyer. The buyer’s incoming count is a claim against that same manifest, not a second physical quantity. Loading is FIFO at each origin. Weekly work capacity is 6.8 times harbor infrastructure times remaining health times the number of local wards. An order larger than remaining service receives partial work and keeps its outstanding quantity. The cargo itself is stored once, in the manifest, until arrival.

A new booking starts at time zero. Completion of loading advances its travel clock. Its threshold is one plus the ceiling of the path cost capped at fifteen. Thus a same-island transfer can arrive on the following service pass. A route has reserved dispatch capacity at booking. Cargo already committed completes even after a cut. This is an aggregate contract model. It does not reserve every downstream berth in every future week. The queue index is the sum of delayed loads divided by seven. A shipment’s waiting counter records actual incomplete-service weeks.

Define ledger residual for each resource k, with initial inventory I, created material Y, consumed material C, current stores S and undelivered manifests H.

$$
\varepsilon_k=I_k+Y_k-C_k-\sum_{i\in J}S_{ik}
-\sum_{s\in H}\mathbf{1}_{k_s=k}q_s.
$$

At initialization it is zero. A sale removes q from stores and adds q to manifests. Delivery reverses that exchange. Loading work changes neither term. Production adds equally to creation and stock. Inputs, household use and construction reduce stock and increase consumption. Sandbox additions count as creation. Induction over these primitive updates proves zero residual in exact arithmetic. The verification suite measures the floating-point residual separately for each good and recomputes inbound claims independently.

The currency ledger is open. Freight and construction are sinks, wages contribute to newly issued working funds, and balances are bounded on the production pass. No monetary-conservation theorem is asserted.

## 9. Production, labor and scarcity

The vectors in src/economy.ts encode a sparse input–output matrix. Rows describe resources and columns describe industries. Fields supply grain and wool. Fisheries bring in fish and salt. Wells supply water. Forests supply timber. Quarries supply stone and clay, and mines supply ore and coal. Furnaces process ore and coal into iron. Smithies convert iron and timber into tools. Kilns use clay and coal for bricks. Weavers use wool for cloth. Mills consume grain to make flour. Apothecaries use water and salt for remedies.

Let A and B denote input and output coefficients, K productive capital, L allocated labor, y local yield, d damage and u the tool factor. For each sector the unconstrained activity and resource bounds are

$$
\begin{aligned}
r_s^0&=4L_s^{.68} K_s^{.32} y_s u(1-.65d)
(1-.53w^3\mathbf{1}_{s<2}),\\
r_s&=\min\left(r_s^0,\min_{k:A_{ks}>0}\frac{S_k}{A_{ks}},
\max_{k:B_{ks}>0}\frac{(3.5T_k-S_k)_+}{B_{ks}}\right),\\
\Delta Y_k&=\min(B_{ks}r_s,(3.5T_k-S_k)_+).
\end{aligned}
$$

The input bound enforces Leontief complementarity of required inputs in the practical sense that a missing essential input limits the rate. A sector with no inputs ignores the corresponding minimum. The maximum over coproduct space lets a farm with a full wool bin produce grain. Surplus potential output is left unproduced. Input costs correspond to the chosen activity. The sectors run in index order, so a downstream mill can use grain harvested in the same week.

Available work is the working cohort divided by 64. Sector weights combine a capital power of 0.62, a baseline, expected nonnegative margin and an additional policy preference for the first three essential sectors. Labor is proportional to weights and capped at 0.58 times capital. Unused work remains unassigned. The wage relaxes at 0.17 toward a clipped combination of employment and output value per person.

Households request 0.039 food and 0.024 water per person each week. They consume flour, grain and fish in that order. The lower of the food and water fulfillment fractions defines supply. Eight other goods, housing and supply enter amenities. The price of a good with reference price p0 relaxes toward a scarcity target at rate 0.26.

$$
p'=.74p+.26p_0\exp\left(1.24\left[\frac{T-S-.5Q}{T}\right]_{-1}^{1}\right).
$$

Here Q is inbound supply and T positive target inventory. The forcing term lies between p0 times exp(−1.24) and p0 times exp(1.24). Every convex update lies between the previous price and that interval. Induction gives a uniform bound including the initial price. The unmet-reserve display sums positive gaps after inbound promises. A nonzero gap can persist. This is a market pressure indicator and does not certify market clearing.

## 10. Adaptive planning

Every fifth week, staggered by ward index, the planner scores feasible uses of materials against no construction. The industry comparison extrapolates the current nonnegative margin over five weeks for an additional 0.21 units of capital, discounted by existing capacity. With a production weight a, it computes

$$
G_s=5(0.21)\frac{2a\max(0,\mathrm{margin}_s)}{1+K_s}-.4.
$$

The housing comparison depends on crowding above 82% occupancy and the household policy weight. The harbor comparison values lower delay, exposure and utilization per unit of existing capacity. If the largest benefit is positive and resources suffice, the project consumes five funds, 1.6 timber, 0.46 tools and 0.7 bricks. Housing adds nine places. A harbor adds 0.115 divided by its capacity to the power 1.5. This bounded utility comparison extrapolates margins. It does not solve a Bellman equation.

Production, household welfare and logistics strategies receive a three-component observed payoff. The first combines wage and output volume, the second combines supply and amenities, and the third combines utilization with low risk. Exponential weights with uniform exploration evolve on the probability simplex.

$$
p_i'=.009+.973\,\frac{p_i\exp(.085 u_i)}{\sum_jp_j\exp(.085u_j)}.
$$

Each weight is at least 0.009 and their sum is one because three times 0.009 plus 0.973 is one. This preserves exploration even when one strategy has performed poorly for a long time. The weights affect future labor and investment. The payoffs change with the other wards, so a stationary strategy or Nash equilibrium is not assumed.

## 11. Cohorts and migration

Ward state has three nonnegative integer counts for children, workers and elders. A weekly birth trial uses the working cohort, supply, amenities and vacant housing. Children can become workers and workers can become elders. Age-specific transitions move one count between cohorts. Mortality responds to elder count, deprivation and high exposure. The last two residents are protected by the model. Births are bounded by one per ward per week. This choice favors small populations and limits the interpretation of long-horizon growth.

Every third week eligible wards compare neighboring destinations with beds. Let F, w, E, a, H, N and R denote supply, wage, employment, amenities, housing, population and risk. A destination with space receives a discrete choice weight.

$$
U_i=.31F_i+.21w_i+.15E_i+.18a_i+.24\left[\frac{H_i}{N_i+1}\right]_0^1-.48R_i,\quad
z_{ij}=\exp(5(U_j-U_i)-.38c_{ij}),\quad
P_{ij}=\frac{z_{ij}}{4.2+\sum_k z_{ik}}.
$$

Staying has weight 4.2. A successful migration subtracts one worker at the source and adds one at the first ward of the destination. It is a census transfer at the model boundary, not a freight shipment. Decisions are sequential. Each individual transfer preserves total population. Births, deaths and explicitly recorded Sandbox entrants account for all net changes. The suite verifies the global identity using exact integer counts.

## 12. Paired forecasts and history

World randomness follows a 32-bit linear congruential recurrence. Each advance uses integer multiplication modulo two to the thirty-second power. Random numbers for rendering and sound have separate state. The Daily seed hashes the version and the UTC calendar date. A forward simulation uses no timer reads for its transition logic. Performance measurements use a separate wall clock.

For an intervention U, state statistic f and horizon twelve, the game runs seven pairs, one continuing the actual generator and six seeded from the current generator state and pair index. The intervention is applied to a clone before either trajectory takes a weekly step.

$$
D_j=f(\Phi_{12}(U X,\xi_j))-f(\Phi_{12}(X,\xi_j)),\qquad
\widehat{\Delta}=\frac17\sum_{j=1}^{7}D_j,\qquad
I=[\min_j D_j,\max_j D_j].
$$

For each pair the variance of a difference equals the sum of the two variances minus twice the covariance. Positive pairing covariance can reduce sampling noise. Endogenous decisions can consume different numbers of draws and erode the coupling. The sample span I is descriptive. It has no promised coverage probability. Population and delivered cargo use absolute differences. Risk and share fed use percentage points. The climate view also reports the eight-week exposure response to a 0.15 increase in forcing, clipped at the parameter ceiling.

The replay format stores the initial configuration and ordered commands instead of serializing private object graphs. Replaying regenerates the same transition sequence within the stated runtime, including arrival order, random draws and tie breaks. Seeking includes decisions at the selected week. Undo removes the last command and restores its time. The parent remains independently loadable after branching. The ancestry array records parent end weeks. It is not a globally unique identifier. No claim of bit-identical trigonometry between different JavaScript engines is made.

## 13. Reproduction, scope and rejected methods

Run the test command in the developer guide. It writes raw numerical evidence including all twelve action traces, diffusion errors, spectral references, ledger errors and timing samples. The deterministic corpus uses 1,000 sandbox seeds, regular legal and rejected moves, storm forcing from zero through 1.5, stock factors from zero through four and five 1,250-week runs. The stress workload uses 48 islands and 120 wards. It partitions pending manifests into equal waybills for a service test above 2,000 loads. This tests handling many live records without creating additional goods or pretending there were 2,000 independent market decisions.

To reproduce the convergence table, run the verification script and read the ordered array in the numerical results. The ordinate of a log-error figure is the base-two logarithm of maximum error and the abscissa the base-two logarithm of substeps. Consecutive error ratios approach two. The Observatory plots rolling trajectories in the browser. Data older than 156 observations can be reconstructed through a replay.

The mechanics use the planar subgroup because the islands never pitch or dive. A yaw matrix avoids the redundancy of a general quaternion. Eigenvectors and graph cuts expose two kinds of vulnerability without constructing a full persistence filtration. Upwind fluxes give a useful maximum principle on the small weather grid. A pressure solve, a population of individual optimizers or a phase-space treatment of an inviscid atmosphere would require state the player cannot currently influence. Browser demand is dominated by graphics on the reference software renderer. No WebGPU path, SIMD benchmark, WebAssembly kernel or formal approximation ratio for the fallback auction is claimed.

The game should be judged by the counterfactual questions its rules answer. Did a bridge keep an order moving, did a crowded quay delay new food, and did the resulting shortage change where people settled? The chain can be inspected and replayed. Those reproducible consequences are the intended scope of the mathematics.
