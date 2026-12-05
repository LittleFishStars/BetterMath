/**
 * 功与动能定理 · 纯数学
 *
 * 质量 m 的物体在光滑水平面上受恒力 F，从静止出发移动位移 s：
 *   a = F/m
 *   v² = 2as = 2Fs/m            （匀加速运动学）
 *   动能 Ek = ½mv² = ½m·(2Fs/m) = Fs
 *   功   W = F·s
 * 所以 W = ΔEk = Ek − 0 = Fs，两者恒等。
 *
 * 数值例子（F=6N, m=2kg, s=4m）：
 *   a = 6/2 = 3 m/s²
 *   v² = 2·3·4 = 24 → v ≈ 4.90 m/s
 *   Ek = ½·2·24 = 24 J；W = 6·4 = 24 J  ✓
 */
export const acceleration = (F: number, m: number): number => F / m;

/** 速度平方：v² = 2as = 2Fs/m */
export const vSquared = (F: number, m: number, s: number): number =>
  (2 * F * s) / m;

/** 速度 */
export const speed = (F: number, m: number, s: number): number =>
  Math.sqrt(Math.max(0, vSquared(F, m, s)));

/** 动能 Ek = ½mv² = Fs */
export const kinetic = (F: number, m: number, s: number): number =>
  0.5 * m * vSquared(F, m, s);

/** 功 W = F·s */
export const work = (F: number, s: number): number => F * s;

/** 走完位移 s 所需时间：s=½at² → t=√(2s/a) */
export const timeTo = (F: number, m: number, s: number): number =>
  Math.sqrt((2 * s) / acceleration(F, m));