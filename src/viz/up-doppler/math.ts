/**
 * 多普勒效应 · 纯数学（不碰 DOM）
 *
 * 约定：声源朝观察者运动的速度 v_s 取正，观察者朝声源运动的速度 v_o 取正；
 * 声速为 v，则前方波长 λ'=(v-v_s)/f，接收频率
 *   f' = f (v + v_o) / (v - v_s)。
 * 声源掠过静止观察者（v_o=0）时：靠近 f/(1-β)，远离 f/(1+β)，β=v_s/v。
 *
 * 波面示意用无量纲单位：声速 v=1，画图频率 DRAW_FREQ 仅为视觉间距。
 */
export const SOUND_SPEED = 340; // m/s
export const SOURCE_FREQ = 440; // Hz
export const DRAW_FREQ = 1.5; // 每「v·s」画出的波面数（示意）

/** 接收频率（Hz）；vs、vo 单位 m/s，朝对方为正 */
export function observedFrequency(f: number, v: number, vs: number, vo: number): number {
  return (f * (v + vo)) / (v - vs);
}

/** 声源前方的波长（m） */
export function wavelengthAhead(f: number, v: number, vs: number): number {
  return (v - vs) / f;
}

/** 无量纲速度比下的接收频率比 f'/f */
export function frequencyRatio(betaS: number, betaO: number): number {
  return (1 + betaO) / (1 - betaS);
}

/** 声源位置（画图单位 v·s） */
export function sourcePosition(x0: number, betaS: number, time: number): number {
  return x0 + betaS * time;
}

/** 观察者位置：betaO>0 表示朝左、朝声源走来 */
export function observerPosition(x0: number, betaO: number, time: number): number {
  return x0 - betaO * time;
}

/**
 * 已发出的波面位置：第 n 个波面在 t_n=n/DRAW_FREQ 发出，
 * 之后以声速 v=1 传播，所以 x_n = x0 + time - (1-betaS)·t_n。
 * 负 n 表示 t=0 之前发出的波面。
 */
export function wavefronts(x0: number, betaS: number, time: number): number[] {
  // 声源在 t=0 之前已稳定发声，补上负编号的波面，画面才是完整的稳态波列
  const nMin = -Math.ceil(DRAW_FREQ * 6);
  const nMax = Math.floor(DRAW_FREQ * time + 1e-9);
  const out: number[] = [];
  for (let n = nMin; n <= nMax; n += 1) {
    out.push(x0 + time - ((1 - betaS) * n) / DRAW_FREQ);
  }
  return out;
}

/** 验算：f=440、v=340、vs=34、vo=17 → f'≈513 Hz；掠过后 β=0.1 → 400 Hz */
export const EXAMPLE = {
  betaS: 0.3,
  betaO: 0.2,
  time: 1.6,
  passBeta: 0.35,
} as const;
