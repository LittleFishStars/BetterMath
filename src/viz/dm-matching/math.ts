/**
 * 匹配与 Hall 定理（纯数学，不碰 DOM）
 *
 * 二部图 $G=(L\cup R, E)$。左部点集 $L$，右部点集 $R$。
 * $S\subseteq L$ 的邻居集 $N(S)=\{r\in R:\exists\,s\in S,\ (s,r)\in E\}$。
 *
 * Hall 定理（存在完美匹配，即左右都配满的匹配）：
 *   $\exists$ 完美匹配 $\iff \forall S\subseteq L,\ |N(S)|\ge|S|$
 *
 * 本文件提供二部图数据、邻居集、完美匹配的存在性判定，
 * 以及「按最大匹配贪心推进」的步骤（供动画演示）。
 */

/** 一个点在左部还是右部 */
export type Side = 'L' | 'R';

/** 二部图：左部点、右部点、以及邻接关系（只存左 → 右，避免重复） */
export interface BipartiteGraph {
  left: readonly string[];
  right: readonly string[];
  /** 邻接表：左部点 → 它连到的右部点集合 */
  edges: Readonly<Record<string, readonly string[]>>;
}

/** 邻居集 N(S)：S 中所有左部点的右部邻居去重 */
export function neighborhood(graph: BipartiteGraph, subset: readonly string[]): string[] {
  const out = new Set<string>();
  for (const node of subset) {
    for (const neighbor of graph.edges[node] ?? []) out.add(neighbor);
  }
  return [...out].sort();
}

/** 枚举左部的所有子集（含空集）。返回 [子集]，空集在首位 */
export function leftSubsets(graph: BipartiteGraph): string[][] {
  const left = graph.left;
  const total = 1 << left.length;
  const out: string[][] = [[]];
  for (let mask = 1; mask < total; mask += 1) {
    const subset: string[] = [];
    for (let i = 0; i < left.length; i += 1) {
      if (mask & (1 << i)) subset.push(left[i]);
    }
    out.push(subset);
  }
  return out;
}

/**
 * Hall 条件：对所有 $S\subseteq L$，$|N(S)|\ge |S|$。
 *
 * 返回第一个不满足的子集（反例），全部满足时返回 null。
 */
export function hallViolation(graph: BipartiteGraph): string[] | null {
  for (const subset of leftSubsets(graph)) {
    if (subset.length === 0) continue;
    const neighbors = neighborhood(graph, subset);
    if (neighbors.length < subset.length) return subset;
  }
  return null;
}

/** 是否存在完美匹配（|L| = |R| 时才可能） */
export function hasPerfectMatching(graph: BipartiteGraph): boolean {
  if (graph.left.length !== graph.right.length) return false;
  return hallViolation(graph) === null;
}

/** 从左部某个点出发，沿未匹配边做一条增广路的 DFS，返回找到的匹配边序列 */
export function augmentPath(
  graph: BipartiteGraph,
  matchRight: Map<string, string>,
  matchLeft: Map<string, string>,
  start: string,
  visited: Set<string>,
): Array<[string, string]> | null {
  if (visited.has(start)) return null;
  visited.add(start);
  for (const right of graph.edges[start] ?? []) {
    const owner = matchRight.get(right);
    if (owner === undefined) {
      return [[start, right]];
    }
    const tail = augmentPath(graph, matchRight, matchLeft, owner, visited);
    if (tail) return [[start, right], ...tail];
  }
  return null;
}

/**
 * 逐条增广的匹配过程。
 *
 * 每一步给一个匹配边，供动画一帧一帧地画。
 * 返回每一步之后「已匹配的左部点」列表。
 */
export function matchingSteps(graph: BipartiteGraph): Array<{
  step: number;
  edge: [string, string];
  matchedLeft: string[];
}> {
  const matchRight = new Map<string, string>();
  const matchLeft = new Map<string, string>();
  const steps: Array<{ step: number; edge: [string, string]; matchedLeft: string[] }> = [];

  const left = [...graph.left];
  for (const start of left) {
    const visited = new Set<string>();
    const path = augmentPath(graph, matchRight, matchLeft, start, visited);
    if (!path) continue;
    // 增广路：翻转路径上的匹配状态
    for (let i = 0; i < path.length; i += 1) {
      const [l, r] = path[i];
      if (i % 2 === 0) {
        matchRight.set(r, l);
        matchLeft.set(l, r);
      } else {
        matchRight.delete(r);
        matchLeft.delete(l);
      }
    }
    steps.push({
      step: steps.length + 1,
      edge: path[0],
      matchedLeft: [...matchLeft.keys()].sort(),
    });
  }

  return steps;
}

/** 匹配规模：已配对的左部点数 */
export function matchingSize(matchedLeft: readonly string[]): number {
  return matchedLeft.length;
}

/* ── 两个演示用图 ── */

/**
 * 图 A：存在完美匹配。
 * $L=\{a,b,c\}$，$R=\{1,2,3\}$，
 * $a\to\{1,2\}$、$b\to\{2,3\}$、$c\to\{3\}$。
 * Hall 条件全部满足：单点邻居数 ≥ 1，双点最小邻居数为 2，三点邻居数 3。
 */
export const GRAPH_A: BipartiteGraph = {
  left: ['a', 'b', 'c'],
  right: ['1', '2', '3'],
  edges: {
    a: ['1', '2'],
    b: ['2', '3'],
    c: ['3'],
  },
};

/**
 * 图 B：不满足 Hall 条件，无完美匹配。
 * $L=\{a,b,c\}$，$R=\{1,2,3\}$，
 * $a\to\{1,2\}$、$b\to\{1,2\}$、$c\to\{1\}$。
 * 反例 $S=\{a,b,c\}$：$N(S)=\{1,2\}$，$|N(S)|=2<3=|S|$。
 */
export const GRAPH_B: BipartiteGraph = {
  left: ['a', 'b', 'c'],
  right: ['1', '2', '3'],
  edges: {
    a: ['1', '2'],
    b: ['1', '2'],
    c: ['1'],
  },
};
