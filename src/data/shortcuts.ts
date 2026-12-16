// Built-in "Shortcuts & tricks" for solving GATE CSE questions faster.
// Written for this app from standard textbook results. Each trick says WHEN it applies.
export interface Shortcut {
  id: string
  subjectId: string
  title: string
  when: string
  steps: string[]
  example?: { q: string; a: string }
}

const S = (x: Shortcut) => x

export const SHORTCUTS: Shortcut[] = [
  // Engineering Mathematics
  S({ id: 's-em-eig2', subjectId: 'em', title: 'Eigenvalues of a 2 × 2 matrix in seconds', when: 'Any 2 × 2 eigenvalue question',
    steps: ['λ₁ + λ₂ = trace, λ₁ · λ₂ = determinant.', 'Solve λ² − (trace)λ + det = 0, or just guess two numbers with that sum and product.'],
    example: { q: '[[4, 1], [2, 3]]', a: 'trace 7, det 10 ⇒ λ = 2, 5' } }),
  S({ id: 's-em-eigops', subjectId: 'em', title: 'Eigenvalues after matrix operations', when: 'Options ask for eigenvalues of A², A⁻¹, A + kI, kA or Aᵀ',
    steps: ['Find the eigenvalues λ of A once.', 'Aᵏ → λᵏ, A⁻¹ → 1/λ, A + kI → λ + k, kA → kλ, Aᵀ → same λ.', 'det(A) = product of λ, so A is singular iff some λ = 0.'] }),
  S({ id: 's-em-atleast', subjectId: 'em', title: '"At least one" probability', when: 'P(at least one success) over independent trials',
    steps: ['Compute the complement: P(none) = product of failure probabilities.', 'Answer = 1 − P(none).'],
    example: { q: 'At least one head in 4 coin tosses', a: '1 − (1/2)⁴ = 15/16' } }),
  // Discrete Mathematics
  S({ id: 's-dm-relations', subjectId: 'dm', title: 'Counting relations on n elements', when: 'How many reflexive / symmetric / antisymmetric relations',
    steps: ['Picture the n × n matrix: n diagonal cells and n(n−1)/2 pairs of off-diagonal cells.', 'Reflexive: diagonal fixed ⇒ 2^(n²−n).', 'Symmetric: each pair is 1 choice of 2, diagonal free ⇒ 2^(n(n+1)/2).', 'Antisymmetric: each pair has 3 choices (neither, one way, other way), diagonal free ⇒ 2ⁿ · 3^(n(n−1)/2).'],
    example: { q: 'Symmetric relations on 3 elements', a: '2^(3·4/2) = 2⁶ = 64' } }),
  S({ id: 's-dm-implication', subjectId: 'dm', title: 'Check a logic statement by finding one bad row', when: 'Is a formula a tautology / is an argument valid',
    steps: ['An implication P → Q is false only when P is true and Q is false.', 'Try to make the premises true and the conclusion false. If you can, it is not valid. If it is impossible, it is valid.', 'Faster than a full truth table with 3+ variables.'] }),
  S({ id: 's-dm-euler', subjectId: 'dm', title: 'Planar graph quick checks', when: 'Faces, edges, or "is this graph planar?"',
    steps: ['Connected planar: V − E + F = 2.', 'Simple planar with V ≥ 3: E ≤ 3V − 6. No triangles: E ≤ 2V − 4.', 'If E breaks the bound it is NOT planar (K₅: 10 > 9; K₃,₃: 9 > 8).'] }),
  // Digital Logic
  S({ id: 's-dl-twos', subjectId: 'dl', title: 'Two’s complement of a binary number by eye', when: 'Negating or reading negative binary numbers',
    steps: ['From the right, copy bits up to and including the first 1.', 'Flip every bit to the left of it.'],
    example: { q: '01101000', a: 'copy "1000", flip "0110" → 10011000' } }),
  S({ id: 's-dl-kmap', subjectId: 'dl', title: 'Minterms that share a variable', when: 'Simplifying a function given as Σm(...)',
    steps: ['Write minterm numbers in binary.', 'A group of 2ᵏ minterms that agree on the remaining bits collapses to just those bits.', 'Σm(0–3) of A,B,C: all have A = 0 ⇒ A′. Σm(1,3,5,7): all have C = 1 ⇒ C.'] }),
  S({ id: 's-dl-counter', subjectId: 'dl', title: 'Flip-flops for a counter', when: 'Minimum flip-flops for a mod-N counter',
    steps: ['Binary / ripple counter: ⌈log₂N⌉ flip-flops.', 'Ring counter: N flip-flops (N states).', 'Johnson counter: N/2 flip-flops (2n states from n).'] }),
  // COA
  S({ id: 's-coa-cache', subjectId: 'coa', title: 'Cache address split in three lines', when: 'Tag / index / offset bit questions',
    steps: ['Offset = log₂(block size).', 'Index = log₂(number of sets); sets = lines ÷ associativity (fully associative ⇒ 0 index bits).', 'Tag = address bits − index − offset.'],
    example: { q: '32-bit address, 16 KB 4-way cache, 64 B blocks', a: 'offset 6, lines 256, sets 64 ⇒ index 6, tag 20' } }),
  S({ id: 's-coa-pipe', subjectId: 'coa', title: 'Pipeline cycles without drawing the diagram', when: 'Time for n instructions on a k-stage pipeline',
    steps: ['No stalls: k + n − 1 cycles.', 'With stalls: add total stall cycles.', 'Unequal stages: cycle time = slowest stage + latch delay; total time = cycles × cycle time.'] }),
  S({ id: 's-coa-amat', subjectId: 'coa', title: 'Which AMAT formula?', when: 'Two-level memory access time',
    steps: ['Read the question for "hierarchical" (cache checked first) vs "simultaneous" (both looked up together).', 'Hierarchical: Tc + m × Tm.', 'Simultaneous: h × Tc + (1 − h) × Tm.'] }),
  // P&DS
  S({ id: 's-pds-postfix', subjectId: 'pds', title: 'Evaluate postfix with a mental stack', when: 'Postfix / prefix evaluation or conversion',
    steps: ['Postfix: scan left to right; push operands; on an operator pop two (second pop is the LEFT operand).', 'Prefix: scan right to left; the first pop is the LEFT operand.', 'Infix → postfix: fully parenthesise by precedence, then move each operator to its closing bracket.'],
    example: { q: '6 2 3 + − 3 8 2 / + *', a: '6 − 5 = 1; 8/2 = 4; 3 + 4 = 7; 1 × 7 = 7' } }),
  S({ id: 's-pds-recursion', subjectId: 'pds', title: 'Trace recursion with a table, bottom-up', when: 'Output of a recursive C function',
    steps: ['Compute f(0), f(1), f(2)… in order and write them in a row.', 'Each new value reuses the row, so no tree of calls is needed.', 'For "number of calls" questions, use a second row: calls(n) = 1 + calls of each sub-call.'] }),
  S({ id: 's-pds-bst', subjectId: 'pds', title: 'BST from preorder or postorder', when: 'Rebuild a BST or find its inorder / other traversal',
    steps: ['Inorder of a BST is simply the keys sorted.', 'Preorder: the first key is the root; smaller keys go left, larger go right; recurse.', 'Postorder: the last key is the root.'] }),
  // Algorithms
  S({ id: 's-algo-master', subjectId: 'algo', title: 'Master theorem at a glance', when: 'T(n) = aT(n/b) + f(n)',
    steps: ['Compute n^(log_b a).', 'f(n) smaller ⇒ answer is n^(log_b a). Equal ⇒ multiply by log n. Larger ⇒ answer is f(n).', 'T(n) = T(n − 1) + n type recurrences are NOT master form: unroll to get n².'],
    example: { q: 'T(n) = 4T(n/2) + n', a: 'n^(log₂4) = n² > n ⇒ Θ(n²)' } }),
  S({ id: 's-algo-mst', subjectId: 'algo', title: 'MST weight without drawing', when: 'Minimum spanning tree weight or uniqueness',
    steps: ['Sort edges; pick the smallest that does not close a cycle (Kruskal) until V − 1 edges.', 'All edge weights distinct ⇒ the MST is unique.', 'The maximum-weight edge of any cycle is never needed (if strictly largest).'] }),
  S({ id: 's-algo-loops', subjectId: 'algo', title: 'Complexity of nested loops', when: 'Find the time complexity of given code',
    steps: ['i = i * 2 or i = i / 2 ⇒ log n iterations.', 'Inner loop bound depends on outer variable ⇒ sum it (1 + 2 + … + n = n²/2).', 'j runs to i where i doubles: 1 + 2 + 4 + … + n = 2n ⇒ O(n), not n log n.'] }),
  // TOC
  S({ id: 's-toc-dfa', subjectId: 'toc', title: 'Minimum DFA states for counting conditions', when: 'Divisibility, "length mod k", or count-based languages',
    steps: ['Count of a symbol mod k: k states.', 'Binary number divisible by n: n states (track remainder).', 'Two independent conditions (mod m and mod n): m × n states for AND/OR.', 'Strings ending with a fixed string of length k: k + 1 states.'] }),
  S({ id: 's-toc-class', subjectId: 'toc', title: 'Regular, CFL or neither?', when: 'Classify a language',
    steps: ['Needs no memory beyond a fixed bound ⇒ regular.', 'One unbounded comparison (aⁿbⁿ, wwᴿ) ⇒ CFL, not regular.', 'Two simultaneous comparisons (aⁿbⁿcⁿ, ww) ⇒ not CFL (context-sensitive).', 'aⁿbᵐ with no relation between n and m ⇒ regular.'] }),
  // Compiler Design
  S({ id: 's-cd-first', subjectId: 'cd', title: 'FIRST and FOLLOW quickly', when: 'LL(1) table or conflict questions',
    steps: ['FIRST(X): first terminals X can start with; if a symbol can vanish (ε), look at the next one.', 'FOLLOW(A): what appears right after A in any production; $ for the start symbol.', 'If A → αBβ and β ⇒* ε, add FOLLOW(A) to FOLLOW(B).', 'LL(1) conflict: two productions of A with overlapping FIRST sets.'] }),
  S({ id: 's-cd-parsers', subjectId: 'cd', title: 'Parser power order', when: 'Which parser can parse grammar G',
    steps: ['LL(1) ⊂ LR(1). SLR(1) ⊂ LALR(1) ⊂ CLR(1) (canonical LR).', 'LALR has the same number of states as SLR (LR(0) item sets).', 'Ambiguous grammar ⇒ not LL(1) and not LR(k) for any k.'] }),
  // Operating Systems
  S({ id: 's-os-gantt', subjectId: 'os', title: 'Scheduling: one Gantt row, then formulas', when: 'Average waiting / turnaround time',
    steps: ['Draw a single Gantt line with completion times.', 'TAT = completion − arrival. WT = TAT − burst.', 'Average = sum ÷ n. Never compute waiting time segment by segment.'] }),
  S({ id: 's-os-pages', subjectId: 'os', title: 'Paging numbers', when: 'Page table size, entries, address bits',
    steps: ['Offset bits = log₂(page size).', 'Entries = 2^(logical address bits − offset bits).', 'Page table size = entries × entry size.', 'Frames = physical memory ÷ page size; frame number bits = log₂(frames).'] }),
  S({ id: 's-os-bankers', subjectId: 'os', title: 'Banker’s algorithm: hunt for a runnable process', when: 'Safe state / safe sequence',
    steps: ['Need = Max − Allocation.', 'Repeat: find any process with Need ≤ Available, let it finish, add its Allocation to Available.', 'All finish ⇒ safe. Stuck ⇒ unsafe.'] }),
  S({ id: 's-os-fork', subjectId: 'os', title: 'fork() counts', when: 'Number of processes or prints after fork calls',
    steps: ['n fork() calls in sequence ⇒ 2ⁿ processes, so 2ⁿ − 1 child processes.', 'A print after all forks runs 2ⁿ times.', 'Inside if / && / || conditions, trace which branch continues for parent (non-zero) and child (0).'] }),
  // DBMS
  S({ id: 's-dbms-keys', subjectId: 'dbms', title: 'Find candidate keys fast', when: 'Candidate keys / prime attributes',
    steps: ['Attributes that never appear on any right-hand side must be in every key.', 'Compute their closure. If it gives everything, that is the only key.', 'Otherwise add one attribute at a time from those appearing on both sides.'] }),
  S({ id: 's-dbms-nf', subjectId: 'dbms', title: 'Highest normal form check order', when: 'Which normal form is R in',
    steps: ['Find all candidate keys first.', 'BCNF: every non-trivial FD has a superkey on the left.', '3NF: else, every FD has a superkey on the left OR a prime attribute on the right.', '2NF: else, no non-prime attribute depends on part of a key. Single-attribute keys ⇒ always 2NF.'] }),
  S({ id: 's-dbms-superkeys', subjectId: 'dbms', title: 'Count superkeys', when: 'Number of superkeys of R with n attributes',
    steps: ['One key K with k attributes: 2^(n − k).', 'Two keys: |S(K₁)| + |S(K₂)| − |S(K₁ ∪ K₂)| (inclusion–exclusion).'],
    example: { q: 'R(A,B,C,D), keys A and B', a: '2³ + 2³ − 2² = 12' } }),
  // Computer Networks
  S({ id: 's-cn-subnet', subjectId: 'cn', title: 'Subnet arithmetic with block size', when: 'Network / broadcast address, host ranges',
    steps: ['Block size = 256 − (subnet mask octet). E.g. /27 ⇒ mask 224 ⇒ block 32.', 'Network address = largest multiple of block ≤ the octet.', 'Broadcast = network + block − 1. Usable hosts = block − 2 (for /24+).'],
    example: { q: '192.168.1.77/27', a: 'block 32 ⇒ network .64, broadcast .95' } }),
  S({ id: 's-cn-window', subjectId: 'cn', title: 'Sliding window size and sequence bits', when: 'Window for 100% utilisation, sequence number bits',
    steps: ['a = Tp/Tt. Window for full utilisation = 1 + 2a.', 'Go-Back-N needs W ≤ 2ᵏ − 1; Selective Repeat W ≤ 2ᵏ⁻¹.', 'So bits k = ⌈log₂(1 + 2a)⌉ for GBN, one more bit for SR (check the bound).'] }),
  S({ id: 's-cn-frag', subjectId: 'cn', title: 'IP fragmentation in one table', when: 'Number of fragments, offsets, MF flag',
    steps: ['Data per fragment = MTU − header, rounded DOWN to a multiple of 8.', 'Offset of fragment i = (bytes before it) ÷ 8.', 'MF = 1 for every fragment except the last.'] }),
  // General Aptitude
  S({ id: 's-ga-percent', subjectId: 'ga', title: 'Successive percentage change', when: 'Increase then decrease (or two changes)',
    steps: ['Net change = a + b + ab/100 (use negative for decrease).', '+20% then −20% ⇒ 20 − 20 − 4 = −4%.'] }),
  S({ id: 's-ga-work', subjectId: 'ga', title: 'Time and work with LCM units', when: 'Pipes, workers, combined work',
    steps: ['Take total work = LCM of the days.', 'Each worker’s rate = work ÷ their days.', 'Combined time = work ÷ sum of rates.'],
    example: { q: 'A in 10 days, B in 15 days', a: 'work 30 ⇒ rates 3 + 2 = 5 ⇒ 6 days' } }),
  S({ id: 's-ga-options', subjectId: 'ga', title: 'Use the options', when: 'MCQ numeric aptitude',
    steps: ['Plug options back into the condition, starting from the middle value.', 'Eliminate options by units digit, parity or divisibility before full calculation.', 'Not valid for NAT questions: there you must compute.'] }),
]
