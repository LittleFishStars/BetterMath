/** 树与最小生成树 · 纯数学 */
export interface Edge { u:number; v:number; w:number }
export function kruskal(n: number, edges: readonly Edge[]): Edge[] {
  const sorted=[...edges].sort((a,b)=>a.w-b.w); const parent=Array.from({length:n},(_,i)=>i);
  const find=(x:number):number=>{while(parent[x]!==x){parent[x]=parent[parent[x]];x=parent[x];}return x;};
  const out:Edge[]=[];
  for(const e of sorted){const a=find(e.u),b=find(e.v);if(a!==b){parent[a]=b;out.push(e);}}
  return out;
}
export function totalWeight(edges: readonly Edge[]): number {
  return edges.reduce((s,e)=>s+e.w,0);
}
export const SAMPLE: readonly Edge[] = [
  {u:0,v:1,w:2},{u:0,v:2,w:3},{u:1,v:2,w:1},{u:1,v:3,w:4},{u:2,v:3,w:5},{u:3,v:4,w:2},
];
