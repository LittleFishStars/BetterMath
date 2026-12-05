/** 函数与鸽巢原理 · 纯数学 */
export function isInjective(pairs: ReadonlyArray<readonly [number,number]>): boolean {
  const im = new Set(pairs.map(p=>p[1])); return im.size===pairs.length;
}
export function isSurjective(domain: readonly number[], pairs: ReadonlyArray<readonly [number,number]>): boolean {
  const im = new Set(pairs.map(p=>p[1])); return domain.every(y=>im.has(y));
}
/** 鸽巢原理：n+1 只鸽子进 n 个笼，至少一个笼 ≥2 */
export function pigeonhole(n: number): {pigeons:number; holes:number; guaranteed:number} {
  return {pigeons:n+1, holes:n, guaranteed:2};
}
