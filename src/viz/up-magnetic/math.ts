/**
 * 磁场与 Lorentz 力 · 纯数学
 *
 * 磁场沿 z 轴（垂直纸面），带电粒子在 xy 平面运动：
 *   F = q v × B = (q·vy·Bz, −q·vx·Bz)，始终垂直于速度，不做功。
 * 匀强磁场中的圆轨道：
 *   r = mv/(|q||B|)，ω = qB/m，T = 2π/ω。
 * 归一化 m = q = 1，B 取 ±1 表示磁场进/出纸面。
 * 本文件只做计算，不碰 DOM。
 */

/** 洛伦兹力 F = q v × B，B = (0,0,Bz) */
export function lorentz(vx: number, vy: number, q: number, Bz: number): [number, number] {
  return [q * vy * Bz, -q * vx * Bz];
}

/** 回旋半径 r = mv/(|q||B|) */
export function radius(m: number, v: number, q: number, B: number): number {
  return B === 0 ? Infinity : (m * v) / (Math.abs(q) * Math.abs(B));
}

/** 回旋角频率 ω = qB/m（带符号，决定旋转方向） */
export function omega(q: number, B: number, m: number): number {
  return (q * B) / m;
}

/** 回旋周期 T = 2πm/(|q||B|) */
export function period(q: number, B: number, m: number): number {
  return B === 0 ? Infinity : (2 * Math.PI * m) / (Math.abs(q) * Math.abs(B));
}

/**
 * 圆轨道上相位 phi 处的位置。
 * Bz>0 且 q>0 时粒子顺时针转：位置 = C + r(cosφ, −sinφ)。
 */
export function orbit(cx: number, cy: number, r: number, phi: number, sign: number): [number, number] {
  return [cx + r * Math.cos(phi), cy + sign * r * Math.sin(phi)];
}

/** 圆轨道采样点（供绘图） */
export function orbitPath(cx: number, cy: number, r: number, sign: number, steps = 160): Array<readonly [number, number]> {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const phi = (i / steps) * Math.PI * 2;
    return orbit(cx, cy, r, phi, sign);
  });
}
