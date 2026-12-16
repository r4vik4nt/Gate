// Built-in reference sheet (read-only). Add your own entries in Formula Book → "Add entry".
export interface FormulaEntry { id: string; subjectId: string; category: string; title: string; body: string }

const F = (id: string, subjectId: string, category: string, title: string, body: string): FormulaEntry => ({ id, subjectId, category, title, body })

export const FORMULA_CATEGORIES = [
  'Mathematical formulas', 'Time and space complexities', 'Important algorithms', 'Computer architecture formulas',
  'Networking formulas', 'DBMS normalization rules', 'Operating system concepts', 'TOC and compiler facts', 'Exam shortcuts',
] as const

// One fact per line. "Label: value" lines render as a two-column row.
export const FORMULAS: FormulaEntry[] = [
  // Mathematics
  F('m1', 'em', 'Mathematical formulas', 'Eigenvalue facts', 'Sum of eigenvalues: trace(A)\nProduct of eigenvalues: det(A)\nAᵏ, A⁻¹, A + kI: λᵏ, 1/λ, λ + k\nTriangular matrix: eigenvalues are the diagonal entries\nReal symmetric matrix: all eigenvalues are real'),
  F('m2', 'em', 'Mathematical formulas', 'Rank and linear systems', 'Consistent (Ax = b): rank(A) = rank([A|b])\nUnique solution: rank = n (number of unknowns)\nInfinitely many: rank < n\nFree variables of Ax = 0: n − rank(A)'),
  F('m3', 'em', 'Mathematical formulas', 'Probability distributions', 'Binomial(n, p): mean np, variance np(1 − p)\nPoisson(λ): mean = variance = λ; P(k) = e^(−λ)·λᵏ/k!\nUniform(a, b): mean (a + b)/2, variance (b − a)²/12\nExponential(λ): mean 1/λ, variance 1/λ², memoryless\nNormal(μ, σ²): 68% within 1σ, 95% within 2σ, 99.7% within 3σ'),
  F('m4', 'em', 'Mathematical formulas', 'Bayes and expectation', 'Bayes: P(A|B) = P(B|A)·P(A) / P(B)\nTotal probability: P(B) = Σ P(B|Aᵢ)·P(Aᵢ)\nVariance: Var(X) = E[X²] − (E[X])²\nLinearity: E[aX + bY] = aE[X] + bE[Y]'),
  F('m5', 'em', 'Mathematical formulas', 'Calculus essentials', "Rolle: f(a) = f(b) ⇒ some c has f′(c) = 0\nMean value theorem: f′(c) = (f(b) − f(a)) / (b − a)\nLocal maximum: f′ = 0 and f″ < 0\nLocal minimum: f′ = 0 and f″ > 0\nL'Hôpital: use for 0/0 or ∞/∞ forms"),
  F('m6', 'dm', 'Mathematical formulas', 'Counting', 'Permutations: nPr = n! / (n − r)!\nCombinations: nCr = n! / (r!·(n − r)!)\nr items into n bins, repetition allowed: C(n + r − 1, r)\nDerangements Dₙ: 0, 1, 2, 9, 44 for n = 1…5\nCatalan Cₙ = C(2n, n)/(n + 1): 1, 1, 2, 5, 14, 42'),
  F('m7', 'dm', 'Mathematical formulas', 'Relations on a set of n elements', 'All relations: 2^(n²)\nReflexive: 2^(n² − n)\nSymmetric: 2^(n(n + 1)/2)\nAntisymmetric: 2ⁿ · 3^(n(n − 1)/2)\nReflexive and symmetric: 2^(n(n − 1)/2)\nFunctions A → B: |B|^|A|'),
  F('m8', 'dm', 'Mathematical formulas', 'Graph theory', 'Handshaking: Σ deg(v) = 2|E|\nEdges in Kₙ: n(n − 1)/2\nTree with n vertices: n − 1 edges\nEuler (connected planar): V − E + F = 2\nSimple planar, V ≥ 3: E ≤ 3V − 6\nBipartite graph with an edge: chromatic number 2\nEuler circuit: connected and every degree even'),
  // Complexities
  F('c1', 'algo', 'Time and space complexities', 'Sorting', 'Bubble / selection: O(n²)\nInsertion: O(n²) worst, O(n) best\nMerge sort: Θ(n log n), O(n) extra space, stable\nQuick sort: O(n log n) average, O(n²) worst\nHeap sort: O(n log n), in-place, not stable\nCounting / radix: O(n + k) / O(d(n + k))\nComparison sort lower bound: Ω(n log n)'),
  F('c2', 'algo', 'Time and space complexities', 'Graph algorithms', 'BFS / DFS (adjacency list): O(V + E)\nDijkstra (binary heap): O((V + E) log V)\nBellman–Ford: O(VE)\nFloyd–Warshall: O(V³)\nPrim (binary heap): O(E log V)\nKruskal: O(E log E)\nTopological sort: O(V + E)'),
  F('c3', 'algo', 'Time and space complexities', 'Master theorem', 'Form: T(n) = aT(n/b) + f(n); compare f(n) with n^(log_b a)\nCase 1, f smaller: Θ(n^(log_b a))\nCase 2, f = Θ(n^(log_b a)·logᵏn): Θ(n^(log_b a)·logᵏ⁺¹n)\nCase 3, f larger (+ regularity): Θ(f(n))'),
  F('c4', 'pds', 'Time and space complexities', 'Data structure operations', 'BST search / insert: O(h)\nAVL / red-black: O(log n)\nBinary heap insert, extract-min: O(log n)\nBuild-heap: O(n)\nHashing with chaining: expected O(1 + α), α = n/m\nAVL minimum nodes: N(h) = N(h − 1) + N(h − 2) + 1'),
  F('a1', 'algo', 'Important algorithms', 'Dynamic programming classics', 'LCS: O(mn)\nMatrix chain: O(n³)\n0/1 knapsack: O(nW), pseudo-polynomial\nAlso DP: Floyd–Warshall, Bellman–Ford\nUse DP when: optimal substructure + overlapping subproblems'),
  F('a2', 'algo', 'Important algorithms', 'Greedy classics', 'Activity selection: sort by finish time\nFractional knapsack: sort by value / weight\nHuffman: merge the two smallest; cost = sum of all merged weights\nAlso greedy: Prim, Kruskal, Dijkstra (non-negative weights)'),
  // COA
  F('h1', 'coa', 'Computer architecture formulas', 'Cache', 'Address split: Tag | Index | Offset\nOffset bits: log₂(block size)\nIndex bits: log₂(number of sets)\nSets (k-way): lines / k; fully associative has no index\nAMAT, hierarchical: Tc + m·Tm\nAMAT, simultaneous: h·Tc + (1 − h)·Tm'),
  F('h2', 'coa', 'Computer architecture formulas', 'Pipelining', 'Cycles, k stages, n instructions: k + n − 1\nSpeedup: n·k / (k + n − 1) → k as n → ∞\nCPI with stalls: 1 + stalls per instruction\nCycle time: max stage delay + latch delay'),
  F('h3', 'coa', 'Computer architecture formulas', 'Performance and I/O', 'CPU time: IC × CPI × cycle time\nMIPS: clock rate / (CPI × 10⁶)\nDMA cycle stealing, % CPU blocked: transfer / (prep + transfer)\nDisk access: seek + rotational latency (half a rotation) + transfer'),
  F('h4', 'dl', 'Computer architecture formulas', 'Number representation', "n-bit two's complement range: −2ⁿ⁻¹ … 2ⁿ⁻¹ − 1\nOverflow: two same-sign operands give an opposite-sign result\nIEEE 754 single: 1 sign, 8 exponent (bias 127), 23 fraction\nIEEE 754 double: 1 sign, 11 exponent (bias 1023), 52 fraction"),
  // Networks
  F('n1', 'cn', 'Networking formulas', 'Delays and efficiency', 'Transmission delay Tt: L / B\nPropagation delay Tp: d / v\na: Tp / Tt\nStop-and-wait efficiency: 1 / (1 + 2a)\nSliding window efficiency: min(1, W / (1 + 2a))\nGo-Back-N window: W ≤ 2ᵏ − 1\nSelective repeat window: W ≤ 2ᵏ⁻¹'),
  F('n2', 'cn', 'Networking formulas', 'IP addressing', 'Addresses in /n: 2^(32 − n)\nUsable hosts in /n: 2^(32 − n) − 2\nFragment offset: in units of 8 bytes\nFragment data size: multiple of 8 (except the last)\nIPv4 header: 20–60 bytes\nTCP header: 20–60 bytes\nUDP header: 8 bytes'),
  F('n3', 'cn', 'Networking formulas', 'MAC and TCP', 'CSMA/CD minimum frame: L ≥ 2·Tp·B\nPure ALOHA max throughput: 1/(2e) ≈ 18.4%\nSlotted ALOHA max throughput: 1/e ≈ 36.8%\nSlow start: cwnd doubles per RTT up to ssthresh\nCongestion avoidance: +1 MSS per RTT\nOn timeout: ssthresh = cwnd/2, cwnd = 1 MSS'),
  F('n4', 'cn', 'Networking formulas', 'Error detection', 'Hamming distance d detects: d − 1 errors\nHamming distance d corrects: ⌊(d − 1)/2⌋ errors\nCRC with degree-r generator: append r zeros, divide mod 2, remainder is the CRC'),
  // DBMS
  F('d1', 'dbms', 'DBMS normalization rules', 'Normal forms', '1NF: atomic values only\n2NF: no partial dependency of a non-prime attribute on a key\n3NF: every X → A has X a superkey or A prime\nBCNF: every non-trivial X → A has X a superkey\nBCNF decomposition: always lossless, may lose dependencies\n3NF decomposition: lossless and dependency preserving'),
  F('d2', 'dbms', 'DBMS normalization rules', 'Keys and closures', 'Superkey test: X⁺ contains all attributes\nIn every key: attributes on no FD right-hand side\nLossless split R1, R2: (R1 ∩ R2) → R1 or (R1 ∩ R2) → R2'),
  F('d3', 'dbms', 'DBMS normalization rules', 'Transactions', 'Conflict serializable: precedence graph is acyclic\nConflict vs view: conflict serializable ⊂ view serializable\nRecoverable: commit only after the transactions you read from commit\nCascadeless: read only committed data\nOrder: strict ⊂ cascadeless ⊂ recoverable\n2PL: conflict serializable, deadlocks possible\nStrict 2PL: also gives strict schedules'),
  F('d4', 'dbms', 'DBMS normalization rules', 'B / B+ tree order', 'B+ internal node, order p: p·(block pointer) + (p − 1)·(key) ≤ block size\nB+ leaf: n·(key + record pointer) + block pointer ≤ block size'),
  // OS
  F('o1', 'os', 'Operating system concepts', 'Scheduling', 'Turnaround: completion − arrival\nWaiting: turnaround − burst\nResponse: first run − arrival\nMinimum average waiting: SJF (SRTF when preemptive)\nRound robin: smaller quantum ⇒ more context switches'),
  F('o2', 'os', 'Operating system concepts', 'Deadlock', "Necessary conditions: mutual exclusion, hold and wait, no preemption, circular wait\nBanker's need: Max − Allocation\nSafe state: some order lets every process finish\nn processes, each needs k: deadlock-free if resources ≥ n(k − 1) + 1"),
  F('o3', 'os', 'Operating system concepts', 'Paging and processes', "Page table size: number of pages × entry size\nNumber of pages: virtual address space / page size\nEAT with TLB (single level): h(t + m) + (1 − h)(t + 2m)\nfork() n times: 2ⁿ processes, 2ⁿ − 1 children\nBelady's anomaly: FIFO only, never LRU or optimal"),
  F('o4', 'os', 'Operating system concepts', 'Synchronization', "Critical section needs: mutual exclusion, progress, bounded waiting\nP (wait): decrement; block if no units are free\nV (signal): increment; wake a waiting process\nPeterson's algorithm: correct for 2 processes"),
  // TOC & CD
  F('t1', 'toc', 'TOC and compiler facts', 'Closure properties', 'Regular: ∪, ∩, complement, concatenation, *, reversal, homomorphism\nCFL closed under: ∪, concatenation, *\nCFL not closed under: ∩, complement\nCFL ∩ regular: CFL\nDCFL: closed under complement, not ∪ or ∩\nRecursive: closed under complement\nRE: not closed under complement'),
  F('t2', 'toc', 'TOC and compiler facts', 'Decidability', "Regular (DFA): membership, emptiness, finiteness, equivalence decidable\nCFG decidable: membership, emptiness, finiteness\nCFG undecidable: equivalence, ambiguity, universality\nTM undecidable: halting, emptiness, Rice's theorem properties"),
  F('t3', 'cd', 'TOC and compiler facts', 'Parsers', 'LL(1) needs: no left recursion, left-factored, no FIRST/FOLLOW conflicts\nPower order: LR(0) ⊂ SLR(1) ⊂ LALR(1) ⊂ CLR(1)\nLALR states: same number as SLR / LR(0)\nAmbiguous grammar: never LL(1) or LR(k)'),
  F('t4', 'cd', 'TOC and compiler facts', 'Data-flow analyses', 'Liveness: backward, union (may)\nReaching definitions: forward, union\nAvailable expressions: forward, intersection (must)\nVery busy expressions: backward, intersection'),
  // Shortcuts
  F('s1', 'ga', 'Exam shortcuts', 'Exam technique', 'First pass: 1-mark questions you can do in under 2 minutes\nSecond pass: 2-mark questions\nThird pass: questions marked for review\nMCQ penalty: 1/3 (1-mark), 2/3 (2-mark); guess only after eliminating two options\nMSQ and NAT: no negative marks, always answer'),
  F('s2', 'ga', 'Exam shortcuts', 'Percentage changes', 'Successive a% and b%: a + b + ab/100\n+x% then −x%: net −x²/100 %\nShare of a in ratio a:b: a / (a + b)'),
  F('s3', 'algo', 'Exam shortcuts', 'Counting nodes and trees', 'Leaves in a binary tree: n₀ = n₂ + 1\nPerfect binary tree of height h: 2^(h+1) − 1 nodes\nHeap height: ⌊log₂ n⌋\nNumber of BSTs with n keys: Catalan Cₙ\nLabelled binary trees: Cₙ · n!'),
]
