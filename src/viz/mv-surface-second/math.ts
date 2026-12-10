/**
 * 第二型曲面积分 · 纯数学
 *
 * 一句话：第二型曲面积分算的是「通量」—— 场穿出曲面的多少，与选哪一侧有关。
 * 取均匀竖直场 F=(0,0,1)，上半球面 S（半径 R）的外法向为 n=(x,y,z)/R，于是
 *   ∬_S F·n dS = ∬ (z/R) dS = 投影圆面积 = πR².
 * 把 n 翻到内侧，同一个积分变号：−πR²。
 *
 * 画面怎么表达这件事：
 *   · 上半球面 = 实线半圆，外法向箭头从曲面垂直穿出
 *   · 第二节两条曲线一正一负 = 换侧变号
 */
import type { ExploreArrow, ExplorePart } from '../kit/explore';
import { smoothstep } from '../kit/anim';

const C = {
  line: 'var(--bm-chart-line)',
  outline: 'var(--bm-chart-outline)',
  dot: 'var(--bm-chart-dot)',
  muted: 'var(--bm-fg-muted)',
} as const;

/** 外法向箭头：伸出曲面的相对长度 */
const PIERCE = 0.25;

/** 半球面积 2πR² */
export function hemisphereArea(R: number): number {
  return 2 * Math.PI * R * R;
}

/** 取外法向时，F=(0,0,1) 穿过上半球面的通量 = 投影圆面积 πR² */
export function fluxOutward(R: number): number {
  return Math.PI * R * R;
}

/** 换成内法向，通量变号 */
export function fluxInward(R: number): number {
  return -fluxOutward(R);
}

/** 整个球截面（上下半圆）的闭合点列 */
export function sphereSection(R: number, steps = 96): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [];
  for (let k = 0; k <= steps; k += 1) {
    const t = (k / steps) * 2 * Math.PI;
    pts.push([R * Math.cos(t), R * Math.sin(t)]);
  }
  return pts;
}

/** 上半球面：t 从 0 到 π 的半圆（这就是要算通量的曲面 S） */
export function upperCup(R: number, steps = 72): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [];
  for (let k = 0; k <= steps; k += 1) {
    const t = (k / steps) * Math.PI;
    pts.push([R * Math.cos(t), R * Math.sin(t)]);
  }
  return pts;
}

/**
 * 上半球面上的外法向箭头：沿半径方向朝外，垂直穿出曲面。
 * 球面的法向就是半径方向，所以箭头从曲面向外延伸。
 */
export function outwardNormals(R: number, count = 9): ExploreArrow[] {
  const out: ExploreArrow[] = [];
  for (let k = 0; k < count; k += 1) {
    // 从 10° 到 170°，避开两端贴住赤道面的位置
    const t = (Math.PI * (k + 0.5)) / count;
    const nx = Math.cos(t);
    const ny = Math.sin(t);
    out.push({
      from: [R * nx, R * ny],
      to: [R * (1 + PIERCE) * nx, R * (1 + PIERCE) * ny],
      color: C.dot,
      width: 1.7,
    });
  }
  return out;
}

/**
 * 三幕里 R 从 lo 连续扫到 hi：每幕各推三分之一，边界处首尾接得上，
 * 画面全程在动（没有静止的一幕），滑杆也不会跳。
 */
const sweep = (lo: number, hi: number, segs: number) => (index: number, local: number): number =>
  lo + (hi - lo) * Math.min(1, (index + smoothstep(0, 1, local)) / segs);

/** 第一节：半球面 + 外法向，通量为正 */
export const partA: ExplorePart = {
  title: '法向穿出曲面',
  intro: '场 $\\mathbf F=(0,0,1)$ 竖直向上。上半球面配上朝外的法向 $n$，通量算的是「穿出去多少」。',
  seconds: [3.2, 3.8, 3.0],
  captions: [
    '实线那段半圆是上半球面 $S$，虚线圆是球的整个截面，横线是赤道面。',
    '每支箭头都是曲面的外法向 $n$，垂直穿出半球面。',
    '场只有竖直分量，只有穿透才算数：$\\iint_S \\mathbf F\\cdot n\\,dS=\\pi R^2$，正好是投影圆的面积。',
  ],
  pauseAtSegments: [0, 1],
  xDomain: [-4.38, 4.38],
  yDomain: [-2.65, 2.65],
  xLabel: 'x',
  yLabel: 'z',
  param: { label: '半径 R', min: 0.8, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  auto: sweep(1, 2, 3),
  frame: (R) => ({
    segments: [{ a: [-R, 0], b: [R, 0], color: C.outline, width: 1.4, dash: '5 4' }],
    curves: [
      { fn: sphereSection(R), color: C.outline, width: 1.4, dash: '6 5' },
      { fn: upperCup(R), color: C.line, width: 3 },
    ],
    arrows: outwardNormals(R),
    notes: [
      { x: -4.3, y: 2.42, text: 'S = 上半球面', color: C.muted, anchor: 'start' },
      { x: 4.3, y: 2.42, text: 'F = (0, 0, 1) 竖直向上', color: C.muted, anchor: 'end' },
    ],
    values: {
      R: R.toFixed(2),
      '半球面积 2πR²': hemisphereArea(R).toFixed(2),
      '外法向通量 πR²': fluxOutward(R).toFixed(2),
    },
  }),
  card: {
    title: '第二型曲面积分（对坐标）',
    formula: '\\iint_S \\mathbf F\\cdot\\mathbf n\\,dS=\\iint_S (0,0,1)\\cdot\\mathbf n\\,dS=\\pi R^2',
    body: '均匀竖直场穿过穹顶的量，只取决于穹顶在地面上投下的那个圆。',
  },
  hint: '拖 $R$：半球和法向箭头一起长，通量按投影圆面积 $\\pi R^2$ 增长。',
  legend: [
    { color: C.line, label: '上半球面 S' },
    { color: C.dot, label: '外法向 n（垂直穿出）' },
  ],
};

/** 第二节：外侧 / 内侧两条曲线，一正一负 */
export const partB: ExplorePart = {
  title: '换一侧，通量变号',
  intro: '同一条曲面，法向翻到里面，同一个积分立刻变号。',
  seconds: [3.0, 3.6, 3.0],
  captions: [
    '同一条上半球面、同一个场，只是把法向翻到里面 —— 两条曲线一上一下。',
    '外侧得 $+\\pi R^2$，内侧得 $-\\pi R^2$，绝对值一模一样。',
    '这就是「侧」的意义：第二型曲面积分必须先说清算的是哪一侧。',
  ],
  pauseAtSegments: [0],
  xDomain: [0, 2.3],
  yDomain: [-15.5, 15.5],
  xLabel: '半径 R',
  yLabel: '通量',
  param: { label: '半径 R', min: 0.8, max: 2, step: 0.01, value: 1, format: (v) => v.toFixed(2) },
  auto: sweep(1, 2, 3),
  frame: (R) => {
    const outward = fluxOutward(R);
    const inward = fluxInward(R);
    return {
      curves: [
        { fn: (x) => fluxOutward(x), from: 0.02, to: 2.15, color: C.line, width: 3 },
        { fn: (x) => fluxInward(x), from: 0.02, to: 2.15, color: C.outline, width: 2.2, dash: '6 5' },
      ],
      segments: [
        { a: [R, inward], b: [R, outward], color: C.outline, width: 1.3, dash: '4 4' },
        { a: [0, outward], b: [R, outward], color: C.outline, width: 1.3, dash: '4 4' },
        { a: [0, inward], b: [R, inward], color: C.outline, width: 1.3, dash: '4 4' },
      ],
      dots: [
        { x: R, y: outward, color: C.dot, label: '+πR²', r: 5 },
        { x: R, y: inward, color: C.dot, label: '−πR²', r: 5 },
      ],
      notes: [
        { x: 0.12, y: 13.2, text: '外侧（n 朝外）', color: C.muted, anchor: 'start' },
        { x: 0.12, y: -14.2, text: '内侧（n 朝里）', color: C.muted, anchor: 'start' },
      ],
      values: {
        R: R.toFixed(2),
        '外侧 πR²': outward.toFixed(2),
        '内侧 −πR²': inward.toFixed(2),
      },
    };
  },
  card: {
    title: '换侧变号',
    formula: '\\iint_{-S}\\mathbf F\\cdot\\mathbf n\\,dS=-\\iint_S \\mathbf F\\cdot\\mathbf n\\,dS',
    body: '第一型只累加面积，翻面不变；第二型里 $n$ 一翻，每一项的符号都跟着翻。',
  },
  hint: '拖 $R$，看两条曲线始终上下对称，数值互为相反数。',
  legend: [
    { color: C.line, label: '外侧（正通量）' },
    { color: C.outline, label: '内侧（负通量）' },
  ],
};
