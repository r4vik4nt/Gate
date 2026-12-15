// Built-in reference sheet (read-only). Add your own entries in Formula Book → "Add entry".
export interface FormulaEntry { id: string; subjectId: string; category: string; title: string; body: string }

const F = (id: string, subjectId: string, category: string, title: string, body: string): FormulaEntry => ({ id, subjectId, category, title, body })

export const FORMULA_CATEGORIES = [
  'Mathematical formulas', 'Time and space complexities', 'Important algorithms', 'Computer architecture formulas',
  'Networking formulas', 'DBMS normalization rules', 'Operating system concepts', 'TOC and compiler facts', 'Exam shortcuts',
] as const

export const FORMULAS: FormulaEntry[] = [
  // Mathematics
  F('m1', 'em', 'Mathematical formulas', 'Eigenvalue facts', 'Σλᵢ = trace(A); Πλᵢ = det(A).\nEigenvalues of Aᵏ are λᵏ; of A⁻¹ are 1/λ; of A + kI are λ + k.\nTriangular matrix: eigenvalues are the diagonal entries.\nSymmetric real matrix: real eigenvalues.'),
  F('m2', 'em', 'Mathematical formulas', 'Rank and linear systems', 'Ax = b (n unknowns): consistent iff rank(A) = rank([A|b]).\nUnique solution iff rank = n; infinitely many iff rank < n.\nAx = 0 has n − rank(A) free variables.'),
  F('m3', 'em', 'Mathematical formulas', 'Probability distributions', 'Binomial(n,p): mean np, variance np(1−p).\nPoisson(λ): mean = variance = λ; P(k) = e^(−λ)λᵏ/k!.\nUniform(a,b): mean (a+b)/2, variance (b−a)²/12.\nExponential(λ): mean 1/λ, variance 1/λ²; memoryless.\nNormal(μ,σ²): ~68% within 1σ, ~95% within 2σ, ~99.7% within 3σ.'),
  F('m4', 'em', 'Mathematical formulas', 'Bayes theorem', 'P(A|B) = P(B|A)·P(A) / P(B), with P(B) = Σ P(B|Aᵢ)P(Aᵢ) (total probability).\nVar(X) = E[X²] − (E[X])².'),
  F('m5', 'em', 'Mathematical formulas', 'Calculus essentials', 'Rolle: f(a) = f(b) ⇒ ∃c: f′(c) = 0. LMVT: f′(c) = (f(b) − f(a))/(b − a).\nLocal max/min: f′ = 0 and f″ < 0 (max) / f″ > 0 (min).\nL’Hôpital for 0/0 or ∞/∞ forms.'),
  F('m6', 'dm', 'Mathematical formulas', 'Counting', 'Permutations nPr = n!/(n−r)!; combinations nCr = n!/(r!(n−r)!).\nr items into n bins with repetition: C(n + r − 1, r).\nDerangements Dₙ = n!·Σ(−1)ᵏ/k! (D₁=0, D₂=1, D₃=2, D₄=9, D₅=44).\nCatalan Cₙ = C(2n,n)/(n+1): 1, 1, 2, 5, 14, 42.'),
  F('m7', 'dm', 'Mathematical formulas', 'Relations on a set of n elements', 'All relations: 2^(n²). Reflexive: 2^(n²−n). Symmetric: 2^(n(n+1)/2).\nAntisymmetric: 2ⁿ·3^(n(n−1)/2). Reflexive and symmetric: 2^(n(n−1)/2).\nFunctions A→B: |B|^|A|.'),
  F('m8', 'dm', 'Mathematical formulas', 'Graph theory', 'Handshaking: Σ deg(v) = 2|E|. Kₙ has n(n−1)/2 edges.\nTree with n vertices: n − 1 edges. Planar connected: V − E + F = 2, E ≤ 3V − 6 (V ≥ 3).\nChromatic number of a bipartite graph (with an edge) = 2. Euler circuit iff connected and all degrees even.'),
  // Complexities
  F('c1', 'algo', 'Time and space complexities', 'Sorting', 'Bubble/Insertion/Selection: O(n²) worst (insertion O(n) best).\nMerge sort: Θ(n log n), O(n) extra space, stable.\nQuick sort: O(n log n) avg, O(n²) worst. Heap sort: O(n log n), in-place, not stable.\nCounting/Radix: O(n + k) / O(d(n + k)). Comparison sorting lower bound: Ω(n log n).'),
  F('c2', 'algo', 'Time and space complexities', 'Graph algorithms', 'BFS/DFS: O(V + E) (adjacency list).\nDijkstra: O((V + E) log V) with binary heap. Bellman–Ford: O(VE). Floyd–Warshall: O(V³).\nPrim: O(E log V) (binary heap). Kruskal: O(E log E). Topological sort: O(V + E).'),
  F('c3', 'algo', 'Time and space complexities', 'Master theorem', 'T(n) = aT(n/b) + f(n), compare f(n) with n^(log_b a):\n1) f smaller polynomially ⇒ Θ(n^(log_b a))\n2) f = Θ(n^(log_b a)·logᵏn) ⇒ Θ(n^(log_b a)·logᵏ⁺¹n)\n3) f larger polynomially (+ regularity) ⇒ Θ(f(n))'),
  F('c4', 'pds', 'Time and space complexities', 'Data structure operations', 'BST search/insert: O(h); AVL/RB: O(log n).\nBinary heap: insert O(log n), extract-min O(log n), build-heap O(n).\nHashing (chaining): expected O(1 + α), α = n/m.\nAVL min nodes: N(h) = N(h−1) + N(h−2) + 1.'),
  F('a1', 'algo', 'Important algorithms', 'Dynamic programming classics', 'LCS: O(mn). Matrix chain: O(n³). 0/1 knapsack: O(nW) (pseudo-polynomial).\nFloyd–Warshall, Bellman–Ford are DP. Optimal substructure + overlapping subproblems ⇒ DP.'),
  F('a2', 'algo', 'Important algorithms', 'Greedy classics', 'Activity selection: sort by finish time. Fractional knapsack: sort by value/weight.\nHuffman: repeatedly merge two smallest; total cost = sum of all merged weights.\nPrim/Kruskal (MST), Dijkstra (non-negative weights).'),
  // COA
  F('h1', 'coa', 'Computer architecture formulas', 'Cache', 'Address = Tag | Index | Offset. Offset = log₂(block size); Index = log₂(number of lines/sets).\nk-way set-associative: sets = lines / k. Fully associative: no index bits.\nAMAT (hierarchical) = Tc + m·Tm; (simultaneous) = h·Tc + (1−h)·Tm.'),
  F('h2', 'coa', 'Computer architecture formulas', 'Pipelining', 'k stages, n instructions, no stalls: (k + n − 1) cycles.\nSpeedup = n·k / (k + n − 1) → k as n → ∞.\nWith stalls: CPI = 1 + stalls per instruction. Cycle time = max stage delay (+ latch delay).'),
  F('h3', 'coa', 'Computer architecture formulas', 'Performance and I/O', 'CPU time = IC × CPI × cycle time. MIPS = clock rate / (CPI × 10⁶).\nDMA cycle stealing: % CPU blocked = transfer time / (prep + transfer).\nDisk: access time = seek + rotational latency (half rotation avg) + transfer.'),
  F('h4', 'dl', 'Computer architecture formulas', 'Number representation', 'n-bit two’s complement range: −2ⁿ⁻¹ … 2ⁿ⁻¹ − 1.\nOverflow on adding same-sign numbers giving opposite sign (carry-in ≠ carry-out of MSB).\nIEEE 754 single: 1 sign, 8 exponent (bias 127), 23 fraction. Double: 1, 11 (bias 1023), 52.'),
  // Networks
  F('n1', 'cn', 'Networking formulas', 'Delays and efficiency', 'Transmission Tt = L/B. Propagation Tp = d/v. a = Tp/Tt.\nStop-and-wait efficiency = 1/(1 + 2a). Sliding window: min(1, W/(1 + 2a)).\nGo-Back-N: W ≤ 2ᵏ − 1. Selective repeat: W ≤ 2ᵏ⁻¹.'),
  F('n2', 'cn', 'Networking formulas', 'IP addressing', '/n prefix: 2^(32−n) addresses, 2^(32−n) − 2 usable hosts.\nFragment offset is in units of 8 bytes; each fragment’s data (except last) must be a multiple of 8.\nIPv4 header 20–60 bytes; TCP header 20–60; UDP header 8.'),
  F('n3', 'cn', 'Networking formulas', 'MAC and TCP', 'CSMA/CD: minimum frame size L ≥ 2·Tp·B.\nPure ALOHA max throughput 1/(2e) ≈ 18.4%; slotted 1/e ≈ 36.8%.\nTCP congestion: slow start doubles cwnd per RTT until ssthresh, then +1 MSS per RTT; on timeout ssthresh = cwnd/2, cwnd = 1 MSS.'),
  F('n4', 'cn', 'Networking formulas', 'Error detection', 'Hamming distance d detects d − 1 errors and corrects ⌊(d − 1)/2⌋.\nCRC with generator of degree r: append r zeros, divide (mod-2), remainder is the CRC.'),
  // DBMS
  F('d1', 'dbms', 'DBMS normalization rules', 'Normal forms', '1NF: atomic values.\n2NF: no partial dependency of a non-prime attribute on part of a candidate key.\n3NF: for every X → A, X is a superkey OR A is prime.\nBCNF: for every non-trivial X → A, X is a superkey.\nBCNF decomposition is always lossless but may not preserve dependencies; 3NF can always be both.'),
  F('d2', 'dbms', 'DBMS normalization rules', 'Keys and closures', 'X⁺ (attribute closure) finds keys: X is a superkey iff X⁺ = all attributes.\nAttributes never on any FD right-hand side must be in every key.\nLossless binary split R1, R2 iff (R1 ∩ R2) → R1 or (R1 ∩ R2) → R2.'),
  F('d3', 'dbms', 'DBMS normalization rules', 'Transactions', 'Conflict serializable ⟺ precedence graph is acyclic. Conflict ⊂ view serializable.\nRecoverable: commit only after the transactions you read from commit. Cascadeless: read only committed data. Strict ⊂ cascadeless ⊂ recoverable.\n2PL ⇒ conflict serializable (deadlocks possible). Strict 2PL ⇒ also strict schedules.'),
  F('d4', 'dbms', 'DBMS normalization rules', 'B / B+ tree order', 'B+ tree internal node of order p: p·(pointer) + (p − 1)·(key) ≤ block size.\nLeaf: n·(key + record pointer) + block pointer ≤ block size.'),
  // OS
  F('o1', 'os', 'Operating system concepts', 'Scheduling', 'Turnaround = completion − arrival. Waiting = turnaround − burst. Response = first run − arrival.\nSJF/SRTF minimise average waiting time. Round robin: smaller quantum → more context switches.'),
  F('o2', 'os', 'Operating system concepts', 'Deadlock', 'Necessary conditions: mutual exclusion, hold and wait, no preemption, circular wait.\nBanker’s: Need = Max − Allocation; safe if some order finishes all.\nn processes each needing k units: deadlock-free if resources ≥ n(k − 1) + 1.'),
  F('o3', 'os', 'Operating system concepts', 'Paging', 'Page table size = number of pages × entry size. Pages = virtual address space / page size.\nEffective access time with TLB = h(t + m) + (1 − h)(t + 2m) (single-level).\nfork() n times ⇒ 2ⁿ processes (2ⁿ − 1 children). Belady’s anomaly: FIFO only, not LRU/optimal.'),
  F('o4', 'os', 'Operating system concepts', 'Synchronization', 'Critical section solution needs: mutual exclusion, progress, bounded waiting.\nCounting semaphore S: P decrements (blocks when it would go below 0), V increments.\nPeterson’s algorithm: correct for 2 processes (assuming no reordering).'),
  // TOC & CD
  F('t1', 'toc', 'TOC and compiler facts', 'Closure properties', 'Regular: closed under ∪, ∩, complement, concatenation, *, reversal, homomorphism.\nCFL: closed under ∪, concatenation, *, but NOT ∩ or complement. CFL ∩ regular = CFL.\nDCFL: closed under complement, not under ∪ or ∩.\nRecursive: closed under complement; RE: not closed under complement.'),
  F('t2', 'toc', 'TOC and compiler facts', 'Decidability', 'DFA/regular: membership, emptiness, finiteness, equivalence all decidable.\nCFG: membership, emptiness, finiteness decidable; equivalence, ambiguity, universality undecidable.\nTM: halting, emptiness, Rice’s theorem (non-trivial properties of RE languages) undecidable.'),
  F('t3', 'cd', 'TOC and compiler facts', 'Parsers', 'LL(1): no left recursion, left-factored, FIRST/FOLLOW conflicts absent.\nLR(0) ⊂ SLR(1) ⊂ LALR(1) ⊂ CLR(1). LALR has the same number of states as SLR/LR(0).\nAny ambiguous grammar is not LL(1) or LR(k).'),
  F('t4', 'cd', 'TOC and compiler facts', 'Data-flow analyses', 'Liveness: backward, union (may). Reaching definitions: forward, union.\nAvailable expressions: forward, intersection (must). Very busy expressions: backward, intersection.'),
  // Shortcuts
  F('s1', 'ga', 'Exam shortcuts', 'Exam technique', 'First pass: all 1-mark questions you can do in under 2 minutes. Second pass: 2-mark ones. Third pass: marked for review.\nMCQ wrong costs 1/3 (1-mark) or 2/3 (2-mark): guess only after eliminating two options.\nMSQ and NAT have no negative marks: always enter an answer.'),
  F('s2', 'ga', 'Exam shortcuts', 'Percentage changes', 'Successive changes a% and b%: net = a + b + ab/100.\n+x% then −x% ⇒ net −x²/100 %.\nRatio a:b → a/(a+b) of the total.'),
  F('s3', 'algo', 'Exam shortcuts', 'Counting nodes and trees', 'Binary tree: n₀ = n₂ + 1 (leaves = nodes with 2 children + 1).\nComplete binary tree of height h: 2^(h+1) − 1 nodes. Heights: log₂ n for a heap.\nNumber of BSTs with n keys: Catalan Cₙ. Labelled binary trees: Cₙ·n!.'),
]
