/**
 * 复化求积与误差：余项
 *
 * 一句话：余项公式先给出误差上界，实算误差始终落在它之下。
 *
 * 一节 4 幕：
 *   0 余项 —— 写出 $E_T=O(h^2)$、$E_S=O(h^4)$ 两条上界线
 *   1 斜率 —— 双对数图上，两条线分别是斜率 −2 与 −4 的直线
 *   2 实算 —— 每个 h 的实际误差点，都落在上界线之下
 *   3 动手 —— 滑杆挑步长 h，读出上界与实算误差
 *
 * 用户可拖动：右栏滑杆 h，图形、读数、图上的高亮一起跟着变（8.3）。
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot, type Point } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  H_NODES,
  EXACT,
  logErr,
  logH,
  nOf,
  simpsonBound,
  simpsonError,
  trapBound,
  trapError,
} from './math';

const SECONDS = [2.8, 3.8, 4.0, 3.6];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

/** 用户从滑杆选定的步长，第 3 幕用它（8.3：图形与滑杆同源） */
let userH = 1 / 4;

/** 幕内已露出的离散步长节点数：第 1 幕逐点出现，第 2、3 幕全显 */
function shownH(t: number): number {
  const { index, local } = phaseOf(t, ENDS);
  if (index === 0) return H_NODES.length;
  if (index === 1) return Math.max(1, Math.ceil(local * H_NODES.length - 0.0001));
  return H_NODES.length;
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** 10 的整数次幂的紧凑写法 */
function pow10(exponent: number): string {
  const digits = String(Math.abs(exponent))
    .split('')
    .map((d) => SUP[Number(d)])
    .join('');
  return exponent < 0 ? `10⁻${digits}` : `10${digits}`;
}

export function createViz() {
  let plot: Plot | null = null;
  let lastT = 0;
  let readH: ReturnType<typeof readout> | null = null;
  let readBound: ReturnType<typeof readout> | null = null;
  let readErr: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    lastT = t;
    const p = plot;
    if (!p) return;
    const { index, local } = phaseOf(t, ENDS);
    const shown = shownH(t);

    p.clear();

    const [x0, x1] = p.xRange;
    const [y0, y1] = p.yRange;

    // 坐标轴（对数刻度，自己画）
    p.segment([x0, y0], [x1, y0], { color: 'var(--bm-chart-axis)', width: 1.2 });
    p.segment([x0, y0], [x0, y1], { color: 'var(--bm-chart-axis)', width: 1.2 });

    for (const h of H_NODES) {
      const px = logH(h);
      p.segment([px, y0], [px, y1], { color: 'var(--bm-chart-tick)', width: 0.8, opacity: 0.35 });
      p.textAt(p.sx(px), p.sy(y0) + 16, h === 1 ? '1' : `1/${nOf(h)}`, {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }
    for (let e = -14; e <= 0; e += 2) {
      p.segment([x0, e], [x1, e], { color: 'var(--bm-chart-tick)', width: 0.8, opacity: 0.25 });
      p.textAt(p.sx(x0) - 8, p.sy(e) + 4, pow10(e), {
        anchor: 'end',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }
    p.textAt(p.sx(x1), p.sy(y0) + 34, '步长 $h$（对数刻度）', {
      anchor: 'end',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });
    // 第 0 幕：两条上界线直接亮起，第 1 幕起逐点揭示
    const lineIn = index >= 1 ? 1 : smoothstep(0, 0.35, local);

    const trapPts: Point[] = [];
    const simpPts: Point[] = [];
    for (let i = 0; i < shown; i += 1) {
      const h = H_NODES[i];
      trapPts.push([logH(h), logErr(trapBound(h))] as const);
      simpPts.push([logH(h), logErr(simpsonBound(h))] as const);
    }
    if (trapPts.length > 1) {
      p.curve(trapPts, { color: 'var(--bm-chart-line)', width: 2.8, opacity: lineIn });
    }
    if (simpPts.length > 1) {
      p.curve(simpPts, { color: 'var(--bm-accent)', width: 2.8, dash: '7 5', opacity: lineIn });
    }
    for (const q of trapPts) p.dot(q[0], q[1], { r: 3.2, fill: 'var(--bm-chart-line)', opacity: lineIn });
    for (const q of simpPts) p.dot(q[0], q[1], { r: 3.2, fill: 'var(--bm-accent)', opacity: lineIn });

    // 第 2 幕：实际误差点，落在上界之下
    const errIn = index >= 2 ? 1 : 0;
    const trapErrPts: Point[] = [];
    const simpErrPts: Point[] = [];
    for (let i = 0; i < shown; i += 1) {
      const h = H_NODES[i];
      trapErrPts.push([logH(h), logErr(trapError(nOf(h)))] as const);
      simpErrPts.push([logH(h), logErr(simpsonError(nOf(h)))] as const);
    }
    for (const q of trapErrPts) {
      p.dot(q[0], q[1], { r: 4.6, fill: 'var(--bm-chart-fill)', stroke: 'var(--bm-chart-line)', opacity: errIn });
    }
    for (const q of simpErrPts) {
      p.dot(q[0], q[1], { r: 4.6, fill: 'var(--bm-chart-fill)', stroke: 'var(--bm-accent)', opacity: errIn });
    }

    // 第 3 幕：滑杆选中的 h，竖线 + 两个高亮点
    const h = index === 3 ? userH : H_NODES[H_NODES.length - 1];
    const px = logH(h);
    const n = nOf(h);
    if (index === 3) {
      p.segment([px, y0], [px, y1], {
        color: 'var(--bm-chart-divider)',
        width: 1.4,
        dash: '4 4',
        opacity: 0.85,
      });
      const tb = trapBound(h);
      const sb = simpsonBound(h);
      const te = trapError(n);
      const se = simpsonError(n);
      p.dot(px, logErr(tb), { r: 6, fill: 'var(--bm-chart-line)' });
      p.dot(px, logErr(sb), { r: 6, fill: 'var(--bm-accent)' });
      p.dot(px, logErr(te), { r: 6, fill: 'var(--bm-chart-fill)', stroke: 'var(--bm-chart-line)' });
      p.dot(px, logErr(se), { r: 6, fill: 'var(--bm-chart-fill)', stroke: 'var(--bm-accent)' });

      // 上界与实算之间的暖色竖缝
      p.segment([px, logErr(te)], [px, logErr(tb)], {
        color: 'var(--bm-chart-gap)',
        width: 2.4,
        opacity: 0.9,
      });
      p.segment([px, logErr(se)], [px, logErr(sb)], {
        color: 'var(--bm-chart-gap)',
        width: 2.4,
        opacity: 0.9,
      });

      readH?.set(`1/${n}`);
      readBound?.set(`${fmt(tb, 4)} / ${fmt(sb, 4)}`);
      readErr?.set(`${fmt(te, 4)} / ${fmt(se, 4)}`);
    } else {
      readH?.set(`1/${n}`);
    }

    // 图例
    // 图例：线上屏后再标
    if (index >= 1) {
      p.textAt(p.sx(x0) + 16, 24, '梯形上界 $O(h^2)$', {
        size: 12,
        color: 'var(--bm-chart-line)',
        weight: 600,
      });
      p.textAt(p.sx(x0) + 16, 42, 'Simpson 上界 $O(h^4)$', {
        size: 12,
        color: 'var(--bm-accent)',
        weight: 600,
      });
      if (errIn > 0.5) {
        p.textAt(p.sx(x0) + 16, 60, '实算误差（在上界之下）', {
          size: 11,
          color: 'var(--bm-fg-muted)',
        });
      }
    }

    // 标题角标
    p.textAt(p.width - 34, 30, `精确值 $\\int_0^1 e^x\\,dx=${fmt(EXACT, 5)}`, {
      anchor: 'end',
      size: 13,
      color: 'var(--bm-fg-strong)',
    });
  };

  return lesson({
    title: '余项给出上界',
    intro: '余项公式先写出误差上界，再拿实算误差去核对 —— 它始终落在界下。',
    seconds: SECONDS,
    captions: [
      '余项是两条上界线：$|E_T|\\le \\frac{e\\,h^2}{12}$，$|E_S|\\le\\frac{e\\,h^4}{180}$。',
      '双对数图上两条直线，斜率分别是 $-2$ 与 $-4$。',
      '每个 $h$ 的实算误差都落在上界之下，差距就是余项的松弛。',
      '拖动步长 $h$：上界与实算一起读，$h$ 越小两条线越低。',
    ],
    pauseAtSegments: [2],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 720,
        height: 430,
        xDomain: [-0.22, 0.18],
        yDomain: [-15.2, 1.4],
        padding: [30, 30, 54, 74],
        tickCount: 6,
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      card(host, {
        title: '两条余项',
        body: '梯形余项 $\\propto h^2$，Simpson 余项 $\\propto h^4$；$e^x$ 的 $f^{\\prime\\prime}$ 与 $f^{(4)}$ 上界都是 $e$。',
        formula: 'E_T=-\\frac{(b-a)h^2}{12}f^{\\prime\\prime}(\\xi),\\quad E_S=-\\frac{(b-a)h^4}{180}f^{(4)}(\\xi)',
      });
      slider(host, {
        label: '步长 h',
        min: 0,
        max: H_NODES.length - 1,
        step: 1,
        value: 2,
        format: (i) => `1/${nOf(H_NODES[i])}`,
        onInput(i) {
          userH = H_NODES[i];
          ctx.setProgress(ctx.progress < ENDS[2] ? ENDS[2] : ctx.progress);
          draw(lastT);
        },
      });
      readH = readout(host, { label: '当前 h', value: '1/4' });
      readBound = readout(host, { label: '余项上界 T / S', value: '—' });
      readErr = readout(host, { label: '实算误差 T / S', value: '—' });
      hint(host, '圆点是实算误差，线是上界；暖色竖缝就是两者的落差。');
      draw(0);
    },
    update(t) {
      draw(t);
    },
  });
}
