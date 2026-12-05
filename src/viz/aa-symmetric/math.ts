/**
 * 置换群与交错群（纯数学，不碰 DOM）
 *
 * 置换用 1-based 数组表示：p[i-1] 是 i 的像。
 */

export type Perm = readonly number[];

/** 复合：先做 q，再做 p */
export function compose(p: Perm, q: Perm): number[] {
  return q.map((v) => p[v - 1] ?? v);
}

/** 不相交轮换分解，不动点省略 */
export function toCycles(p: Perm): number[][] {
  const seen = new Set<number>();
  const out: number[][] = [];
  for (let i = 1; i <= p.length; i += 1) {
    if (seen.has(i)) continue;
    const cycle: number[] = [];
    let cur = i;
    while (!seen.has(cur)) {
      seen.add(cur);
      cycle.push(cur);
      cur = p[cur - 1] ?? cur;
    }
    if (cycle.length > 1) out.push(cycle);
  }
  return out;
}

export function cycleText(cycles: readonly (readonly number[])[]): string {
  if (cycles.length === 0) return 'id';
  return cycles.map((c) => `(${c.join(' ')})`).join('');
}

/** 奇偶性：每个 k-轮换贡献 k−1 个对换 */
export function sign(p: Perm): 1 | -1 {
  const seen = new Set<number>();
  let s: 1 | -1 = 1;
  for (let i = 1; i <= p.length; i += 1) {
    if (seen.has(i)) continue;
    let len = 0;
    let cur = i;
    while (!seen.has(cur)) {
      seen.add(cur);
      len += 1;
      cur = p[cur - 1] ?? cur;
    }
    if (len % 2 === 0) s = s === 1 ? -1 : 1;
  }
  return s;
}

/** 把轮换 (a₁ a₂ … aₖ) 写成 (a₁ aₖ)…(a₁ a₂)，按先右后左作用 */
export function transpositions(p: Perm): number[][] {
  return toCycles(p).flatMap((c) => {
    const a = c[0] ?? 0;
    return c
      .slice(1)
      .reverse()
      .map((b) => [a, b]);
  });
}

/** 另一种拆法：固定末位 aₖ，得到 (aₖ a₂)(aₖ a₁)… 类的对换 */
export function altTranspositions(p: Perm): number[][] {
  return toCycles(p).flatMap((c) => {
    const a = c[c.length - 1] ?? 0;
    return c
      .slice(0, -1)
      .reverse()
      .map((b) => [a, b]);
  });
}

export function transText(ts: readonly (readonly number[])[]): string {
  if (ts.length === 0) return 'id';
  return ts.map((t) => `(${t[0]} ${t[1]})`).join('');
}

/** 全部 n! 个置换，按字典序 */
export function allPerms(n: number): number[][] {
  const out: number[][] = [];
  const cur: number[] = [];
  const used = new Set<number>();
  const walk = (): void => {
    if (cur.length === n) {
      out.push([...cur]);
      return;
    }
    for (let v = 1; v <= n; v += 1) {
      if (used.has(v)) continue;
      used.add(v);
      cur.push(v);
      walk();
      cur.pop();
      used.delete(v);
    }
  };
  walk();
  return out;
}

export function evenPerms(n: number): number[][] {
  return allPerms(n).filter((p) => sign(p) === 1);
}
