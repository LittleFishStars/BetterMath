/**
 * 偏序与等价关系 —— 纯数学
 *
 * 全部是定义与判定的纯计算，不碰 DOM、不碰样式。
 */

export interface PosetElement {
  /** 元素名，画在 Hasse 图的圆圈里 */
  name: string;
  /** 层号，0 在最底下；同层元素之间不画覆盖关系 */
  layer: number;
  /** 水平位置 0..1，同层按它排布 */
  x: number;
}

export interface PosetEdge {
  /** 从低层指向高层的覆盖关系 */
  from: number;
  to: number;
}

/**
 * 一个偏序集：元素（带层号与水平位置）+ 覆盖关系。
 *
 * 层号决定 Hasse 图里竖直方向的位置，同层元素之间没有覆盖关系。
 */
export interface Poset {
  elements: readonly PosetElement[];
  covers: readonly PosetEdge[];
}

/**
 * 集合 {1, 2, 3, 4, 6, 12} 按「整除」构成的偏序集。
 *
 *   1 | 2 | 4 | 12
 *   1 | 3 | 6 | 12
 *
 * 覆盖关系（cover）只连「直接相邻、中间没有其它元素」的对，
 * 所以 1 到 12 不连边，1 到 4 也不连边（中间隔着 2）。
 *
 * 这个例子有唯一的最大元 12，极大元也只有一个 —— 用来对照下一个例子。
 */
export const DIVISIBILITY: Poset = {
  elements: [
    { name: '1', layer: 0, x: 0.5 },
    { name: '2', layer: 1, x: 0.26 },
    { name: '3', layer: 1, x: 0.74 },
    { name: '4', layer: 2, x: 0.14 },
    { name: '6', layer: 2, x: 0.5 },
    { name: '12', layer: 3, x: 0.5 },
  ],
  covers: [
    { from: 0, to: 1 },
    { from: 0, to: 2 },
    { from: 1, to: 3 },
    { from: 2, to: 4 },
    { from: 1, to: 4 },
    { from: 3, to: 5 },
    { from: 4, to: 5 },
  ],
};

/**
 * 集合 {1, 2, 3, 4, 6} 按「整除」构成的偏序集。
 *
 *   1 | 2 | 4
 *   1 | 3 | 6
 *
 * 4 和 6 互不整除，所以两者都是极大元，但**没有最大元** ——
 * 这正是「极大元可以有多个，最大元至多一个」的对照例子。
 */
export const DIVISIBILITY_SMALL: Poset = {
  elements: [
    { name: '1', layer: 0, x: 0.5 },
    { name: '2', layer: 1, x: 0.3 },
    { name: '3', layer: 1, x: 0.7 },
    { name: '4', layer: 2, x: 0.28 },
    { name: '6', layer: 2, x: 0.72 },
  ],
  covers: [
    { from: 0, to: 1 },
    { from: 0, to: 2 },
    { from: 1, to: 3 },
    { from: 1, to: 4 },
    { from: 2, to: 4 },
  ],
};

/** 由覆盖关系推出的全部偏序对（含自身），即 ≤ 关系 */
export function closure(edges: readonly PosetEdge[], size: number): Set<string> {
  const adj: number[][] = Array.from({ length: size }, () => []);
  for (const edge of edges) adj[edge.from].push(edge.to);

  const reach: boolean[][] = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false),
  );
  for (let i = 0; i < size; i += 1) {
    const seen = new Set<number>([i]);
    const queue = [i];
    while (queue.length > 0) {
      const cur = queue.shift() as number;
      for (const next of adj[cur]) {
        if (!seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    for (const j of seen) reach[i][j] = true;
  }

  const pairs = new Set<string>();
  for (let i = 0; i < size; i += 1) {
    for (let j = 0; j < size; j += 1) {
      if (reach[i][j]) pairs.add(`${i}->${j}`);
    }
  }
  return pairs;
}

/**
 * 校验三条性质是否成立。
 *
 * 自反：a ≤ a；反对称：a ≤ b 且 b ≤ a 蕴含 a = b；传递：a ≤ b 且 b ≤ c 蕴含 a ≤ c。
 */
export interface OrderCheck {
  reflexive: boolean;
  antisymmetric: boolean;
  transitive: boolean;
}

export function checkOrder(pairs: ReadonlySet<string>, size: number): OrderCheck {
  const has = (i: number, j: number): boolean => pairs.has(`${i}->${j}`);

  let reflexive = true;
  for (let i = 0; i < size; i += 1) if (!has(i, i)) reflexive = false;

  let antisymmetric = true;
  for (let i = 0; i < size && antisymmetric; i += 1) {
    for (let j = i + 1; j < size; j += 1) {
      if (has(i, j) && has(j, i)) antisymmetric = false;
    }
  }

  let transitive = true;
  for (let i = 0; i < size && transitive; i += 1) {
    for (let j = 0; j < size && transitive; j += 1) {
      if (!has(i, j)) continue;
      for (let k = 0; k < size; k += 1) {
        if (has(j, k) && !has(i, k)) {
          transitive = false;
          break;
        }
      }
    }
  }

  return { reflexive, antisymmetric, transitive };
}

/**
 * 极大元：没有比它更大的元素（上方没有元素）。
 * 最大元：比集合里**所有**元素都大（上方没有元素，且下方连通所有元素）。
 *
 * 两者不一定相同：极大元可以有多个，最大元至多一个。
 */
export interface Extrema {
  /** 极大元的下标 */
  maximal: number[];
  /** 最大元的下标（没有则为 -1） */
  maximum: number;
}

export function extrema(pairs: ReadonlySet<string>, size: number): Extrema {
  const has = (i: number, j: number): boolean => pairs.has(`${i}->${j}`);

  const maximal: number[] = [];
  for (let i = 0; i < size; i += 1) {
    let above = false;
    for (let j = 0; j < size; j += 1) {
      if (j !== i && has(i, j)) {
        above = true;
        break;
      }
    }
    if (!above) maximal.push(i);
  }

  let maximum = -1;
  for (const i of maximal) {
    let coversAll = true;
    for (let j = 0; j < size; j += 1) {
      if (j !== i && !has(j, i)) {
        coversAll = false;
        break;
      }
    }
    if (coversAll) {
      maximum = i;
      break;
    }
  }

  return { maximal, maximum };
}

/** 等价类：把等价关系切成的等价类（用并查集） */
export function equivalenceClasses(size: number, rel: (a: number, b: number) => boolean): number[][] {
  const parent = Array.from({ length: size }, (_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const union = (a: number, b: number): void => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  for (let a = 0; a < size; a += 1) {
    for (let b = a; b < size; b += 1) {
      if (rel(a, b)) union(a, b);
    }
  }

  const groups = new Map<number, number[]>();
  for (let i = 0; i < size; i += 1) {
    const root = find(i);
    const list = groups.get(root) ?? [];
    list.push(i);
    groups.set(root, list);
  }
  return [...groups.values()].sort((a, b) => a[0] - b[0]);
}

/** 模 3 同余关系：把 0..n-1 分成三个等价类 */
export function mod3Classes(n: number): number[][] {
  return equivalenceClasses(n, (a, b) => ((a - b) % 3 + 3) % 3 === 0);
}
