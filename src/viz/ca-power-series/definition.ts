/**
 * 复幂级数与收敛半径
 *
 * 一句话：$\sum a_n z^n$ 在一个圆内处处收敛、圆外处处发散，半径由 $|a_n|^{1/n}$ 定。
 *
 * 第一节演部分和：项数越多，圆内越贴合、圆外越炸开 —— 边界就是收敛圆。
 * 第二节交给用户挑级数、拖项数：$1/n!$ 的圆一直往外长，$n!$ 的圆一直缩到零。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { C } from '../ca-mobius/math';
import { absC, cplx, scaleC } from '../ca-mobius/math';
import {
  SERIES,
  byKey,
  fmtComplex,
  lastTermModulus,
  limsupEstimate,
  partialSum,
  radiusLabel,
  type Series,
} from './math';

const TIMER_A = timing([4.4, 4.6, 4.6]);

/** 把点列画成折线 */
function polyline(
  plot: Plot,
  points: readonly C[],
  color: string,
  width: number,
  dash?: string,
): void {
  const run = points.map((p) => [p.re, p.im] as const);
  if (run.length >= 2) plot.curve(run, { color, width, ...(dash ? { dash } : {}) });
}

/** 圆周采样 */
function circlePoints(r: number, steps = 160): C[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const theta = (i / steps) * Math.PI * 2;
    return cplx(r * Math.cos(theta), r * Math.sin(theta));
  });
}

/** 左右两栏（窄屏自动折成上下） */
function splitHost(host: HTMLElement): [HTMLElement, HTMLElement] {
  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexWrap = 'wrap';
  wrap.style.gap = 'var(--bm-space-3)';
  wrap.style.alignItems = 'flex-start';
  const make = (): HTMLElement => {
    const box = document.createElement('div');
    box.style.flex = '1 1 240px';
    box.style.minWidth = '0';
    wrap.append(box);
    return box;
  };
  const left = make();
  const right = make();
  host.append(wrap);
  return [left, right];
}

/** 采样半径范围（收敛圆太大时画面只取一段） */
const VIEW_R = 2.4;

export function createViz() {
  // ── 第一节：部分和 → 收敛圆 ────────────────────────────
  let plotA: Plot | null = null;
  const readN = { node: null as ReturnType<typeof readout> | null };
  const readBoundary = { node: null as ReturnType<typeof readout> | null };

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    const series = byKey('geometric');
    plot.clear();
    plot.axes({ xLabel: 'Re z', yLabel: 'Im z', grid: false, labels: false, arrows: true });

    // 收敛圆
    const r = series.radius;
    const shownR = Math.min(r, VIEW_R);
    polyline(plot, circlePoints(shownR), 'var(--bm-chart-line)', 2.4, '7 6');
    if (r <= VIEW_R) {
      plot.text(0, -shownR - 0.18, `|z| = ${radiusLabel(r)}`, {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 项数：第一幕 3 项，第二幕 3 → 24，第三幕 24
    const terms =
      index === 0 ? 3 : index === 1 ? Math.round(3 + 21 * smoothstep(0, 1, local)) : 24;

    // 三条射线上的部分和轨迹：圆内收敛，圆外发散
    const rays = [0, 2.1, 4.2];
    for (const theta of rays) {
      const dir = cplx(Math.cos(theta), Math.sin(theta));
      const inside = scaleC(dir, 0.82);
      const outside = scaleC(dir, 1.35);
      // 圆内：部分和点（贴着 1/(1−z)）
      const sumIn = partialSum(series, inside, terms);
      if (absC(sumIn) < 6) plot.dot(sumIn.re, sumIn.im, { r: 4, fill: 'var(--bm-accent)' });
      // 圆外：部分和一路飞出去，画成逐渐变淡的点列
      for (let k = 0; k < Math.min(terms, 10); k += 1) {
        const s = partialSum(series, outside, k + 1);
        if (absC(s) > 5.5) break;
        plot.dot(s.re, s.im, {
          r: 2.4,
          fill: 'var(--bm-status-warning)',
          opacity: 0.18 + 0.6 * (k / 10),
        });
      }
    }

    // 第三幕：把圆内外的判据画成两条径向轨迹
    if (index >= 2) {
      const fade = smoothstep(0, 0.45, local);
      const theta = 0.9;
      const dir = cplx(Math.cos(theta), Math.sin(theta));
      const insidePts: C[] = [];
      for (let k = 1; k <= 24; k += 1) {
        const s = partialSum(series, scaleC(dir, 0.8), k);
        if (absC(s) < 5) insidePts.push(s);
      }
      polyline(plot, insidePts, 'var(--bm-accent)', 1.8 * fade + 0.3);
      // 圆外：模迅速爆掉，用一段逐渐加粗的折线表示
      const outsidePts: C[] = [];
      for (let k = 1; k <= 12; k += 1) {
        const s = partialSum(series, scaleC(dir, 1.3), k);
        if (absC(s) > 6) break;
        outsidePts.push(s);
      }
      polyline(plot, outsidePts, 'var(--bm-status-warning)', 1.8 * fade + 0.3);
    }

    readN.node?.set(String(terms));
    readBoundary.node?.set(`R = ${radiusLabel(r)}`);
    plot.text(-2.2, 2.0, `Σ zⁿ，前 ${terms} 项`, {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });
  };

  // ── 第二节：挑级数、拖项数 ─────────────────────────────
  let plotB: Plot | null = null;
  let active: Series = byKey('geometric');
  let terms = 6;
  let probe = 0.7;
  const readValue = { node: null as ReturnType<typeof readout> | null };
  const readTerm = { node: null as ReturnType<typeof readout> | null };
  const readLimsup = { node: null as ReturnType<typeof readout> | null };

  const drawB = (): void => {
    const plot = plotB;
    if (!plot) return;
    const series = active;
    plot.clear();
    plot.axes({ xLabel: 'Re z', yLabel: 'Im z', labels: false, arrows: true });

    const r = series.radius;
    const shown = Number.isFinite(r) ? Math.min(r, VIEW_R) : VIEW_R;
    // 收敛圆：有限就画实线，无穷就画到画面边缘
    polyline(plot, circlePoints(shown), Number.isFinite(r) ? 'var(--bm-chart-line)' : 'var(--bm-chart-outline)', 2.4, Number.isFinite(r) ? '7 6' : '4 6');
    plot.text(0, -shown - 0.16, `R = ${radiusLabel(r)}`, {
      anchor: 'middle',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });

    // 探针点：沿实轴取 z = probe
    const z = cplx(probe, 0);
    const s = partialSum(series, z, terms);
    plot.dot(z.re, z.im, { r: 5.5, fill: 'var(--bm-chart-dot)' });
    plot.text(z.re + 0.1, z.im + 0.2, `z = ${probe.toFixed(2)}`, {
      anchor: 'start',
      size: 11,
      color: 'var(--bm-fg-muted)',
    });
    if (absC(s) < 5.5) {
      plot.dot(s.re, s.im, { r: 5, fill: 'var(--bm-accent)' });
      plot.segment([z.re, z.im], [s.re, s.im], {
        color: 'var(--bm-chart-outline)',
        width: 1,
        dash: '3 4',
      });
    }

    // 部分和的模随项数变化，画成一串点
    for (let k = 1; k <= terms; k += 1) {
      const sk = partialSum(series, z, k);
      if (absC(sk) < 5.5) {
        plot.dot(sk.re, sk.im, { r: 2.2, fill: 'var(--bm-chart-outline)', opacity: 0.5 });
      }
    }

    readValue.node?.set(fmtComplex(s));
    const last = lastTermModulus(series, z, terms);
    readTerm.node?.set(Number.isFinite(last) ? last.toExponential(1) : '∞');
    const lim = limsupEstimate(series);
    readLimsup.node?.set(Number.isFinite(lim) && lim > 0 ? (1 / lim).toFixed(2) : '—');
  };

  return lesson(
    {
      title: '圆内圆外',
      intro: '幂级数有一条边界：圆里越加越准，圆外越加越离谱。',
      seconds: [4.4, 4.6, 4.6],
      captions: [
        '只加前三项：圆里大致对，圆外已经开始跑偏。',
        '项数往上加，圆里的点迅速贴住极限。',
        '圆外的点反而越加越远 —— 收敛只在圆内成立。',
      ],
      pauseAtSegments: [0, 2],
      columns: 1,
      mountFigure(host) {
        const [left] = splitHost(host);
        plotA = new Plot(left, {
          width: 640,
          height: 460,
          xDomain: [-2.3, 2.3],
          yDomain: [-2.1, 2.1],
          equal: true,
          padding: [26, 30, 40, 44],
        });
        drawA(0);
      },
      mountPanel(host) {
        readN.node = readout(host, { label: '当前项数 N' });
        readBoundary.node = readout(host, { label: '收敛半径' });
        hint(host, '虚线是 $|z|=R$。圆内的点越加越稳，圆外的点越加越跑。');
        card(host, {
          title: '收敛半径',
          body: '半径由系数决定，与 $z$ 无关。圆内绝对收敛，圆外通项都不趋于零。',
          formula: 'R=\\frac{1}{\\limsup_{n\\to\\infty}\\sqrt[n]{|a_n|}}',
        });
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '换个级数看看',
      intro: '挑一个级数、拖一拖项数：$1/n!$ 的圆一直往外长，$n!$ 的圆一直缩。',
      seconds: [],
      captions: ['拖动探针位置与项数，观察部分和怎么走。'],
      columns: 1,
      mountFigure(host) {
        const [left] = splitHost(host);
        plotB = new Plot(left, {
          width: 560,
          height: 460,
          xDomain: [-2.3, 2.3],
          yDomain: [-2.1, 2.1],
          equal: true,
          padding: [22, 24, 36, 40],
        });
        drawB();
      },
      mountPanel(host) {
        readValue.node = readout(host, { label: '部分和 S_N(z)' });
        readTerm.node = readout(host, { label: '最后一项的模' });
        readLimsup.node = readout(host, { label: '由系数估出的 R' });
        hint(host, '把探针拖过虚线，部分和会从「稳」变成「跑」。');
        card(host, {
          title: '五个例子',
          body: '$\\sum z^n$、$\\sum z^n/n^2$ 的半径都是 1；$\\sum z^n/2^n$ 是 2；$\\sum z^n/n!$ 是 $\\infty$；$\\sum n!z^n$ 是 0。',
        });
        slider(host, {
          label: '级数',
          min: 0,
          max: SERIES.length - 1,
          step: 1,
          value: 0,
          format: (v) => SERIES[Math.round(v)]?.label ?? '',
          onInput(value) {
            active = SERIES[Math.round(value)] ?? SERIES[0];
            drawB();
          },
        });
        slider(host, {
          label: '项数 N',
          min: 1,
          max: 30,
          step: 1,
          value: terms,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            terms = Math.round(value);
            drawB();
          },
        });
        slider(host, {
          label: '探针位置',
          min: 0.1,
          max: 2.2,
          step: 0.05,
          value: probe,
          format: (v) => v.toFixed(2),
          onInput(value) {
            probe = value;
            drawB();
          },
        });
        drawB();
      },
      update() {
        /* 无时间轴：交互驱动 */
      },
    },
  );
}
