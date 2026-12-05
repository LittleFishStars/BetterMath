/** 图的基本概念 · 纯数学 */
export interface Graph { n: number; edges: ReadonlyArray<readonly [number,number]> }
export function degrees(g: Graph): number[] {
  const d = new Array(g.n).fill(0);
  g.edges.forEach(([u,v])=>{d[u]++; d[v]++;}); return d;
}
export function handshaking(g: Graph): number {
  return degrees(g).reduce((s,d)=>s+d,0);
}
export function connectedComponents(g: Graph): number[][] {
  const adj: number[][] = Array.from({length:g.n},()=>[]);
  g.edges.forEach(([u,v])=>{adj[u].push(v);adj[v].push(u);});
  const seen = new Set<number>(); const comps:number[][]=[];
  for(let i=0;i<g.n;i++){ if(seen.has(i))continue; const q=[i]; seen.add(i); const c:number[]=[];
    while(q.length){const u=q.pop()!; c.push(u); adj[u].forEach(v=>{if(!seen.has(v)){seen.add(v);q.push(v);}});}
    comps.push(c); }
  return comps;
}
export const SAMPLE: Graph = {n:6, edges:[[0,1],[1,2],[2,0],[3,4],[4,5]]};
