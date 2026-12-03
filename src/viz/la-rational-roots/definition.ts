/**
 * 有理根与 Eisenstein 判别
 *
 * 一句话：有理根只可能在「分子整除常数项、分母整除首项」的有限个分数里；
 * 而 Eisenstein 反过来 —— 系数摆对位置，多项式干脆就没有有理根。
 *
 * 第一节拿 2x³ − 3x² − 8x + 12 走一遍试根：候选 16 个，试到第 3 个才命中。
 * 第二节把 quartic 的系数交给读者拖，用 p 进指数（p 能整除几次）当判据。
 */
import { clamp01, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import {
  eisenstein,
  evaluate,
  fracText,
  polyText,
  rationalCandidates,
  valuation,
  type Poly,
} from './math';

/** 2x³ − 3x² − 8x + 12 = (x−2)(2x−3)(x+2) */
const F: Poly = [12, -8, -3, 2];
const CANDIDATES = rationalCandidates(2, 12);
const ROOTS = [-2, 1.5, 2];
const IN_VIEW = CANDIDATES.filter((v) => v > -2.4 && v < 2.9);

const SECONDS = [3.0, 3.8, 4.6];
const TIMER = timing(SECONDS);
const T_ENDS = TIMER.ends;

const isRoot = (value: number): boolean =>
  ROOTS.some((root) => Math.abs(root - value) < 1e-9);

export function createViz() {
  let plot: Plot | null = null;

  const drawCurve = (t: number): void => {
    const target = plot;
    if (!target) return;
    const { index, local } = phaseOf(t, T_ENDS);

    const curveIn = index === 0 ? smoothstep(0, 0.4, local) : 1;
    const marks = index === 0 ? 0 : index === 1 ? smoothstep(0.1, 0.85, local) : 1;
    const sweep = index <= 1 ? 0 : smoothstep(0.04, 0.8, local);

    target.clear();
    target.axes({ xLabel: 'x', yLabel: 'y' });
    target.curve((x) => evaluate(F, x), {
      color: 'var(--bm-chart-line)',
      width: 3,
      opacity: curveIn,
    });

    // 候选点：贴在 x 轴上方的一排小点；试过之后变暗
    const axisY = target.sy(0);
    IN_VIEW.forEach((value, i) => {
      const appear = clamp01((marks * (IN_VIEW.length + 1) - i) / 1.4);
      if (appear <= 0.01) return;
      const front = clamp01(sweep * (IN_VIEW.length + 1) - i);
      const root = isRoot(value);
      const alpha = appear * (root ? 1 : 1 - 0.72 * front);
      const cx = target.sx(value);

      target.root.append(
        el('circle', {
          cx,
          cy: axisY - 16,
          r: root && front > 0.5 ? 4.5 : 3.4,
          fill: root && front > 0.5 ? 'var(--bm-chart-dot)' : 'var(--bm-accent)',
          opacity: alpha,
        }),
      );

      if (root && front > 0.5) {
        target.root.append(
          el('circle', {
            cx,
            cy: axisY,
            r: 5,
            fill: 'var(--bm-chart-dot)',
            opacity: appear,
          }),
        );
        const label = el('text', {
          x: cx,
          y: axisY + 44,
          'text-anchor': 'middle',
          'font-size': 13,
          'font-weight': 600,
          fill: 'var(--bm-accent)',
          opacity: appear,
        });
        label.textContent = fracText(value);
        target.root.append(label);
      }
    });

    // 候选总数与命中数，画在屏幕坐标上
    target.textAt(20, 20, `候选 ${CANDIDATES.length} 个，画面上 ${IN_VIEW.length} 个`, {
      size: 13,
      color: 'var(--bm-fg-muted)',
      weight: 500,
    });
  };

  // ── 第二节：Eisenstein 判别 ────────────────────────────────
  const W = 760;
  const H = 500;
  const BASE_Y = 420;
  const UNIT = 55;
  const MAX_V = 4;

  let svg: SVGSVGElement | null = null;
  const coeffs = { b: 0, c: 0, d: 2, e: 4 };
  const primes = [2, 3, 5];
  let primeIndex = 0;
  let verdictRead: ReturnType<typeof readout> | null = null;

  const drawEisenstein = (): void => {
    const root = svg;
    if (!root) return;
    const p = primes[primeIndex] ?? 2;
    const poly: Poly = [coeffs.e, coeffs.d, coeffs.c, coeffs.b, 1];
    const status = eisenstein(poly, p);
    root.replaceChildren();

    const addText = (
      x: number,
      y: number,
      content: string,
      opts: { size?: number; color?: string; weight?: number; anchor?: 'start' | 'middle' | 'end' },
    ): void => {
      const node = el('text', {
        x,
        y,
        'text-anchor': opts.anchor ?? 'start',
        'font-size': opts.size ?? 20,
        fill: opts.color ?? 'var(--bm-fg-strong)',
        ...(opts.weight === undefined ? {} : { 'font-weight': opts.weight }),
      });
      node.textContent = content;
      root.append(node);
    };

    addText(40, 56, `f(x) = ${polyText(poly)}`, { size: 23 });
    addText(40, 86, '首项系数是 1：任何素数都整除不了它，这条前提自动满足', {
      size: 13,
      color: 'var(--bm-fg-muted)',
    });
    addText(40, 124, status.holds ? `p = ${p}：Eisenstein 成立 —— f 在有理数域上不可约` : `p = ${p}：不成立 —— ${status.reason}`, {
      size: 18,
      color: status.holds ? 'var(--bm-accent)' : 'var(--bm-status-warning)',
      weight: 600,
    });

    // 两条基准线：p 与 p²
    for (const [level, label] of [
      [1, `p = ${p}`],
      [2, `p² = ${p * p}`],
    ] as const) {
      const y = BASE_Y - level * UNIT;
      root.append(
        el('line', {
          x1: 96,
          y1: y,
          x2: 726,
          y2: y,
          stroke: 'var(--bm-chart-divider)',
          'stroke-width': 1.2,
          'stroke-dasharray': '6 6',
          opacity: 0.6,
        }),
      );
      addText(728, y + 5, label, { size: 12, color: 'var(--bm-fg-muted)' });
    }

    // 四根柱子：p 能整除几次
    const columns = [
      { k: 3, name: 'x³', value: coeffs.b },
      { k: 2, name: 'x²', value: coeffs.c },
      { k: 1, name: 'x', value: coeffs.d },
      { k: 0, name: '1', value: coeffs.e },
    ];
    columns.forEach((column, i) => {
      const cx = 170 + i * 160;
      const v = valuation(column.value, p);
      const shown = Math.min(v, MAX_V);
      const height = Number.isFinite(shown) ? shown * UNIT : MAX_V * UNIT;
      const ok = column.k === 0 ? v === 1 : v >= 1;
      const color = ok ? 'var(--bm-accent)' : 'var(--bm-status-warning)';
      // 0 被 p 整除无穷多次：柱子画满但压淡，别让它比真正的判定还抢眼
      const solid = Number.isFinite(v);

      // 柱底的一小块底纹，让「0 次」也看得出来是 0
      root.append(
        el('rect', {
          x: cx - 45,
          y: BASE_Y - 2,
          width: 90,
          height: 4,
          rx: 2,
          fill: 'var(--bm-brand-a08)',
        }),
      );
      if (height > 0) {
        root.append(
          el('rect', {
            x: cx - 45,
            y: BASE_Y - height,
            width: 90,
            height,
            rx: 10,
            fill: color,
            opacity: solid ? (ok ? 0.42 : 0.3) : 0.16,
          }),
        );
      }
      const topY = BASE_Y - height - 12;
      addText(cx, topY, Number.isFinite(v) ? String(v) : '∞', {
        anchor: 'middle',
        size: 17,
        weight: 600,
        color,
      });
      addText(cx, BASE_Y + 26, column.name, { anchor: 'middle', size: 16, color: 'var(--bm-fg-default)' });
      addText(cx, BASE_Y + 50, `${column.value}`, {
        anchor: 'middle',
        size: 14,
        color: 'var(--bm-fg-muted)',
      });
      addText(cx, BASE_Y + 72, ok ? '✓' : '✗', {
        anchor: 'middle',
        size: 17,
        color,
        weight: 600,
      });
    });

    addText(40, 26, `p 在这些系数里能整除几次`, { size: 13, color: 'var(--bm-fg-muted)' });

    verdictRead?.set(
      status.holds ? `p = ${p} 成立：不可约` : `p = ${p} 不成立`,
    );
  };

  return lesson(
    {
      title: '候选只有这么几个',
      intro: '三次多项式最多三个根。可要说「根是有理数」，它只可能落在有限个分数里。',
      seconds: SECONDS,
      captions: [
        '曲线在三个地方穿过 x 轴 —— 它们都是有理数吗？',
        '分子整除 12、分母整除 2：候选只剩 16 个分数。',
        '按大小一路试下去，−2 就命中：$2x^3-3x^2-8x+12=(x-2)(2x-3)(x+2)$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 760,
          height: 470,
          xDomain: [-2.4, 2.9],
          yDomain: [-15, 16],
        });
        drawCurve(0);
      },
      mountPanel(host) {
        card(host, {
          title: '有理根定理',
          body: '分母只能来自首项，分子只能来自常数项。',
          formula: '\\frac{p}{q}:\\;p\\mid a_0,\\;q\\mid a_n',
        });
        readout(host, { label: '候选个数', value: String(CANDIDATES.length) });
        readout(host, { label: '命中的根', value: '2、3/2、−2' });
        hint(host, '候选有限，所以「逐个试根」是个能走完的算法 —— 只是一次只能降一次。');
        drawCurve(0);
      },
      update(t) {
        drawCurve(t);
      },
    },
    {
      title: '凑齐条件就不可约',
      captions: ['让每个低次系数都被 $p$ 整除、常数项只被 $p$ 整除一次。'],
      columns: 1,
      mountFigure(host) {
        svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': 'Eisenstein 判别：各系数能被素数整除的次数',
        });
        host.append(svg);
        drawEisenstein();
      },
      mountPanel(host) {
        card(host, {
          title: 'Eisenstein 判别',
          body: '三条同时满足，$f$ 在有理数域上就不可约。',
          formula: 'p\\nmid a_n,\\;\\;p\\mid a_i\\,(i<n),\\;\\;p^2\\nmid a_0',
        });
        const bind = (key: 'b' | 'c' | 'd' | 'e') => (value: number): void => {
          coeffs[key] = value;
          drawEisenstein();
        };
        slider(host, {
          label: 'x 的系数 d',
          min: -12,
          max: 12,
          step: 1,
          value: coeffs.d,
          format: (v) => v.toFixed(0),
          onInput: bind('d'),
        });
        slider(host, {
          label: '常数项 e',
          min: -12,
          max: 12,
          step: 1,
          value: coeffs.e,
          format: (v) => v.toFixed(0),
          onInput: bind('e'),
        });
        slider(host, {
          label: 'x² 的系数 c',
          min: -12,
          max: 12,
          step: 1,
          value: coeffs.c,
          format: (v) => v.toFixed(0),
          onInput: bind('c'),
        });
        slider(host, {
          label: 'x³ 的系数 b',
          min: -12,
          max: 12,
          step: 1,
          value: coeffs.b,
          format: (v) => v.toFixed(0),
          onInput: bind('b'),
        });
        slider(host, {
          label: '素数 p',
          min: 0,
          max: 2,
          step: 1,
          value: primeIndex,
          format: (v) => String(primes[Math.round(v)] ?? 2),
          onInput(value) {
            primeIndex = Math.round(value);
            drawEisenstein();
          },
        });
        verdictRead = readout(host, { label: '结论' });
        hint(
          host,
          '现在 $p=2$ 差一步：常数项 $4$ 被 $4$ 整除。把它调成 $2$ 或 $6$，条件就齐了。',
        );
        drawEisenstein();
      },
      update() {
        drawEisenstein();
      },
    },
  );
}
