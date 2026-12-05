/**
 * 狭义相对论时空观 · 纯数学（不碰 DOM）
 *
 * 取 c=1，车厢系 S' 以 β=v/c 相对地面系 S 沿 +x 运动。
 * 洛伦兹变换：  x = γ(x' + βct')，  ct = γ(ct' + βx')
 * 两道闪光在车厢系同时发生于 x'=±L'/2, t'=0；
 * 地面系时间差 Δt = γβL'/c：车头那道更晚。
 */
export interface SpacetimeEvent {
  /** 车厢系坐标（光秒） */
  xPrime: number;
  ctPrime: number;
}

/** 洛伦兹因子 */
export function gamma(beta: number): number {
  return 1 / Math.sqrt(1 - beta * beta);
}

/** 变换到地面系（c=1，ct 读作光秒） */
export function toGround(event: SpacetimeEvent, beta: number): { x: number; ct: number } {
  const g = gamma(beta);
  return {
    x: g * (event.xPrime + beta * event.ctPrime),
    ct: g * (event.ctPrime + beta * event.xPrime),
  };
}

/** 车厢系「现在」在地面系图上是 ct=βx 这条直线 */
export function trainNow(x: number, beta: number): number {
  return beta * x;
}

/** 两事件在地面系的时间差（秒）：Δt=γβL'/c，fullLength=L' */
export function timeGap(beta: number, fullLength: number): number {
  return gamma(beta) * beta * fullLength;
}

/** 验算：β=0.6、L'=4 光秒 → γ=1.25、Δt=3 s */
export const EXAMPLE = {
  beta: 0.6,
  halfLength: 2,
  betaMax: 0.8,
} as const;
