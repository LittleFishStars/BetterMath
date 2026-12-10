/** 树与最小生成树 · 纯数学（不含 DOM） */

export interface Edge {
  u: number;
  v: number;
  w: number;
}

export function kruskal(n: number, edges: readonly Edge[]): Edge[] {
  const sorted = [...edges].sort((a, b) => a.w - b.w);
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const out: Edge[] = [];
  for (const e of sorted) {
    const a = find(e.u);
    const b = find(e.v);
    if (a !== b) {
      parent[a] = b;
      out.push(e);
    }
  }
  return out;
}

export function totalWeight(edges: readonly Edge[]): number {
  return edges.reduce((s, e) => s + e.w, 0);
}

export interface KruskalStep extends Edge {
  /** 这一步收下还是丢掉 */
  accept: boolean;
  /** 丢掉的理由：两端已经连在一起了 */
  reason?: 'cycle';
}

/**
 * 把 Kruskal 的每一步都记下来 —— 动画要按「第几步」逐帧显示，
 * 只给出最终结果就没法演「为什么这条边被丢掉」。
 */
export function kruskalTrace(n: number, edges: readonly Edge[]): KruskalStep[] {
  const sorted = [...edges].sort((a, b) => a.w - b.w);
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  return sorted.map((e) => {
    const a = find(e.u);
    const b = find(e.v);
    if (a === b) return { ...e, accept: false, reason: 'cycle' };
    parent[a] = b;
    return { ...e, accept: true };
  });
}

export const SAMPLE: readonly Edge[] = [
  { u: 0, v: 1, w: 2 },
  { u: 0, v: 2, w: 3 },
  { u: 1, v: 2, w: 1 },
  { u: 1, v: 3, w: 4 },
  { u: 2, v: 3, w: 5 },
  { u: 3, v: 4, w: 2 },
];

/** 五个顶点的位置（只为好看） */
export const POS: ReadonlyArray<readonly [number, number]> = [
  [1.3, 3.5],
  [1.3, 1.0],
  [3.5, 1.5],
  [5.7, 3.5],
  [5.7, 1.0],
];
