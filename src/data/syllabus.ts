import type { Subject } from '../types'

// GATE CSE syllabus, organised as subject -> topic -> subtopic.
// Topic names follow the official GATE CS syllabus (recent brochures).
// Subtopics are a study breakdown of each official item.
// Verify against the GATE 2027 information brochure when it is released.
// IDs are stable keys for saved progress: do NOT rename an id once you have data.

type TopicDef = [id: string, name: string, subtopics: string[]]

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

function subject(
  id: string,
  name: string,
  short: string,
  color: string,
  group: Subject['group'],
  topics: TopicDef[],
): Subject {
  return {
    id,
    name,
    short,
    color,
    group,
    topics: topics.map(([tid, tname, subs]) => ({
      id: `${id}.${tid}`,
      name: tname,
      subtopics: subs.map((s) => ({ id: `${id}.${tid}.${slug(s)}`, name: s })),
    })),
  }
}

export const SYLLABUS: Subject[] = [
  subject('em', 'Engineering Mathematics', 'Eng. Math', '#6366f1', 'math', [
    ['linear-algebra', 'Linear Algebra', [
      'Matrices and determinants', 'Rank of a matrix', 'System of linear equations',
      'Eigenvalues and eigenvectors', 'LU decomposition',
    ]],
    ['calculus', 'Calculus', [
      'Limits', 'Continuity and differentiability', 'Maxima and minima',
      'Mean value theorem', 'Integration (definite and indefinite)',
    ]],
    ['probability', 'Probability and Statistics', [
      'Random variables', 'Uniform distribution', 'Normal distribution', 'Exponential distribution',
      'Poisson distribution', 'Binomial distribution', 'Mean, median, mode and standard deviation',
      'Conditional probability', 'Bayes theorem',
    ]],
  ]),
  subject('dm', 'Discrete Mathematics', 'Discrete', '#8b5cf6', 'math', [
    ['logic', 'Propositional and First-Order Logic', [
      'Propositions and connectives', 'Tautology, satisfiability, equivalence',
      'Predicates and quantifiers', 'Rules of inference',
    ]],
    ['sets', 'Sets, Relations and Functions', [
      'Sets and operations', 'Relations and their properties', 'Equivalence relations',
      'Functions: injective, surjective, bijective',
    ]],
    ['posets', 'Partial Orders and Lattices', ['Posets and Hasse diagrams', 'Lattices', 'Boolean algebra as a lattice']],
    ['algebra', 'Monoids and Groups', ['Semigroups and monoids', 'Groups and subgroups', 'Cyclic groups', 'Lagrange theorem']],
    ['graphs', 'Graph Theory', [
      'Connectivity', 'Matching', 'Colouring', 'Euler and Hamiltonian graphs', 'Planar graphs', 'Trees and counting',
    ]],
    ['combinatorics', 'Combinatorics', [
      'Counting (permutations and combinations)', 'Pigeonhole principle', 'Inclusion-exclusion',
      'Recurrence relations', 'Generating functions',
    ]],
  ]),
  subject('dl', 'Digital Logic', 'Digital', '#0ea5e9', 'core', [
    ['boolean', 'Boolean Algebra', ['Boolean laws and theorems', 'Canonical forms (SOP/POS)', 'Functional completeness']],
    ['minimization', 'Minimization', ['K-maps', "Don't-care conditions", 'Prime implicants']],
    ['combinational', 'Combinational Circuits', ['Adders and subtractors', 'Multiplexers and decoders', 'Encoders and comparators']],
    ['sequential', 'Sequential Circuits', ['Latches and flip-flops', 'Counters', 'Registers', 'Finite state machines']],
    ['number-rep', 'Number Representation and Computer Arithmetic', [
      'Number systems and conversion', "1's and 2's complement", 'Fixed-point arithmetic',
      'Floating-point (IEEE 754)', 'Overflow detection',
    ]],
  ]),
  subject('coa', 'Computer Organization and Architecture', 'COA', '#14b8a6', 'core', [
    ['instructions', 'Machine Instructions and Addressing Modes', ['Instruction formats', 'Addressing modes', 'Expanding opcodes']],
    ['datapath', 'ALU, Data-path and Control Unit', ['ALU design', 'Data-path', 'Hardwired control', 'Microprogrammed control']],
    ['pipelining', 'Instruction Pipelining and Hazards', [
      'Pipeline performance (speedup, throughput)', 'Structural hazards', 'Data hazards and forwarding',
      'Control hazards and branch handling',
    ]],
    ['memory', 'Memory Hierarchy', [
      'Cache mapping (direct, associative, set-associative)', 'Replacement and write policies',
      'Average memory access time', 'Main memory organisation', 'Secondary storage',
    ]],
    ['io', 'I/O Interface', ['Programmed I/O', 'Interrupts', 'DMA']],
  ]),
  subject('pds', 'Programming and Data Structures', 'P & DS', '#f59e0b', 'core', [
    ['c', 'Programming in C', ['Pointers and arrays', 'Scope, storage classes', 'Parameter passing', 'Structures', 'Output tracing']],
    ['recursion', 'Recursion', ['Recursive tracing', 'Recurrences from code']],
    ['linear', 'Arrays, Stacks, Queues and Linked Lists', [
      'Arrays and address calculation', 'Stacks and expression evaluation', 'Queues and circular queues', 'Linked lists',
    ]],
    ['trees', 'Trees, BSTs and Binary Heaps', ['Tree traversals', 'Binary search trees', 'AVL trees', 'Binary heaps']],
    ['graphs', 'Graphs (representation)', ['Adjacency matrix and list', 'Graph properties']],
  ]),
  subject('algo', 'Algorithms', 'Algorithms', '#ef4444', 'core', [
    ['search-sort-hash', 'Searching, Sorting and Hashing', [
      'Binary search', 'Comparison sorts', 'Non-comparison sorts', 'Hashing and collision resolution',
    ]],
    ['complexity', 'Asymptotic Complexity', ['Asymptotic notation', 'Recurrences and Master theorem', 'Space complexity']],
    ['greedy', 'Greedy Algorithms', ['Activity selection', 'Huffman coding', 'Fractional knapsack']],
    ['dp', 'Dynamic Programming', ['LCS', 'Matrix chain multiplication', '0/1 knapsack', 'Optimal substructure']],
    ['dnc', 'Divide and Conquer', ['Merge sort and quicksort analysis', 'Strassen and related recurrences']],
    ['graph-algos', 'Graph Algorithms', [
      'BFS and DFS', 'Topological sort', 'Minimum spanning trees', 'Single-source shortest paths', 'All-pairs shortest paths',
    ]],
  ]),
  subject('toc', 'Theory of Computation', 'TOC', '#ec4899', 'core', [
    ['regular', 'Regular Expressions and Finite Automata', ['DFA and NFA', 'Regular expressions', 'DFA minimisation']],
    ['cfg', 'Context-Free Grammars and Push-Down Automata', ['CFGs and ambiguity', 'PDA', 'DPDA vs NPDA']],
    ['languages', 'Regular and Context-Free Languages, Pumping Lemma', ['Closure properties', 'Pumping lemma', 'Decision properties']],
    ['tm', 'Turing Machines and Undecidability', ['Turing machines', 'Recursive and RE languages', 'Undecidability and reductions']],
  ]),
  subject('cd', 'Compiler Design', 'Compiler', '#a855f7', 'core', [
    ['lexical', 'Lexical Analysis', ['Tokens and lexemes', 'Regular definitions']],
    ['parsing', 'Parsing', ['FIRST and FOLLOW', 'LL(1)', 'LR(0), SLR, LALR, CLR', 'Operator precedence']],
    ['sdt', 'Syntax-Directed Translation', ['S- and L-attributed definitions', 'Evaluation order']],
    ['runtime', 'Runtime Environments', ['Activation records', 'Parameter passing', 'Scoping']],
    ['icg', 'Intermediate Code Generation', ['Three-address code', 'Quadruples and triples', 'SSA basics']],
    ['optimisation', 'Local Optimisation', ['Basic blocks and flow graphs', 'DAG representation', 'Peephole optimisation']],
    ['dataflow', 'Data-Flow Analyses', ['Constant propagation', 'Liveness analysis', 'Common subexpression elimination']],
  ]),
  subject('os', 'Operating Systems', 'OS', '#22c55e', 'core', [
    ['processes', 'System Calls, Processes and Threads', ['System calls', 'Process states and PCB', 'Threads', 'fork() tracing']],
    ['sync', 'IPC, Concurrency and Synchronization', ['Critical section problem', 'Semaphores and mutexes', 'Classic problems', 'Monitors']],
    ['deadlock', 'Deadlock', ['Conditions', 'Prevention and avoidance (Banker)', 'Detection and recovery']],
    ['scheduling', 'CPU and I/O Scheduling', ['FCFS, SJF, SRTF', 'Round robin and priority', 'Disk scheduling']],
    ['memory', 'Memory Management and Virtual Memory', ['Paging and segmentation', 'Multi-level paging and TLB', 'Page replacement', 'Thrashing']],
    ['fs', 'File Systems', ['Allocation methods', 'Directory structures', 'Inode calculations']],
  ]),
  subject('dbms', 'Databases', 'DBMS', '#3b82f6', 'core', [
    ['er', 'ER Model', ['Entities and relationships', 'ER to relational mapping']],
    ['relational', 'Relational Model and Query Languages', ['Relational algebra', 'Tuple relational calculus', 'SQL']],
    ['normalization', 'Integrity Constraints and Normal Forms', [
      'Keys and functional dependencies', 'Closure and minimal cover', '1NF to BCNF', 'Lossless join and dependency preservation',
    ]],
    ['indexing', 'File Organization and Indexing', ['Primary and secondary indexes', 'B-trees', 'B+ trees']],
    ['transactions', 'Transactions and Concurrency Control', ['ACID properties', 'Serializability', 'Recoverability', 'Locking and 2PL', 'Timestamp protocols']],
  ]),
  subject('cn', 'Computer Networks', 'Networks', '#06b6d4', 'core', [
    ['layering', 'Layering: OSI and TCP/IP', ['OSI model', 'TCP/IP stack']],
    ['switching', 'Packet, Circuit and Virtual-Circuit Switching', ['Switching techniques', 'Delay calculations']],
    ['datalink', 'Data Link Layer', ['Framing', 'Error detection (CRC, checksum)', 'Medium access control', 'Ethernet bridging', 'Sliding window protocols']],
    ['routing', 'Routing Protocols', ['Shortest path', 'Flooding', 'Distance vector', 'Link state']],
    ['ip', 'IP Addressing and Support Protocols', ['IPv4 and CIDR', 'Subnetting', 'Fragmentation', 'ARP, DHCP, ICMP', 'NAT']],
    ['transport', 'Transport Layer', ['UDP', 'TCP and connection management', 'Flow control', 'Congestion control', 'Sockets']],
    ['application', 'Application Layer', ['DNS', 'SMTP and email', 'HTTP', 'FTP']],
  ]),
  subject('ga', 'General Aptitude', 'Aptitude', '#64748b', 'aptitude', [
    ['verbal', 'Verbal Aptitude', ['Grammar', 'Vocabulary', 'Reading comprehension', 'Narrative sequencing']],
    ['quant', 'Quantitative Aptitude', [
      'Data interpretation', 'Ratios and percentages', 'Powers, exponents and logarithms',
      'Permutations and combinations', 'Series', 'Mensuration and geometry', 'Elementary statistics and probability',
    ]],
    ['analytical', 'Analytical Aptitude', ['Deduction and induction', 'Analogy', 'Numerical relationships and reasoning']],
    ['spatial', 'Spatial Aptitude', ['Transformations of shapes', 'Paper folding and cutting', '2D and 3D patterns']],
  ]),
]

export const SUBJECT_BY_ID = Object.fromEntries(SYLLABUS.map((s) => [s.id, s])) as Record<string, Subject>
export const ALL_TOPICS = SYLLABUS.flatMap((s) => s.topics.map((t) => ({ ...t, subjectId: s.id })))
