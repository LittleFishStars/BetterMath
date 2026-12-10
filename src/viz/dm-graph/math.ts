/** 图的基本概念 · 纯数学 */
export interface Graph {
  n: number;
  edges: ReadonlyArray<readonly [number, number]>;
}

/** 每个顶点的度 */
export function degrees(g: Graph): number[] {
  const d = new Array<number>(g.n).fill(0);
  g.edges.forEach(([u, v]) => {
    d[u] += 1;
    d[v] += 1;
  });
  return d;
}

/** 度数之和（握手定理：恒等于 2|E|） */
export function handshaking(g: Graph): number {
  return degrees(g).reduce((s, d) => s + d, 0);
}

/** 奇度顶点：个数必为偶数 */
export function oddVertices(g: Graph): number[] {
  return degrees(g)
    .map((d, i) => ({ d, i }))
    .filter(({ d }) => d % 2 === 1)
    .map(({ i }) => i);
}

export function connectedComponents(g: Graph): number[][] {
  const adj: number[][] = Array.from({ length: g.n }, () => []);
  g.edges.forEach(([u, v]) => {
    adj[u].push(v);
    adj[v].push(u);
  });
  const seen = new Set<number>();
  const comps: number[][] = [];
  for (let i = 0; i < g.n; i += 1) {
    if (seen.has(i)) continue;
    const queue = [i];
    seen.add(i);
    const comp: number[] = [];
    while (queue.length) {
      const u = queue.pop()!;
      comp.push(u);
      adj[u].forEach((v) => {
        if (!seen.has(v)) {
          seen.add(v);
          queue.push(v);
        }
      });
    }
    comps.push(comp);
  }
  return comps;
}

/** 前 k 条边参与时的「部分度」—— 用来演示「一条边贡献两个度」 */
export function partialDegrees(g: Graph, k: number): number[] {
  return degrees({ n: g.n, edges: g.edges.slice(0, Math.max(0, Math.min(k, g.edges.length))) });
}

/** 样例：一个三角形 + 一条链，6 点 5 边，两个奇度点 */
export const SAMPLE: Graph = {
  n: 6,
  edges: [
    [0, 1],
    [1, 2],
    [2, 0],
    [3, 4],
    [4, 5],
  ],
};
