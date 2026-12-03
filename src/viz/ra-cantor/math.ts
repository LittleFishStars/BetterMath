/**
 * 康托尔三分集（纯数学，不碰 DOM）
 *
 * 构作：从 [0,1] 出发，每一步把每个小区间的中间三分之一挖掉。
 *   第 n 层：2^n 段，每段长 3^-n，总长 (2/3)^n。
 * 判定：x ∈ C ⟺ x 有三进制展开只用 0 和 2。
 */

export interface Span {
  a: number;
  b: number;
}

/** 第 level 层剩下的闭区间（level = 0 就是 [0,1]） */
export function cantorSpans(level: number): Span[] {
  let spans: Span[] = [{ a: 0, b: 1 }];
  for (let k = 0; k < level; k += 1) {
    const next: Span[] = [];
    for (const { a, b } of spans) {
      const third = (b - a) / 3;
      next.push({ a, b: a + third }, { a: b - third, b });
    }
    spans = next;
  }
  return spans;
}

/** 第 level 层挖掉的开区间（即从 level−1 到 level 去掉的那些「中间三分之一」） */
export function carveGaps(level: number): Span[] {
  if (level < 1) return [];
  return cantorSpans(level - 1).map(({ a, b }) => {
    const third = (b - a) / 3;
    return { a: a + third, b: b - third };
  });
}

/** 第 level 层剩下的总长度 (2/3)^level */
export function cantorLength(level: number): number {
  return (2 / 3) ** level;
}

/** 第 level 层的段数 2^level */
export function cantorCount(level: number): number {
  return 2 ** level;
}

/**
 * x 的三进制展开前 count 位（有理数精确长除，不受浮点误差影响）。
 *
 * 终止展开若含数字 1，换用不以 1 结尾的等价展开（例如 1/3 = 0.1000… = 0.0222…），
 * 这样「是否含 1」与「是否属于康托尔集」才是同一件事。
 */
export function ternaryOf(num: number, den: number, count: number): number[] {
  if (num <= 0) return Array.from({ length: count }, () => 0);
  if (num >= den) return Array.from({ length: count }, () => 2);

  const digits: number[] = [];
  let rest = num % den;
  let terminated = false;
  for (let i = 0; i < count; i += 1) {
    rest *= 3;
    const digit = Math.floor(rest / den);
    digits.push(digit);
    rest -= digit * den;
    if (rest === 0) {
      terminated = true;
      break;
    }
  }

  if (terminated) {
    if (digits.includes(1)) {
      let last = digits.length - 1;
      while (last >= 0 && digits[last] === 0) last -= 1;
      if (last >= 0) digits[last] -= 1;
      for (let i = last + 1; i < count; i += 1) digits.push(2);
    }
  }
  while (digits.length < count) digits.push(0);
  return digits.slice(0, count);
}

/** 展开里第一次出现 1 的位置（从 1 数起）；没有就返回 null */
export function removedAt(digits: readonly number[]): number | null {
  const index = digits.indexOf(1);
  return index < 0 ? null : index + 1;
}

/** 是否属于康托尔集 */
export function inCantor(digits: readonly number[]): boolean {
  return removedAt(digits) === null;
}

/** 展开写成 0.d1d2… 的字符串，调试与显示都用它 */
export function ternaryText(digits: readonly number[]): string {
  return `0.${digits.join('')}`;
}
