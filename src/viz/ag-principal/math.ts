/** 二次曲面主轴化 · 纯数学：2×2 对称矩阵特征值 */
export function eigen2x2(a: number, b: number, c: number): {l1:number; l2:number; angle:number} {
  const tr=a+c;
  const disc=Math.sqrt(Math.max(0,(a-c)*(a-c)+4*b*b));
  return {l1:(tr+disc)/2, l2:(tr-disc)/2, angle:0.5*Math.atan2(2*b, a-c)};
}
export function quadraticAt(l1: number, l2: number, u: number, v: number): number {
  return l1*u*u+l2*v*v;
}
