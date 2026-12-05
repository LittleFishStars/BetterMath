/** 空间几何体与三视图 · 纯数学 */
export interface Solid { name: string; volume: (d: number)=>number; area: (d: number)=>number; }
export const SOLIDS: readonly Solid[] = [
  { name:'正方体', volume:(a)=>a**3, area:(a)=>6*a*a },
  { name:'球', volume:(r)=>4/3*Math.PI*r**3, area:(r)=>4*Math.PI*r*r },
  { name:'圆柱', volume:(r)=>Math.PI*r*r*2*r, area:(r)=>2*Math.PI*r*r+2*Math.PI*r*2*r },
];
/** 三视图投影：返回物体在三个坐标平面的投影矩形宽高 */
export function projections(kind: string, d: number): {front: readonly [number,number]; top: readonly [number,number]; side: readonly [number,number]} {
  if (kind==='正方体') return {front:[d,d], top:[d,d], side:[d,d]};
  if (kind==='球') return {front:[2*d,2*d], top:[2*d,2*d], side:[2*d,2*d]};
  return {front:[2*d,2*d], top:[2*d,2*d], side:[2*d,2*d]};
}

/** 长方体八个顶点（代理版 definition 所需） */
export function boxCorners(a: number, b: number, h: number): ReadonlyArray<readonly [number,number,number]> {
  return [
    [0,0,0],[a,0,0],[a,b,0],[0,b,0],
    [0,0,h],[a,0,h],[a,b,h],[0,b,h],
  ];
}
/** 长方体 12 条棱的端点索引 */
export const BOX_EDGE_INDICES: ReadonlyArray<readonly [number,number]> = [
  [0,1],[1,2],[2,3],[3,0], [4,5],[5,6],[6,7],[7,4], [0,4],[1,5],[2,6],[3,7],
];
export function baseArea(a: number, b: number): number { return a*b; }
export function volume(a: number, b: number, h: number): number { return a*b*h; }
export function surfaceArea(a: number, b: number, h: number): number { return 2*(a*b+b*h+a*h); }
