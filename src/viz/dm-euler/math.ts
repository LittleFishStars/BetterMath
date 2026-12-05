/** Euler 与 Hamilton 图 · 纯数学 */
export function degrees(n: number, edges: ReadonlyArray<readonly [number,number]>): number[] {
  const d=new Array(n).fill(0); edges.forEach(([u,v])=>{d[u]++;d[v]++;}); return d;
}
/** 无向连通图存在欧拉回路 ⟺ 所有顶点度数为偶 */
export function hasEulerCircuit(n: number, edges: ReadonlyArray<readonly [number,number]>): boolean {
  return degrees(n,edges).every(d=>d%2===0);
}
export const EVEN_GRAPH = {n:4, edges:[[0,1],[1,2],[2,3],[3,0],[0,2]] as ReadonlyArray<readonly [number,number]>};
export const ODD_GRAPH = {n:4, edges:[[0,1],[1,2],[2,3],[3,0]] as ReadonlyArray<readonly [number,number]>};
