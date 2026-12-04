/**
 * 函数极限的 ε-δ 定义
 *
 * 一句话：极限不是「靠近时看起来像」，而是「随便你给多小的 ε，
 * 我都能交出一个 δ，让窗口里整段曲线待在 ε 带里」。
 *
 * 两节：
 *   一、自己拖 ε 与 δ —— 把 implication 画成两个窗口，越界的那段用暖色标出来
 *   二、ε 一路缩小 —— δ_max 在双对数图上跟着缩，斜率 1 说明 δ ~ ε/|f′(x₀)|
 */
import { fmt, phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { el, h, scale } from '../svg';
import type { VizContext, VizDefinition } from '../types';
import { LIMIT, X0, deltaMax, f, maxDeviation, violationSpans, witness } from './math';

const A_X: [number, number] = [1.55, 2.45];
const A_Y: [number, number] = [2.2, 5.8];

const B_X: [number, number] = [-3, 0];
const B_Y: [number, number] = [-4.2, 0.3];
const B_W = 720;
const B_H = 440;
const B_PAD = { left: 66, right: 28, top: 34, bottom: 58 } as const;

/** 第二节的三幕：ε 各缩一个数量级（1 → 0.1 → 0.01 → 0.001） */
const B_SEG_SECONDS = [3.0, 3.4, 3.2];
const B_TIMER = timing(B_SEG_SECONDS);
const B_ENDS = B_TIMER.ends;

const bx = scale([B_X[0], B_X[1]], [B_PAD.left, B_W - B_PAD.right]);
const by = scale([B_Y[0], B_Y[1]], [B_H - B_PAD.bottom, B_PAD.top]);

const SUP: Record<string, string> = {
  '-1': '⁻¹',
  '-2': '⁻²',
  '-3': '⁻³',
  '-4': '⁻⁴',
  '-5': '⁻⁵',
  '-6': '⁻⁶',
};

/** 10^k 的简短写法，给双对数图的刻度用 */
function pow10Label(k: number): string {
  if (k === 0) return '1';
  return `10${SUP[String(k)] ?? `^${k}`}`;
}

function tickText(x: number, y: number, content: string, opts: { anchor?: 'start' | 'middle' | 'end'; size?: number } = {}): SVGTextElement {
  const node = el('text', {
    x,
    y,
    'text-anchor': opts.anchor ?? 'middle',
    class: 'kit-plot__text',
    'font-size': opts.size ?? 11,
    fill: 'var(--bm-fg-muted)',
  });
  node.textContent = content;
  return node;
}

export function createViz(): VizDefinition {
  let plotA: Plot | null = null;
  let eps = 0.1;
  let delta = 0.05;

  let outDeltaMax: ReturnType<typeof readout> | null = null;
  let outDeviation: ReturnType<typeof readout> | null = null;
  let outVerdict: ReturnType<typeof readout> | null = null;

  const syncReads = (): void => {
    const dmax = deltaMax(eps);
    outDeltaMax?.set(fmt(dmax, 4));
    outDeviation?.set(fmt(maxDeviation(delta), 4));
    outVerdict?.set(delta <= dmax + 1e-9 ? '✓ 整段落在 ε 带里' : '✗ 有 x 跳出 ε 带');
  };

  const drawA = (): void => {
    const plot = plotA;
    if (!plot) return;
    const [xa, xb] = A_X;
    const [ya, yb] = A_Y;
    const ok = delta <= deltaMax(eps) + 1e-9;

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y' });

    // δ 窗口：竖着的一条带
    plot.rect(X0 - delta, ya, 2 * delta, yb - ya, {
      fill: 'var(--bm-brand-a07)',
      rx: 0,
    });
    // ε 带：横着的一条带
    plot.rect(xa, LIMIT - eps, xb - xa, 2 * eps, {
      fill: 'var(--bm-chart-area)',
      rx: 0,
    });

    // 越界的曲线段：暖色，只有它代表「误差」
    for (const [fromV, toV] of violationSpans(delta, eps)) {
      // 右段贴着 ε 带的上沿，左段贴着下沿
      plot.area(f, {
        from: fromV,
        to: toV,
        baseline: fromV >= X0 ? LIMIT + eps : LIMIT - eps,
        fill: 'var(--bm-chart-gap)',
      });
    }

    plot.curve(f, { from: xa, to: xb, width: 3 });

    // x₀ 与两个 ε 边界
    plot.segment([X0, ya], [X0, yb], {
      color: 'var(--bm-chart-outline)',
      width: 1,
      dash: '4 5',
    });
    plot.text(xa + 0.012, LIMIT + eps, 'L+ε', { anchor: 'start', size: 11, color: 'var(--bm-fg-muted)' });
    plot.text(xa + 0.012, LIMIT - eps, 'L−ε', { anchor: 'start', size: 11, color: 'var(--bm-fg-muted)' });
    plot.text(xa + 0.012, LIMIT, 'L', { anchor: 'start', size: 11, color: 'var(--bm-fg-muted)' });
    plot.text(X0, ya + 0.22, `x₀ = ${X0}`, { size: 12, color: 'var(--bm-fg-muted)' });

    // δ 括号放在图顶的空白区
    const bracketY = yb - 0.18;
    plot.segment([X0 - delta, bracketY], [X0 + delta, bracketY], {
      color: 'var(--bm-fg-muted)',
      width: 1.2,
    });
    for (const side of [-1, 1]) {
      plot.segment([X0 + side * delta, bracketY], [X0 + side * delta, bracketY - 0.16], {
        color: 'var(--bm-fg-muted)',
        width: 1.2,
      });
    }
    plot.text(X0, bracketY + 0.3, `δ = ${fmt(delta, 3)}`, {
      size: 12,
      color: 'var(--bm-fg-default)',
    });

    plot.dot(X0, LIMIT, { r: 4.5, fill: 'var(--bm-chart-dot)' });

    // 反例：见证点 + 它到 ε 带的距离
    if (!ok) {
      const w = witness(delta);
      plot.segment([w.x, LIMIT], [w.x, f(w.x)], {
        color: 'var(--bm-status-warning)',
        width: 1.5,
        dash: '3 3',
      });
      plot.dot(w.x, f(w.x), {
        r: 5,
        fill: 'var(--bm-status-warning)',
        label: `偏差 ${fmt(w.deviation, 3)}`,
        labelAt: w.x > X0 ? 'right' : 'left',
      });
    }

    syncReads();
  };

  // ── 第二节：δ_max 随 ε 缩小 ──────────────────────────
  let svgB: SVGSVGElement | null = null;
  let gB: SVGGElement | null = null;
  let overlayB: HTMLElement | null = null;
  let outEps: ReturnType<typeof readout> | null = null;
  let outDeltaB: ReturnType<typeof readout> | null = null;
  let ctxRef: VizContext | null = null;

  const drawB = (t: number): void => {
    const g = gB;
    if (!g) return;
    // ε 每一幕缩一个数量级：1 → 0.1 → 0.01 → 0.001
    // （说明文字里报的 δ_max 就是这几个 ε 对应的值）
    const { index, local } = phaseOf(t, B_ENDS);
    const eps = 10 ** -(index + local);
    const dmax = deltaMax(eps);
    const u = Math.log10(eps);
    const v = Math.log10(dmax);
    const frag = document.createDocumentFragment();

    // 网格与坐标轴
    for (let k = -3; k <= 0; k += 1) {
      const x = bx(k);
      frag.append(
        el('line', {
          x1: x, y1: by(B_Y[0]), x2: x, y2: by(B_Y[1]),
          stroke: 'var(--bm-chart-grid)', 'stroke-width': 1,
        }),
        tickText(x, by(B_Y[0]) + 18, pow10Label(k)),
      );
    }
    for (let k = -4; k <= 0; k += 1) {
      const y = by(k);
      frag.append(
        el('line', {
          x1: bx(B_X[0]), y1: y, x2: bx(B_X[1]), y2: y,
          stroke: 'var(--bm-chart-grid)', 'stroke-width': 1,
        }),
        tickText(bx(B_X[0]) - 12, y + 4, pow10Label(k), { anchor: 'end' }),
      );
    }
    frag.append(
      el('line', {
        x1: bx(B_X[0]), y1: by(B_Y[0]), x2: bx(B_X[1]) + 10, y2: by(B_Y[0]),
        stroke: 'var(--bm-chart-axis)', 'stroke-width': 1.4,
      }),
      el('line', {
        x1: bx(B_X[0]), y1: by(B_Y[0]), x2: bx(B_X[0]), y2: by(B_Y[1]) - 8,
        stroke: 'var(--bm-chart-axis)', 'stroke-width': 1.4,
      }),
    );
    frag.append(
      tickText(bx(0) + 6, by(B_Y[0]) + 40, 'ε（对数）', { anchor: 'end', size: 12 }),
      tickText(bx(B_X[0]) - 8, by(B_Y[1]) - 14, 'δ_max', { anchor: 'end', size: 12 }),
    );

    // δ_max 曲线
    const curve: string[] = [];
    for (let i = 0; i <= 140; i += 1) {
      const e = 10 ** (-3 + (3 * i) / 140);
      const d = deltaMax(e);
      curve.push(`${i === 0 ? 'M' : 'L'}${bx(Math.log10(e)).toFixed(1)},${by(Math.log10(d)).toFixed(1)}`);
    }
    frag.append(
      el('path', {
        d: curve.join(' '),
        fill: 'none',
        stroke: 'var(--bm-chart-line)',
        'stroke-width': 2.8,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      }),
    );

    // 渐近线 δ ≈ ε / 4：双对数下也是一条直线，斜率 1
    const slope = Math.log10(0.25);
    frag.append(
      el('path', {
        d: `M${bx(-3)},${by(-3 + slope)} L${bx(0)},${by(slope)}`,
        fill: 'none',
        stroke: 'var(--bm-chart-outline)',
        'stroke-width': 1.4,
        'stroke-dasharray': '6 5',
      }),
    );
    frag.append(tickText(bx(-1.1), by(-1.1 + slope) - 10, 'δ ≈ ε/4', { anchor: 'start', size: 11 }));

    // 当前 ε 的十字准线
    frag.append(
      el('line', {
        x1: bx(u), y1: by(B_Y[0]), x2: bx(u), y2: by(v),
        stroke: 'var(--bm-chart-outline)', 'stroke-width': 1, 'stroke-dasharray': '3 4',
      }),
      el('line', {
        x1: bx(B_X[0]), y1: by(v), x2: bx(u), y2: by(v),
        stroke: 'var(--bm-chart-outline)', 'stroke-width': 1, 'stroke-dasharray': '3 4',
      }),
      el('circle', { cx: bx(u), cy: by(v), r: 5, fill: 'var(--bm-chart-dot)' }),
    );
    frag.append(
      tickText(bx(u), by(v) - 14, `ε=${eps.toPrecision(2)}  δ=${dmax.toPrecision(2)}`, {
        anchor: u > -0.7 ? 'end' : 'start',
        size: 11,
      }),
    );

    g.replaceChildren(frag);

    outEps?.set(eps.toPrecision(2));
    outDeltaB?.set(dmax.toPrecision(3));

    const conclude = t > 0.92;
    if (overlayB) {
      overlayB.style.opacity = conclude ? '1' : '0';
      overlayB.style.visibility = conclude ? 'visible' : 'hidden';
    }
    if (svgB) svgB.style.opacity = conclude ? '0.22' : '1';
    ctxRef?.setPanelColumns(conclude ? 0 : 1);
  };

  return lesson(
    {
      title: '一、把 ε 与 δ 摆到同一个窗口里',
      intro: '极限说的是：不管你把 ε 收得多窄，我总能给一个 δ，让窗口里整段曲线都待在这条带子里。',
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 720,
          height: 460,
          xDomain: A_X,
          yDomain: A_Y,
        });
        drawA();
      },
      mountPanel(host) {
        slider(host, {
          label: 'ε（允许的误差）',
          min: 0.02,
          max: 1,
          step: 0.005,
          value: eps,
          format: (v) => v.toFixed(3),
          onInput: (value) => {
            eps = value;
            drawA();
          },
        });
        slider(host, {
          label: 'δ（试探的窗口半径）',
          min: 0.002,
          max: 0.3,
          step: 0.001,
          value: delta,
          format: (v) => v.toFixed(3),
          onInput: (value) => {
            delta = value;
            drawA();
          },
        });
        outDeltaMax = readout(host, { label: 'δ_max（这个 ε 最多能给多大）' });
        outDeviation = readout(host, { label: '窗口内最大偏差' });
        outVerdict = readout(host, { label: '判定' });
        hint(host, '要验证的是 $0<|x-2|<\\delta \\Rightarrow |x^2-4|<\\varepsilon$。');
        syncReads();
      },
      update() {
        // 无时间轴：滑杆驱动
      },
      captions: ['拖 ε 与 δ：δ 一旦超过 δ_max，就有 x 贴着 2 却跳出 ε 带。'],
    },
    {
      title: '二、ε 一路缩小，δ 跟着缩',
      intro: '把 ε 从 1 压到 0.001，看看 δ_max 在双对数坐标里怎么走。',
      seconds: B_SEG_SECONDS,
      captions: [
        'ε 从 1 缩到 0.1，δ_max 从 0.236 落到 0.0248。',
        '再缩到 0.01：δ_max 只剩 0.00250，几乎是一条斜率 1 的直线。',
        '不管 ε 多小，都能解出一个 δ —— 这就是极限。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        svgB = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${B_W} ${B_H}`,
          role: 'img',
          'aria-label': 'δ_max 随 ε 变化的双对数曲线',
        });
        gB = el('g', {});
        svgB.append(gB);
        host.append(svgB);

        overlayB = h('div', { class: 'kit-overlay' });
        overlayB.style.opacity = '0';
        overlayB.style.visibility = 'hidden';
        host.append(overlayB);
        card(overlayB, {
          title: '定义',
          body: '每个 $\\varepsilon>0$ 都配一个 $\\delta>0$。',
          formula:
            '\\forall\\varepsilon>0\\ \\exists\\delta>0:\\ 0<|x-x_0|<\\delta\\Rightarrow|f(x)-L|<\\varepsilon',
        });
        card(overlayB, {
          title: '这里的具体算法',
          body: '$f(x)=x^2$，$x_0=2$，$L=4$，解 $|x^2-4|<\\varepsilon$ 即可。',
          formula:
            '\\delta_{\\max}=\\min\\{2-\\sqrt{4-\\varepsilon},\\ \\sqrt{4+\\varepsilon}-2\\}',
        });
        card(overlayB, {
          title: '小 ε 时的斜率',
          body: 'δ_max 与 ε 同阶：$\\delta\\approx\\varepsilon/|f\'(2)|=\\varepsilon/4$。',
        });
        drawB(0);
      },
      mountPanel(host, ctx) {
        ctxRef = ctx;
        outEps = readout(host, { label: 'ε（当前）' });
        outDeltaB = readout(host, { label: 'δ_max(ε)' });
        hint(host, '双对数坐标下，幂函数是一条直线；斜率就是它的「阶」。');
        drawB(0);
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
