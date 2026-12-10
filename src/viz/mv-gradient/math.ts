/**
 * 方向导数与梯度 · 纯数学
 *
 * 一句话：f=x²+y² 的梯度 ∇f=(2x,2y) 永远指向外，长度 |∇f|=2r。
 * 在点 (1,1) 处，方向导数 D_u f=2cosθ+2sinθ=2√2·cos(θ-π/4)，
 * 沿梯度方向 θ=π/4 最大，反向最小。
 */
import type { ExplorePart } from '../kit/explore';

const L = 'var(--bm-chart-line)';
const O = 'var(--bm-chart-outline)';
const D = 'var(--bm-chart-dot)';
const G = 'var(--bm-chart-gap)';
const M = 'var(--bm-fg-muted)';

/** f(x,y)=x²+y² */
export function f(x: number, y: number): number {
  return x * x + y * y;
}
/** 梯度 ∇f=(2x,2y) */
export function grad(x: number, y: number): readonly [number, number] {
  return [2 * x, 2 * y];
}
/** 沿单位方向 u=(cosθ,sinθ) 的方向导数 */
export function directional(x: number, y: number, theta: number): number {
  const [gx, gy] = grad(x, y);
  return gx * Math.cos(theta) + gy * Math.sin(theta);
}
/** 梯度长度 2r */
export function gradNorm(x: number, y: number): number {
  return Math.hypot(...grad(x, y));
}
/** 一族等高圆 */
function circle(r: number, steps = 96): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = (2 * Math.PI * i) / steps;
    pts.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  return pts;
}

/** 第一节：方向导数随角度振荡 */
export const partA: ExplorePart = {
  title: '方向导数是梯度的投影',
  intro: '站在 (1,1) 不动，只改变前进方向 θ —— 上升速率像余弦一样振荡。',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    '蓝色曲线是方向导数 D_u f(θ)=2cosθ+2sinθ，两条橙色虚线是 ±|∇f| 的上下界。',
    'θ=π/4 时曲线碰到上界 —— 沿梯度方向上升最快；θ=5π/4 时下降最快。',
    '拖 θ：红点沿振荡曲线走，读数显示当前方向的上升速率。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 6.35],
  yDomain: [-3.4, 3.4],
  xLabel: '方向角 θ',
  yLabel: 'D_u f',
  param: {
    label: '方向角 θ',
    min: 0,
    max: 6.28,
    step: 0.01,
    value: 0.8,
    format: (v) => v.toFixed(2),
  },
  frame: (u) => {
    const theta = u;
    const at = directional(1, 1, theta);
    const gnorm = gradNorm(1, 1); // 2√2
    return {
      curves: [
        { fn: (t) => directional(1, 1, t), from: 0, to: 2 * Math.PI, color: L, width: 2.8 },
        { fn: () => gnorm, from: 0, to: 2 * Math.PI, color: O, width: 1.8, dash: '6 4' },
        { fn: () => -gnorm, from: 0, to: 2 * Math.PI, color: O, width: 1.8, dash: '6 4' },
      ],
      segments: [{ a: [theta, 0], b: [theta, at], color: G, width: 2.4 }],
      dots: [
        { x: theta, y: at, color: D, r: 5, label: 'D_u f' },
        { x: Math.PI / 4, y: gnorm, color: O, r: 4 },
      ],
      notes: [
        { x: 3.6, y: gnorm + 0.25, text: '+|∇f|', color: M, anchor: 'start' },
        { x: 3.6, y: -gnorm - 0.35, text: '−|∇f|', color: M, anchor: 'start' },
        { x: 0.4, y: -2.9, text: 'θ=π/4：最快上升', color: M, anchor: 'start' },
      ],
      values: {
        'θ': theta.toFixed(2),
        'D_u f': at.toFixed(3),
        '|∇f| = 2√2': gnorm.toFixed(3),
        'D_u f / |∇f|': (at / gnorm).toFixed(3),
      },
    };
  },
  card: {
    title: '方向导数',
    formula: 'D_{\\mathbf u}f=\\nabla f\\cdot\\mathbf u=|\\nabla f|\\cos\\langle\\nabla f,\\mathbf u\\rangle',
  },
  hint: '拖 θ，看红点在 ±|∇f| 之间振荡；D_u f/|∇f| 就是 cos。',
  legend: [
    { color: L, label: '方向导数 D_u f(θ)' },
    { color: O, label: '上下界 ±|∇f|' },
    { color: D, label: '当前方向' },
  ],
};

/** 第二节：梯度箭头随位置改变方向 */
export const partB: ExplorePart = {
  title: '梯度箭头指向最陡上升',
  intro: '把点放在半径 √2 的圆上绕原点走 —— 梯度箭头永远指向外。',
  seconds: [3.0, 4.0, 3.0],
  captions: [
    '淡蓝同心圆是 f 的等高线，蓝点是当前位置 (x,y)，暖色箭头是梯度 ∇f=(2x,2y)。',
    '梯度与所在等高圆垂直，指向 f 增长最快的方向；橙色短箭头是切向（方向导数为 0）。',
    '拖 φ：点沿圆周移动，梯度箭头跟随旋转，长度恒为 |∇f|=2√2。',
  ],
  pauseAtSegments: [0],
  // x/y 单位长度接近一致，圆不会被拉扁
  xDomain: [-3.1, 3.1],
  yDomain: [-1.75, 1.75],
  xLabel: 'x',
  yLabel: 'y',
  param: {
    label: '位置角 φ',
    min: 0,
    max: 6.28,
    step: 0.01,
    value: 0.8,
    format: (v) => v.toFixed(2),
  },
  frame: (u) => {
    const phi = u;
    const r = Math.SQRT2;
    const x = r * Math.cos(phi);
    const y = r * Math.sin(phi);
    const [gx, gy] = grad(x, y);
    const scale = 0.32; // 箭头长度缩放，方便同屏观察
    // 切向单位向量（-sinφ, cosφ）
    const tx = -Math.sin(phi);
    const ty = Math.cos(phi);
    return {
      curves: [
        ...[0.7, 1.0, 1.4, 1.8, 2.2].map((rr) => ({
          fn: circle(rr), color: O, width: 1.2, dash: '3 4', opacity: 0.55,
        })),
        { fn: circle(r), color: O, width: 1.4 },
      ],
      arrows: [
        { from: [x, y], to: [x + gx * scale, y + gy * scale], color: G, width: 2.8 },
        { from: [x, y], to: [x + tx * 0.55, y + ty * 0.55], color: L, width: 2 },
      ],
      dots: [{ x, y, color: D, r: 5, label: '当前位置' }],
      notes: [
        { x: x + gx * scale * 1.15, y: y + gy * scale * 1.15, text: '∇f', color: M, anchor: 'middle' },
        { x: 2.2, y: 1.4, text: '切向 D_u f = 0', color: M, anchor: 'end' },
      ],
      values: {
        'φ': phi.toFixed(2),
        '(x, y)': `(${x.toFixed(2)}, ${y.toFixed(2)})`,
        '∇f': `(${gx.toFixed(2)}, ${gy.toFixed(2)})`,
        '|∇f|': gradNorm(x, y).toFixed(3),
      },
    };
  },
  card: {
    title: '梯度与等高线',
    formula: '\\nabla f=(2x,2y),\\qquad |\\nabla f|=2r,\\qquad \\nabla f\\perp\\,\\text{等高线}',
  },
  hint: '拖 φ，看梯度箭头始终垂直于等高圆并指向外。',
  legend: [
    { color: O, label: '等高圆' },
    { color: G, label: '梯度 ∇f' },
    { color: L, label: '切向' },
  ],
};
