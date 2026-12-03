/**
 * 间断点的四类模型（纯数学，不碰 DOM）
 *
 * 断点固定在 x = 1：
 *   可去   f(x)=x+1 (x≠1)，f(1)=3
 *   跳跃   f(x)=x (x<1)，f(x)=x+1 (x≥1)
 *   无穷   f(x)=1/(x−1)²
 *   振荡   f(x)=sin(1/(x−1))
 */

export type GapKind = 'removable' | 'jump' | 'infinite' | 'oscillation';

export interface GapInfo {
  kind: GapKind;
  name: string;
  degree: string;
  left: string;
  right: string;
  value: string;
  note: string;
}

export const X0 = 1;

export const GAPS: readonly GapInfo[] = [
  {
    kind: 'removable',
    name: '可去',
    degree: '第一类',
    left: '2',
    right: '2',
    value: '3',
    note: '可去间断 · 第一类：左右极限都是 2，函数值却被改成 3。',
  },
  {
    kind: 'jump',
    name: '跳跃',
    degree: '第一类',
    left: '1',
    right: '2',
    value: '2',
    note: '跳跃间断 · 第一类：左极限 1、右极限 2，跳了 1。',
  },
  {
    kind: 'infinite',
    name: '无穷',
    degree: '第二类',
    left: '＋∞',
    right: '＋∞',
    value: '无定义',
    note: '无穷间断 · 第二类：两侧都冲向 ＋∞，没有有限极限。',
  },
  {
    kind: 'oscillation',
    name: '振荡',
    degree: '第二类',
    left: '不存在',
    right: '不存在',
    value: '无定义',
    note: '振荡间断 · 第二类：正弦在 −1 与 1 之间无限次摆动。',
  },
];

export function gapValue(kind: GapKind, x: number): number | null {
  switch (kind) {
    case 'removable':
      return x === X0 ? 3 : x + 1;
    case 'jump':
      return x < X0 ? x : x + 1;
    case 'infinite':
      return x === X0 ? null : 1 / (x - X0) ** 2;
    case 'oscillation':
      return x === X0 ? null : Math.sin(1 / (x - X0));
  }
}

/** 采样一整段曲线；返回 [x, y]，y 可能是 null（无定义） */
export function sampleGap(kind: GapKind, from: number, to: number, count: number): Array<[number, number | null]> {
  if (kind === 'oscillation') {
    // 越靠近 1 越密：振荡的频率在那里没有上界
    const points: Array<[number, number | null]> = [];
    const uniform = Math.floor(count * 0.45);
    for (let i = 0; i <= uniform; i += 1) {
      const x = from + ((X0 - from) * i) / uniform;
      points.push([x, gapValue(kind, x)]);
    }
    for (let k = 0; k <= 90; k += 1) {
      const d = 0.55 * 0.9 ** k;
      points.push([X0 - d, gapValue(kind, X0 - d)]);
      points.push([X0 + d, gapValue(kind, X0 + d)]);
    }
    for (let i = 0; i <= uniform; i += 1) {
      const x = X0 + ((to - X0) * i) / uniform;
      points.push([x, gapValue(kind, x)]);
    }
    points.sort((a, b) => a[0] - b[0]);
    return points;
  }

  const points: Array<[number, number | null]> = [];
  for (let i = 0; i <= count; i += 1) {
    const x = from + ((to - from) * i) / count;
    points.push([x, gapValue(kind, x)]);
  }
  return points;
}
