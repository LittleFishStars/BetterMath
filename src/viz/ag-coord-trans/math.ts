/** 坐标变换与不变量 · 纯数学 */
export interface Vec2 { readonly x:number; readonly y:number }
export function toLocal(p: Vec2, origin: Vec2, theta: number): Vec2 {
  const dx=p.x-origin.x, dy=p.y-origin.y;
  const c=Math.cos(-theta), s=Math.sin(-theta);
  return {x:c*dx-s*dy, y:s*dx+c*dy};
}
export function toWorld(q: Vec2, origin: Vec2, theta: number): Vec2 {
  const c=Math.cos(theta), s=Math.sin(theta);
  return {x:origin.x+c*q.x-s*q.y, y:origin.y+s*q.x+c*q.y};
}
export function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x-b.x, a.y-b.y);
}
