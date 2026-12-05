/**
 * 图着色与平面图（纯数学，不碰 DOM）
 *
 * 图的着色：给每个顶点染一种颜色，相邻顶点不同色。
 * 色数 $\chi(G)$ 是「够用的最少颜色数」。
 *
 * 贪心着色：按某个顶点顺序逐个取「不与已染邻居冲突的最小颜色」。
 * 它给出的颜色数一般 $\ge \chi(G)$；但上界 $\chi(G)\le \Delta+1$（$\Delta$ 是最大度）。
 *
 * 平面图：能画在平面上、边不相交的图。平面简单图的边数上界：
 *   $n\ge3$ 时 $m\le 3n-6$；二部平面图 $m\le 2n-4$。
 * 由此 $K_5$（$n=5,m=10>9$）与 $K_{3,3}$（$n=6,m=9>8$）都不是平面图。
 */

export interface Graph {
  /** 顶点名 */
  vertices: readonly string[];
  /** 邻接表 */
  adj: Readonly<Record<string, readonly string[]>>;
}

/** 贪心着色：按给定顺序，每个点取可用的最小颜色（颜色从 1 开始） */
export function greedyColoring(graph: Graph, order: readonly string[]): Map<string, number> {
  const color = new Map<string, number>();
  for (const v of order) {
    const used = new Set<number>();
    for (const u of graph.adj[v] ?? []) {
      if (color.has(u)) used.add(color.get(u) as number);
    }
    let c = 1;
    while (used.has(c)) c += 1;
    color.set(v, c);
  }
  return color;
}

/** 贪心用到的颜色数 */
export function greedyColorCount(graph: Graph, order: readonly string[]): number {
  const color = greedyColoring(graph, order);
  return Math.max(0, ...color.values());
}

/** 最大度 $\Delta$ */
export function maxDegree(graph: Graph): number {
  let max = 0;
  for (const v of graph.vertices) max = Math.max(max, (graph.adj[v]?.length ?? 0));
  return max;
}

/**
 * 精确色数 $\chi(G)$：从 1 开始尝试，找到第一个可行的 k。
 *
 * 图很小（≤ 8 个顶点），直接回溯；这是「够用的最少颜色」的严格定义。
 */
export function chromaticNumber(graph: Graph): number {
  const n = graph.vertices.length;
  if (n === 0) return 0;
  const adj = graph.adj;
  for (let k = 1; k <= n; k += 1) {
    const assign = new Map<string, number>();
    const order = [...graph.vertices];
    const dfs = (index: number): boolean => {
      if (index === order.length) return true;
      const v = order[index];
      const used = new Set<number>();
      for (const u of adj[v] ?? []) {
        if (assign.has(u)) used.add(assign.get(u) as number);
      }
      for (let c = 1; c <= k; c += 1) {
        if (used.has(c)) continue;
        assign.set(v, c);
        if (dfs(index + 1)) return true;
        assign.delete(v);
      }
      return false;
    };
    if (dfs(0)) return k;
  }
  return n;
}

/** 顶点数与边数 */
export function edgeCount(graph: Graph): number {
  let total = 0;
  for (const v of graph.vertices) total += graph.adj[v]?.length ?? 0;
  return total / 2;
}

/** 是否二部图（等价于色数 ≤ 2，且可用交替染色判定） */
export function isBipartite(graph: Graph): boolean {
  const color = new Map<string, number>();
  for (const start of graph.vertices) {
    if (color.has(start)) continue;
    color.set(start, 0);
    const queue = [start];
    while (queue.length > 0) {
      const v = queue.shift() as string;
      for (const u of graph.adj[v] ?? []) {
        if (!color.has(u)) {
          color.set(u, 1 - (color.get(v) as number));
          queue.push(u);
        } else if (color.get(u) === color.get(v)) {
          return false;
        }
      }
    }
  }
  return true;
}

/**
 * 平面图边数上界（$n\ge 3$）：
 * 一般图 $3n-6$，二部图 $2n-4$。
 *
 * 返回上界与「边数是否超过它」。
 */
export function planarEdgeBound(graph: Graph): { bound: number; exceeds: boolean } {
  const n = graph.vertices.length;
  const m = edgeCount(graph);
  if (n < 3) return { bound: Math.max(0, m), exceeds: false };
  const bound = isBipartite(graph) ? 2 * n - 4 : 3 * n - 6;
  return { bound, exceeds: m > bound };
}

/* ── 演示用图 ── */

/**
 * $C_5$：5 个顶点首尾相接的奇圈。$\chi(C_5)=3$。
 * 贪心按 $v_1..v_5$ 顺序会用 3 色；偶圈只需要 2 色，奇圈必须 3 色。
 */
export const GRAPH_C5: Graph = {
  vertices: ['1', '2', '3', '4', '5'],
  adj: {
    '1': ['2', '5'],
    '2': ['1', '3'],
    '3': ['2', '4'],
    '4': ['3', '5'],
    '5': ['4', '1'],
  },
};

/** $C_4$：4 个顶点的偶圈，$\chi=2$，是二部图。 */
export const GRAPH_C4: Graph = {
  vertices: ['1', '2', '3', '4'],
  adj: {
    '1': ['2', '4'],
    '2': ['1', '3'],
    '3': ['2', '4'],
    '4': ['3', '1'],
  },
};

/** $K_5$：5 个顶点两两相连。$\chi(K_5)=5$，$m=10>3n-6=9$，非平面。 */
export const GRAPH_K5: Graph = {
  vertices: ['1', '2', '3', '4', '5'],
  adj: {
    '1': ['2', '3', '4', '5'],
    '2': ['1', '3', '4', '5'],
    '3': ['1', '2', '4', '5'],
    '4': ['1', '2', '3', '5'],
    '5': ['1', '2', '3', '4'],
  },
};

/** $K_{3,3}$：二部完全图，左右各 3 个点。$\chi=2$，$m=9>2n-4=8$，非平面。 */
export const GRAPH_K33: Graph = {
  vertices: ['a1', 'a2', 'a3', 'b1', 'b2', 'b3'],
  adj: {
    a1: ['b1', 'b2', 'b3'],
    a2: ['b1', 'b2', 'b3'],
    a3: ['b1', 'b2', 'b3'],
    b1: ['a1', 'a2', 'a3'],
    b2: ['a1', 'a2', 'a3'],
    b3: ['a1', 'a2', 'a3'],
  },
};

/** 圆周上均匀摆放的顶点坐标（供绘制） */
export function circularPositions(
  count: number,
  cx: number,
  cy: number,
  radius: number,
): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / count;
    out.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
  }
  return out;
}
