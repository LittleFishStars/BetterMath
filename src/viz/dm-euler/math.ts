/** Euler 与 Hamilton 图 · 纯数学（不含 DOM） */

export interface Graph {
  n: number;
  edges: ReadonlyArray<readonly [number, number]>;
  /** 画在哪（只为好看） */
  pos: ReadonlyArray<readonly [number, number]>;
}

export function degrees(n: number, edges: ReadonlyArray<readonly [number, number]>): number[] {
  const d = new Array<number>(n).fill(0);
  edges.forEach(([u, v]) => {
    d[u] += 1;
    d[v] += 1;
  });
  return d;
}

export function oddCount(n: number, edges: ReadonlyArray<readonly [number, number]>): number {
  return degrees(n, edges).filter((d) => d % 2 === 1).length;
}

/** 无向连通图存在欧拉回路 ⟺ 所有顶点度数为偶 */
export function hasEulerCircuit(n: number, edges: ReadonlyArray<readonly [number, number]>): boolean {
  return oddCount(n, edges) === 0;
}

/** 恰有两个奇点 ⇒ 存在欧拉路径（一笔画，但回不到起点） */
export function hasEulerPath(n: number, edges: ReadonlyArray<readonly [number, number]>): boolean {
  const odd = oddCount(n, edges);
  return odd === 0 || odd === 2;
}

/** 两个三角形共用一个顶点：每个点度数为偶，能一笔画回起点 */
export const EVEN_GRAPH: Graph = {
  n: 5,
  edges: [
    [0, 1],
    [1, 2],
    [2, 0],
    [0, 3],
    [3, 4],
    [4, 0],
  ],
  pos: [
    [3.2, 2.2],
    [1.4, 3.4],
    [1.4, 1.0],
    [5.0, 3.4],
    [5.0, 1.0],
  ],
};

/** 三角形加一条尾巴：两个奇点（2 和 4），一笔画从 4 起到 2 止 */
export const ODD_GRAPH: Graph = {
  n: 5,
  edges: [
    [0, 1],
    [1, 2],
    [2, 0],
    [2, 3],
    [3, 4],
  ],
  pos: [
    [2.0, 3.2],
    [2.0, 1.0],
    [4.0, 2.1],
    [5.4, 1.4],
    [6.6, 2.2],
  ],
};

/** 完全图 K₄：四个奇点，怎么走都会剩下边 */
export const ODD4_GRAPH: Graph = {
  n: 4,
  edges: [
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 2],
    [1, 3],
    [2, 3],
  ],
  pos: [
    [1.8, 3.2],
    [1.8, 0.9],
    [5.0, 0.9],
    [5.0, 3.2],
  ],
};

/**
 * 一条「走法」：按顺序经过的边（用边下标），以及每一段的端点。
 * 动画只关心「第几步走到哪条边」，所以走法直接写死，不现场搜。
 */
export interface Trace {
  /** 依次走过的边下标 */
  steps: number[];
  /** 起点 */
  from: number;
  /** 是否走完还回到了起点 */
  closed: boolean;
}

/** 偶度图：一笔画回起点，6 条边全走完 */
export const TRACE_EVEN: Trace = { steps: [0, 1, 2, 3, 4, 5], from: 0, closed: true };

/** 奇度图：从顶点 4 出发，走完 5 条边，停在顶点 2 */
export const TRACE_ODD: Trace = { steps: [4, 3, 2, 0, 1], from: 4, closed: false };

/** K₄：从 0 出发走 5 步就卡住，第 6 条边（2-3）永远走不到 */
export const TRACE_STUCK: Trace = { steps: [0, 3, 1, 2, 4], from: 0, closed: false };
