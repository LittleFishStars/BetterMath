/** 幂函数与图像族 · 纯数学 */
export const K_VALUES = [-2, -1, 0.5, 1, 2, 3];
export function powerValue(k: number, x: number): number {
  if (k < 0 && Math.abs(x) < 1e-6) return Number.NaN;
  if (k === 0.5 && x < 0) return Number.NaN;
  return Math.pow(x, k);
}
export function powerSamples(k: number, from: number, to: number, steps = 200): Array<readonly [number, number]> {
  return Array.from({length: steps+1}, (_,i) => {
    const x = from + (to-from)*i/steps;
    return [x, powerValue(k,x)] as const;
  });
}
