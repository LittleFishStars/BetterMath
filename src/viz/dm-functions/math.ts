/** 函数与鸽巢原理 · 纯数学（不含 DOM） */

/** 单射：不同的输入给不同的输出 */
export function isInjective(pairs: ReadonlyArray<readonly [number, number]>): boolean {
  const im = new Set(pairs.map(([, y]) => y));
  return im.size === pairs.length;
}

/** 满射：值域的每个元素都被打到 */
export function isSurjective(codomain: readonly number[], pairs: ReadonlyArray<readonly [number, number]>): boolean {
  const im = new Set(pairs.map(([, y]) => y));
  return codomain.every((y) => im.has(y));
}

/** 鸽巢原理：n+1 只鸽子进 n 个笼，至少一个笼里 ≥2 只 */
export function pigeonhole(holes: number): { pigeons: number; holes: number; guaranteed: number } {
  return { pigeons: holes + 1, holes, guaranteed: 2 };
}

/** 4 个输入 → 4 个输出，一一对应：既单射又满射 */
export const BIJECTION: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [1, 1],
  [2, 2],
  [3, 3],
];

/** 5 只鸽子 → 4 个笼子：最后一只必然和前面的撞笼 */
export const PIGEONS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [1, 1],
  [2, 2],
  [3, 3],
  [4, 2],
];

/** 撞笼的那一对：输入 2 与 4 都落到输出 2 */
export const COLLISION: readonly [number, number] = [2, 4];
