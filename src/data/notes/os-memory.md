# Memory management & virtual memory

## 1. The big picture
A program works with logical (virtual) addresses; RAM understands only physical addresses. Memory management is the job of turning one into the other quickly, keeping processes out of each other's memory, and, with virtual memory, letting a program be bigger than RAM.

![Address translation · CPU to RAM, with the page-fault path](notes/os-memory/img-000.png)

The MMU first asks the TLB, a small cache of recent translations. On a TLB miss it reads the page table in RAM. If the page table says the page is not in RAM, the MMU raises a page fault, the OS reads the page from disk into a free frame, and the instruction runs again.

### Words you must know
| Term | Meaning |
|---|---|
| Page | Fixed-size block of the logical address space |
| Frame | Block of physical memory the same size as a page |
| Page table | Per-process array: page number → frame number, plus valid, dirty, reference and protection bits |
| TLB | Small, fast associative cache of page-table entries |
| Page fault | Trap raised when a referenced page is not in RAM |
| Swap space | Disk area holding pages that are not in RAM |

> **What GATE asks here.** Memory management and virtual memory averaged 3.2 marks a paper in 2021–26 and appeared in all 17 years, mostly as 2-mark NATs. Four patterns repeat: page-table size and number of levels, effective access time with a TLB, counting page faults, and effective access time with page faults. Sections 3–8 take them one at a time.

## 2. Contiguous allocation and fragmentation
Before paging, each process got one contiguous block of RAM. The MMU needed only two registers: base (where the block starts) and limit (its size). Physical address = base + logical address, and the hardware traps if the logical address is ≥ limit.

![Contiguous allocation · first, best and worst fit for one request](notes/os-memory/img-001.png)

First fit is fastest. Best fit wastes the least now but leaves slivers too small to use. Worst fit leaves big reusable holes. GATE asks which hole each picks, or which strategy can or cannot fit a given sequence of requests: work through the requests in order and update the holes after each.

| | Internal fragmentation | External fragmentation |
|---|---|---|
| What it is | Unused space inside an allocated block | Enough free memory in total, but split into holes too small to use |
| Where it happens | Fixed partitions; the last page in paging | Variable partitions; segmentation |
| Cure | Smaller blocks or pages | Compaction (moving processes together), or paging |

### Formulas
- Internal fragmentation of one block = block size − space actually used.
- In paging, a process of S bytes needs ⌈S / P⌉ frames for page size P; only its last page wastes space, at most P − 1 bytes and on average P / 2.
- 50-percent rule (first fit): with N allocated blocks, about N / 2 more blocks are lost to fragmentation, so about one-third of memory can be unusable.

**Example.** A 72,766-byte process with 2,048-byte pages: 72,766 = 35 × 2,048 + 1,086, so it needs 36 frames and the last frame wastes 2,048 − 1,086 = 962 bytes.

## 3. Paging
Paging cuts the logical address space into equal pages and RAM into frames of the same size. Any page can sit in any frame, so there is no external fragmentation. The page table records which frame holds each page.

![Paging · logical address split, page-table lookup, physical address](notes/os-memory/img-002.png)

Only the high bits change. The offset d is the position inside the page, and the page and frame are the same size, so d is copied straight across.

Formulas (P = page size in bytes, LA and PA = logical and physical address bits, e = page-table entry size in bytes):

| Quantity | Formula |
|---|---|
| Offset bits d | log₂ P |
| Page-number bits p | LA − d |
| Frame-number bits f | PA − d |
| Number of pages | 2^p = virtual address space ÷ P |
| Number of frames | 2^f = physical memory ÷ P |
| Page-table size | 2^p × e |
| Bits an entry needs | f + valid, dirty, reference and protection bits, rounded up to whole bytes |
| Physical address | f × P + d |

**Example 1: sizes.** LA = 32, PA = 30, P = 4 KB, e = 4 B. Then d = 12, p = 20, f = 18. The page table has 2^20 entries × 4 B = 4 MB. Each entry needs 18 bits for the frame, so 4 bytes leaves 14 bits for status bits.

**Example 2: translation.** P = 1 KB and the logical address is 2,500. Page = ⌊2500 / 1024⌋ = 2, offset = 2500 − 2048 = 452. If page 2 is in frame 7, the physical address is 7 × 1024 + 452 = 7,620.

**Traps.** Count the page-table entries from the logical address size, not the physical one. "Bytes" vs "words": if memory is word-addressable, P must be in words. K, M and G here are powers of 2 (1 KB = 2^10 bytes).

## 4. Multilevel and inverted page tables
A single-level table for a 32-bit address space is 4 MB per process, even if the process uses a few pages. Multilevel paging pages the page table itself: each level is one page of entries, and a level's table is created only for the parts of the address space in use.

![Two-level paging · outer index, inner index, offset](notes/os-memory/img-003.png)

Each level is indexed by its own slice of the page number; the last level gives the frame.

Formulas (P = page size, e = entry size, LA = logical address bits):

| Quantity | Formula |
|---|---|
| Entries in one page of page table | P / e = 2^k |
| Index bits per level | k = log₂(P / e) |
| Number of levels | ⌈(LA − log₂ P) / k⌉ |
| Bits for the outermost level | whatever is left: (LA − log₂ P) − (levels − 1) × k |
| Memory accesses per translation, no TLB | levels + 1 (one per level, one for the data) |

**Example 1: levels.** LA = 48, P = 4 KB, e = 8 B. A page holds 4096 / 8 = 512 = 2^9 entries, so k = 9. Page-number bits = 48 − 12 = 36, and 36 / 9 = 4 levels.

**Example 2: uneven split.** LA = 46, P = 4 KB, e = 4 B. Then k = 10 and page-number bits = 34, so ⌈34 / 10⌉ = 4 levels: three inner levels of 10 bits and an outermost level of only 4 bits (16 entries).

**Example 3: memory saved.** LA = 32, P = 4 KB, e = 4 B, and a process uses 4 MB of code at the bottom of its space and 4 MB of stack at the top. One inner table (1024 entries × 4 KB pages) covers 4 MB, so it needs the outer table plus 2 inner tables: 3 × 4 KB = 12 KB, against 4 MB for a single-level table.

**Inverted page table.** One entry per frame, holding (process id, page number), shared by the whole system. Size = number of frames × entry size. It saves memory but a lookup must search for the (process, page) pair, so it is paired with a hash table. Example: 32-bit physical addresses and 4 KB pages give 2^20 frames; with 8-byte entries the table is 8 MB for the whole system.

**Traps.** The outermost level is often only partly used (Example 2). Without a TLB, every extra level costs one more memory access.

## 5. TLB and effective access time
Without help, paging doubles the cost of every memory reference: one access for the page-table entry and one for the data, more with multilevel tables. The TLB (translation lookaside buffer) is a small associative cache of recent page-table entries that removes most of those extra accesses.

![TLB lookup · hit path, miss path and the EAT formula](notes/os-memory/img-004.png)

| Case | Effective access time |
|---|---|
| No TLB, n-level table | (n + 1) × m |
| TLB searched first, single-level table | h(t + m) + (1 − h)(t + 2m) |
| TLB searched first, n-level table | h(t + m) + (1 − h)(t + n·m + m) |
| TLB time ignored or overlapped with the table walk | drop t from both terms |
| TLB reach (memory covered by the TLB) | TLB entries × page size |

**Example 1.** t = 20 ns, m = 100 ns, h = 0.8, single-level table: 0.8 × 120 + 0.2 × 220 = 96 + 44 = 140 ns. Without the TLB it would be 200 ns.

**Example 2: required hit ratio.** t = 10 ns, m = 100 ns, two-level table, target 130 ns: 110h + 310(1 − h) = 130, so 200h = 180 and h = 0.9.

**Example 3: TLB reach.** 64 entries with 4 KB pages cover 64 × 4 KB = 256 KB of memory.

**Traps.**
- Read whether the TLB is searched before memory (t is paid on every reference) or in parallel (t is hidden on a miss).
- Count one memory access per page-table level, plus one for the data.
- A miss ratio may be given instead of a hit ratio.
- On a context switch the TLB is flushed, unless entries carry an address-space id.

## 6. Segmentation and segmented paging
Segmentation splits a program into variable-sized logical units (code, data, stack, a library), each with its own base and limit. Protection and sharing work per segment, which matches how programmers think, but segments are of different sizes, so external fragmentation returns.

![Segmentation · limit check and base addition for address (2, 53)](notes/os-memory/img-005.png)

With the same table, (0, 1222) traps: 1222 ≥ the limit of 1000.

- Physical address = base[s] + d, valid only if d < limit[s].
- Segment-table size = number of segments × entry size.

**Segmented paging.** Each segment is itself paged, so the logical address is (s, p, d). The segment-table entry points to that segment's page table, and the page table gives the frame. External fragmentation disappears; only the last page of each segment wastes space.

**Example.** 32-bit logical address, at most 16 segments, 4 KB pages: s = 4 bits, d = 12 bits, so p = 32 − 4 − 12 = 16 bits, and each segment can have up to 2^16 pages (256 MB).

| | Paging | Segmentation |
|---|---|---|
| Unit size | Fixed (page) | Variable (segment) |
| Seen by programmer | No | Yes |
| Fragmentation | Internal only | External |
| Address | (p, d) | (s, d), with a limit check |

## 7. Virtual memory and demand paging
Virtual memory lets a process run with only part of it in RAM. With demand paging, a page is loaded only when it is first used; each page-table entry has a valid bit that says whether the page is in memory. It works because programs show locality: over any short stretch of time they use a small set of pages.

![Page-fault handling · 7 steps, with the EAT formula](notes/os-memory/img-006.png)

A memory access takes nanoseconds and a fault takes milliseconds, so even a tiny fault rate p dominates the effective access time.

Formulas (m = memory access time, s = page-fault service time, p = page-fault rate):

| Quantity | Formula |
|---|---|
| Effective access time | (1 − p) × m + p × s |
| Service time when a fraction d of victims are dirty | s = s_clean + d × (time to write a page) |
| Largest p for a target EAT T | p ≤ (T − m) / (s − m) |

**Example 1: one fault in a thousand.** m = 200 ns, s = 8 ms = 8,000,000 ns, p = 0.001. EAT = 0.999 × 200 + 0.001 × 8,000,000 = 199.8 + 8,000 ≈ 8,200 ns, about 40 times slower than with no faults.

**Example 2: rate needed for a 10% slowdown.** Same m and s, target 220 ns: p ≤ 20 / 7,999,800 ≈ 2.5 × 10⁻⁶, about one fault per 400,000 accesses.

**Example 3: dirty victims.** m = 100 ns; a fault takes 8 ms if the victim is clean and 20 ms if it is dirty; 70% of victims are dirty; p = 10⁻⁶. Average s = 0.3 × 8 + 0.7 × 20 = 16.4 ms, so EAT ≈ 100 + 10⁻⁶ × 16,400,000 = 116.4 ns.

**Traps.** Convert ms to ns before adding. Check whether s already includes the memory access after the fault. When a question combines a TLB with page faults, draw the probability tree (TLB hit, TLB miss with page present, TLB miss with fault) and add the cost of each branch.

## 8. Page replacement
When a fault occurs and no frame is free, the OS must evict a victim page. The algorithm decides which one.

| Algorithm | Evicts | Notes |
|---|---|---|
| FIFO | The page loaded earliest | Simple; can show Belady's anomaly |
| Optimal (OPT) | The page whose next use is furthest in the future | Fewest faults possible; needs the future, so it is a benchmark |
| LRU | The page whose last use is longest ago | Close to optimal in practice; needs a timestamp or stack |
| Second chance (clock) | FIFO, but skips a page whose reference bit is 1 (clearing it) | Cheap approximation of LRU |
| LFU / MFU | Least / most frequently used | Rarely asked |

![Page replacement trace · reference string 2 4 2 3 5 2 4 1 3 4 2 4, 3 frames](notes/os-memory/img-007.png)

**How to trace by hand:** write the reference string across the top, one column per reference. On a fault, cross out the victim: for FIFO the oldest load, for LRU the page whose last use lies furthest left, for optimal the page whose next use lies furthest right (or never).

**Belady's anomaly.** With FIFO, adding frames can increase faults. Reference string 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5: FIFO causes 9 faults with 3 frames but 10 with 4 frames. LRU and optimal are stack algorithms (the pages held with n frames are always a subset of those held with n + 1), so they never show it.

### Formulas and quick checks
- Faults ≥ number of distinct pages in the string (the first reference to each page always faults, frames starting empty).
- With at least as many frames as distinct pages, faults = number of distinct pages.
- Hit ratio = 1 − faults / references.
- Optimal ≤ LRU for any string and frame count; FIFO can be better or worse than LRU.

**Example: access order matters.** int A[100][100] is stored row by row and one page holds exactly one row (100 ints). With a single frame, reading row by row causes 100 faults; reading column by column faults on every access, 10,000 times.

## 9. Frame allocation, thrashing and working set
**Allocating frames.** With m frames and n processes:
- Equal allocation: m / n frames each.
- Proportional allocation: process i of size sᵢ gets aᵢ = (sᵢ / S) × m frames, where S = Σ sᵢ.
- Example: 62 frames, processes of 10 and 127 pages: 10/137 × 62 ≈ 4 frames and 127/137 × 62 ≈ 57 frames.
- Minimum frames per process is fixed by the instruction set: enough for every page one instruction can touch.
- Global replacement takes a victim from any process; local only from the faulting process's own frames.

**Thrashing.** If a process has fewer frames than the pages it is actively using, it faults again and again and spends more time paging than running. CPU utilisation drops, the OS sees an idle CPU and admits more processes, and things get worse. The fix is to give each process enough frames for its current locality, or to suspend processes.

![Working set · 16 references, window Δ = 5, at t = 5 and t = 12](notes/os-memory/img-008.png)

**Working-set model.** WS(t, Δ) = the distinct pages referenced in the last Δ references. WSSᵢ is its size for process i, and total demand D = Σ WSSᵢ. If D > m, thrashing is coming: suspend a process. Δ too small misses the locality; Δ too large spans several localities.

**Page-fault frequency (PFF).** Set an upper and a lower bound on each process's fault rate: above the upper bound, give it a frame; below the lower bound, take one away.

## 10. One-page formula sheet
P = page size, e = page-table entry size, LA / PA = logical / physical address bits, m = memory access time, t = TLB lookup time, h = TLB hit ratio, n = page-table levels, p = page-fault rate, s = fault service time.

| Topic | Formula |
|---|---|
| Offset bits | d = log₂ P |
| Page / frame number bits | p = LA − d; f = PA − d |
| Pages, frames | 2^(LA − d); 2^(PA − d) |
| Single-level page table | 2^(LA − d) × e |
| Entries per page-table page | P / e = 2^k |
| Levels | ⌈(LA − d) / k⌉ |
| Inverted page table | number of frames × entry size |
| Physical address (paging) | frame × P + d |
| Physical address (segmentation) | base + d, if d < limit |
| Internal fragmentation (paging) | at most P − 1 bytes, on average P / 2 per process |
| No TLB | EAT = (n + 1) × m |
| With TLB, searched first | EAT = h(t + m) + (1 − h)(t + n·m + m) |
| TLB reach | entries × P |
| With page faults | EAT = (1 − p) × m + p × s |
| Dirty victims (fraction d) | s = s_clean + d × write time |
| Largest fault rate for target T | p ≤ (T − m) / (s − m) |
| Proportional allocation | aᵢ = (sᵢ / Σ s) × frames |
| Minimum faults, empty frames | number of distinct pages referenced |
| Thrashing test | Σ WSSᵢ > available frames |

Units: 1 KB = 2^10 bytes, 1 MB = 2^20, 1 GB = 2^30; 1 ms = 10^6 ns.

## 11. GATE traps and past-paper practice
Patterns from the official 2024–26 papers. Try these after reading the matching section.

| Pattern | Section | Official questions |
|---|---|---|
| Page-table size, address bits | 3, 4 | 2024 Set 1 Q62; 2024 Set 2 Q64; 2025 Set 1 Q14 |
| What the MMU and OS each do | 1, 7 | 2024 Set 2 Q24 |
| Page replacement on a reference string | 8 | 2025 Set 2 Q47 |
| A variant of optimal replacement | 8 | 2025 Set 1 Q54 |

For more, open **PYQ Explorer** and filter by Operating Systems → Memory Management.

### Traps that cost marks
- Counting page-table entries from the physical address instead of the logical one.
- Forgetting that K, M and G are powers of 2, or mixing bytes and words.
- Charging one memory access on a TLB miss when the table has 2 or more levels.
- Paying the TLB time on a miss when the question says lookup is parallel, or forgetting it when lookup is sequential.
- Adding ms to ns without converting.
- In replacement traces: forgetting that frames start empty (the first fills are faults), or updating LRU recency only on faults instead of on every reference.
- Assuming more frames always means fewer faults; with FIFO it need not.

### Check yourself before moving on
You are done with this topic when you can, without notes:
1. Split any address into page number and offset, and size a single-level and a multilevel page table.
2. Write the TLB effective-access-time formula for n levels and solve it for h.
3. Trace FIFO, LRU and optimal on a 12-reference string in under 4 minutes each.
4. Compute effective access time with page faults, with and without dirty victims.
5. Say why Belady's anomaly cannot happen with LRU.
