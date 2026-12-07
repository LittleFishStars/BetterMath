/**
 * Laurent 级数与孤立奇点
 *
 * 一句话：把复数域函数在孤立奇点 z=0 处的 Laurent 展式主部行为分类——
 * 可去（主部为 0）、极点（主部有限项）、本性（主部无穷项）。
 *
 * 第一节「几何差别」：让 z 沿一条径向射线逼近 z=0，把 f(z) 的像画在像平面上，
 * 看三类函数轨迹走向：可去收敛到定点、极点沿固定方向冲出去、本性绕圈越转越快。
 *
 * 第二节「展式与留数」：把单位圆 |z|=ρ 的像按各阶 z^n 逐项叠加，看部分和 S_N
 * 如何逼近 f，并指出留数 = a_{-1}（1/z 的系数）。残差用暖色表示误差。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  essentialCoeff,
  evalF,
  poleCoeff,
  removableCoeff,
  seriesSum,
  type Point,
  type SingularityKind,
} from './math';

const TAU = Math.PI * 2;
const THETA0 = Math.PI / 3;
const R_MAX = 3.2;
const R_MIN = 0.14;
const RHO = 0.55;

const KINDS: ReadonlyArray<{ kind: SingularityKind; name: string; fn: string }> = [
  { kind: 'removable', name: '可去奇点', fn: '\\dfrac{\\sin z}{z}' },
  { kind: 'pole', name: '一阶极点', fn: '\\dfrac{1}{z}' },
  { kind: 'essential', name: '本性奇点', fn: 'e^{1/z}' },
];

// ── 第 1 节：径向轨迹 → 像平面 ────────────────────────────
interface Sec1Ctx {
  plots: Plot[];
  last: Phase;
}
const makeSec1Ctx = (): Sec1Ctx => ({ plots: [], last: { index: 0, local: 0 } });

function drawSec1(ctx: Sec1Ctx, phase: Phase): void {
  ctx.last = phase;
  if (ctx.plots.length < 3) return;

  // 从 s=0.12 起步：首帧也有一段可见轨迹，而不是退化成一个点
  const s = 0.12 + 0.88 * smoothstep(0, 1, phase.local);
  const keepAll = phase.index > 1;
  const progress = phase.index === 0 ? 0 : phase.index === 1 ? 1 : 2;

  for (let i = 0; i < 3; i += 1) {
    const plot = ctx.plots[i];
    plot.clear();
    plot.axes({ grid: false, xLabel: 'u', yLabel: 'v' });
    const kind = KINDS[i].kind;
    const visible = keepAll ? true : i <= progress;

    if (visible) {
      const rho = R_MAX * Math.pow(R_MIN / R_MAX, s);
      const pts: Point[] = [];
      const steps = 140;
      for (let k = 0; k <= steps; k += 1) {
        const rr = R_MAX * Math.pow(rho / R_MAX, k / steps);
        const ang = THETA0;
        pts.push(evalF(kind, rr * Math.cos(ang), rr * Math.sin(ang)));
      }
      plot.curve(pts, { color: 'var(--bm-chart-line)', width: 2.6 });
      const tip = pts[pts.length - 1];
      plot.dot(tip[0], tip[1], { r: 5, fill: 'var(--bm-chart-dot)' });
      plot.arrow(pts[0], pts[Math.min(18, pts.length - 1)], {
        color: 'var(--bm-fg-a22)',
        width: 1.6,
        dash: '4 4',
      });
    }
  }
}

// ── 第 2 节：Laurent 部分和逼近 ──────────────────────────
interface Sec2Ctx {
  plot: Plot | null;
  readRes: ReturnType<typeof readout> | null;
  readErr: ReturnType<typeof readout> | null;
  kind: SingularityKind;
  order: number;
}
const makeSec2Ctx = (): Sec2Ctx => ({
  plot: null,
  readRes: null,
  readErr: null,
  kind: 'removable',
  order: 0,
});

function coeffOf(kind: SingularityKind): (i: number) => number {
  if (kind === 'pole') return poleCoeff;
  if (kind === 'essential') return essentialCoeff;
  return removableCoeff;
}

/** 部分和的求和上/下限，随 kind 与阶数 N 变化 */
function boundsOf(kind: SingularityKind, order: number): { from: number; to: number } {
  if (kind === 'pole') return { from: -1, to: order };
  if (kind === 'essential') return { from: -order, to: Math.max(order, 0) };
  return { from: 0, to: order };
}

function residualOf(
  kind: SingularityKind,
  order: number,
): { max: number; mean: number } {
  const coeff = coeffOf(kind);
  const { from, to } = boundsOf(kind, order);
  let max = 0;
  let sum = 0;
  const steps = 200;
  for (let k = 0; k < steps; k += 1) {
    const ang = (TAU * k) / steps;
    const z: Point = [RHO * Math.cos(ang), RHO * Math.sin(ang)];
    const f = evalF(kind, z[0], z[1]);
    const sd = seriesSum(z, coeff, from, to);
    const err = Math.hypot(f[0] - sd[0], f[1] - sd[1]);
    if (err > max) max = err;
    sum += err;
  }
  return { max, mean: sum / steps };
}

function drawSec2(ctx: Sec2Ctx): void {
  if (!ctx.plot) return;
  const plot = ctx.plot;
  plot.clear();
  plot.axes({ grid: false, xLabel: 'u', yLabel: 'v' });

  const coeff = coeffOf(ctx.kind);
  const { from, to } = boundsOf(ctx.kind, ctx.order);
  const steps = 200;

  // 圆 |z|=ρ 的像（f 真值，浅色虚线）
  const img: Point[] = [];
  for (let k = 0; k <= steps; k += 1) {
    const ang = (TAU * k) / steps;
    img.push(evalF(ctx.kind, RHO * Math.cos(ang), RHO * Math.sin(ang)));
  }
  plot.curve(img, { color: 'var(--bm-fg-a40)', width: 1.6, dash: '4 4', opacity: 0.6 });

  // 部分和 S 的像（实线，蓝）
  const part: Point[] = [];
  for (let k = 0; k <= steps; k += 1) {
    const ang = (TAU * k) / steps;
    const z: Point = [RHO * Math.cos(ang), RHO * Math.sin(ang)];
    part.push(seriesSum(z, coeff, from, to));
  }
  plot.curve(part, { color: 'var(--bm-chart-line)', width: 2.6 });

  // 残差：用暖色点画在最低处，提示「还差多少」
  const rk = residualOf(ctx.kind, ctx.order);
  if (ctx.readErr) {
    ctx.readErr.set(rk.max < 1e-4 ? '≈ 0' : rk.max.toExponential(1));
  }
  if (ctx.readRes) {
    ctx.readRes.set(String(coeff(-1).toFixed(0)));
  }
}

export function createViz() {
  const sec1 = makeSec1Ctx();
  const sec2 = makeSec2Ctx();

  return lesson(
    {
      title: '三类孤立奇点',
      intro: '让 z 沿一条射线逼近 z=0，看 f(z) 的像往哪儿跑。',
      seconds: [3.2, 3.3, 3.3, 3.4],
      captions: [
        '可去奇点：$\\frac{\\sin z}{z}\\to 1$，像收敛到定点。',
        '极点：$\\frac{1}{z}$ 沿固定方向冲向无穷远。',
        '本性奇点：$e^{1/z}$ 越近 $0$ 绕得越快，图像螺旋发散。',
        '主部决定行为 —— 判断只需看 Laurent 展式的主部。',
      ],
      pauseAtSegments: [0, 1, 2],
      columns: 1,
      mountFigure(host) {
        const wrap = document.createElement('div');
        wrap.style.display = 'flex';
        wrap.style.flexWrap = 'wrap';
        wrap.style.gap = 'var(--bm-space-3)';
        wrap.style.width = '100%';
        sec1.plots = KINDS.map((_k) => {
          const cell = document.createElement('div');
          cell.style.flex = '1 1 190px';
          cell.style.minWidth = '190px';
          wrap.append(cell);
          return new Plot(cell, {
            width: 700,
            height: 380,
            xDomain: [-4.6, 4.6],
            yDomain: [-4.6, 4.6],
            equal: true,
          });
        });
        host.append(wrap);
        drawSec1(sec1, sec1.last);
      },
      mountPanel(host) {
        card(host, {
          title: '怎么判',
          body: '看 $z=0$ 处 Laurent 展式的主部：无负幂 → 可去；有限个负幂 → 极点；无限个 → 本性。',
          formula: 'f(z)=\\sum_{n=-\\infty}^{\\infty}a_{n}z^{n}',
        });
        hint(host, '三条轨迹的差别，正是主部项数造成的。');
      },
      update(_t, phase) {
        drawSec1(sec1, phase);
      },
    },
    {
      title: '展式与留数',
      intro: '把圆 |z|=ρ 的像按各阶 z^n 逐项叠加，看部分和怎么逼近 f。',
      seconds: [2.8, 3.6, 3.2, 3.0],
      captions: [
        '可去奇点展式无负幂，部分和 $S_N$ 直接逼近 $f$。',
        '一阶极点 $1/z$：除非包含 $a_{-1}/z$ 项，否则完全对不上。',
        '本性奇点要不断叠加更高阶主部项，残差才降得下来。',
        '留数就是 $a_{-1}$：$1/z$ 的系数。',
      ],
      pauseAtSegments: [0, 1, 2],
      columns: 1,
      mountFigure(host) {
        sec2.plot = new Plot(host, {
          xDomain: [-6, 6],
          yDomain: [-4.5, 4.5],
          equal: true,
        });
        drawSec2(sec2);
      },
      mountPanel(host) {
        const kindSel = slider(host, {
          label: '函数',
          min: 0,
          max: 2,
          step: 1,
          value: 2,
          format: (v) => KINDS[Math.round(v)].name,
          onInput(v) {
            sec2.kind = KINDS[Math.round(v)].kind;
            drawSec2(sec2);
          },
        });
        const orderSel = slider(host, {
          label: '级数阶数 N',
          min: 0,
          max: 10,
          step: 1,
          value: 2,
          format: (v) => String(Math.round(v)),
          onInput(v) {
            sec2.order = Math.round(v);
            drawSec2(sec2);
          },
        });
        sec2.readRes = readout(host, { label: '留数 a₋₁', hint: 'f 的 1/z 系数' });
        sec2.readErr = readout(host, { label: '残差 max|f−S|' });
        sec2.kind = 'essential';
        sec2.order = 2;
        void kindSel;
        void orderSel;
        drawSec2(sec2);
      },
      update(_t, _phase) {
        drawSec2(sec2);
      },
    },
  );
}