/**
 * 可对角化
 *
 * 一句话：特征向量够用时，换到它们做坐标轴，矩阵就只剩对角线上
 * 两个伸缩倍数；不够用时，那个 1 在任何基下都消不掉。
 *
 * 第一节：A = [[3,1],[1,3]] —— 单位正方形 → 8×4 矩形，转 45° 后
 *         两个特征方向对齐坐标轴，矩阵变成 diag(4, 2)。
 * 第二节：剪切 A = [[1,1],[0,1]] —— 只有一个特征方向，
 *         Aⁿ = [[1,n],[0,1]]，剪切量随 n 线性增长。
 * 第三节：四个矩阵元随便拖，看判别式如何决定「有几个实特征方向」。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { badge, card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import type { VizContext } from '../types';
import { apply, blend, diagonalizable, eigen, mat, rotate, type Vec2 } from './math';

const A = mat(3, 1, 1, 3);
const SQ = Math.SQRT1_2;
/** 特征基：u₁ 沿 (1,1)，u₂ 沿 (1,−1) */
const U1: Vec2 = { x: SQ, y: SQ };
const U2: Vec2 = { x: SQ, y: -SQ };

const TIMER_BASIS = timing([2.6, 4.2, 3.6]);
const T_BASIS = TIMER_BASIS.ends;

const TIMER_SHEAR = timing([2.4, 4.4, 3.2]);
const T_SHEAR = TIMER_SHEAR.ends;
const T_SHEAR_ACT2 = TIMER_SHEAR.starts[2];
const T_SHEAR_END = TIMER_SHEAR.ends[2];

/** (a, b) → a u₁ + b u₂：特征基下的坐标 */
function combine(a: number, b: number): Vec2 {
  return { x: a * U1.x + b * U2.x, y: a * U1.y + b * U2.y };
}

function polygon(
  plot: Plot,
  points: readonly Vec2[],
  options: { fill: string; opacity?: number; stroke?: string; width?: number; dash?: string },
): void {
  const node = el('polygon', {
    points: points.map((v) => `${plot.sx(v.x).toFixed(2)},${plot.sy(v.y).toFixed(2)}`).join(' '),
    fill: options.fill,
    opacity: options.opacity ?? 1,
  });
  if (options.stroke) {
    node.setAttribute('stroke', options.stroke);
    node.setAttribute('stroke-width', String(options.width ?? 2));
    node.setAttribute('stroke-linejoin', 'round');
  }
  if (options.dash) node.setAttribute('stroke-dasharray', options.dash);
  plot.layer().append(node);
}

export function createViz() {
  let basisPlot: Plot | null = null;
  let shearPlot: Plot | null = null;
  let freePlot: Plot | null = null;
  let shearCtx: VizContext | null = null;
  let shearSlider: ReturnType<typeof slider> | null = null;
  let shearRead: ReturnType<typeof readout> | null = null;
  let shearMatrix: ReturnType<typeof readout> | null = null;

  const free = { a: 1.6, b: 0.9, c: 0.4, d: 0.8 };
  let freeReads: {
    l1: ReturnType<typeof readout>;
    l2: ReturnType<typeof readout>;
    disc: ReturnType<typeof readout>;
  } | null = null;
  let freeBadge: HTMLElement | null = null;

  // ── 第一节：换到特征基 ──────────────────────────────────
  const drawBasis = (t: number): void => {
    const plot = basisPlot;
    if (!plot) return;
    const { index, local } = phaseOf(t, T_BASIS);

    // 第一幕是单位阵（正方形还是正方形），第二幕连续拉成 A
    const p = index === 0 ? 0 : index === 1 ? smoothstep(0.02, 0.86, local) : 1;
    // 第三幕把整个画面转 −45°，让 u₁、u₂ 落到坐标轴上
    const turn = index === 2 ? smoothstep(0.02, 0.86, local) : 0;
    const spin = (-Math.PI / 4) * turn;
    const m = blend(A, p);
    const place = (v: Vec2): Vec2 => rotate(apply(m, v), spin);

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    // 特征基下的坐标网格：a = −1,0,1 与 b = −1,0,1
    const gridAlpha = 0.18 + 0.42 * p;
    for (const k of [-1, 0, 1]) {
      const a = place(combine(k, -1.25));
      const b = place(combine(k, 1.25));
      plot.segment([a.x, a.y], [b.x, b.y], {
        color: 'var(--bm-chart-fill)',
        width: 1,
        opacity: gridAlpha,
      });
      const c = place(combine(-1.25, k));
      const d = place(combine(1.25, k));
      plot.segment([c.x, c.y], [d.x, d.y], {
        color: 'var(--bm-chart-fill)',
        width: 1,
        opacity: gridAlpha,
      });
    }

    // 特征基下的单位正方形（在原坐标里是个菱形）
    const diamond = [combine(1, 0), combine(0, 1), combine(-1, 0), combine(0, -1)];
    polygon(
      plot,
      diamond.map(place),
      { fill: 'none', stroke: 'var(--bm-chart-outline)', width: 1.6, dash: '6 5' },
    );

    // 它被 A 拉成的矩形：8×4
    const rect = [combine(4, 0), combine(0, 2), combine(-4, 0), combine(0, -2)];
    const rectPoints = rect.map(place);
    polygon(plot, rectPoints, {
      fill: 'var(--bm-chart-area)',
      opacity: 0.55 * smoothstep(0.05, 0.5, p),
      stroke: 'var(--bm-chart-line)',
      width: 2.6,
    });

    // 两个特征方向（虚线，转正后就是坐标轴）
    const dirAlpha = index >= 1 ? smoothstep(0.1, 0.6, local) : 0;
    if (dirAlpha > 0.01) {
      for (const [u, name] of [
        [U1, 'u₁'],
        [U2, 'u₂'],
      ] as const) {
        const a = rotate({ x: -u.x * 4.6, y: -u.y * 4.6 }, spin);
        const b = rotate({ x: u.x * 4.6, y: u.y * 4.6 }, spin);
        plot.segment([a.x, a.y], [b.x, b.y], {
          color: 'var(--bm-chart-outline)',
          width: 1.4,
          dash: '5 5',
          opacity: dirAlpha * 0.9,
        });
        const tip = rotate({ x: u.x * 4.15, y: u.y * 4.15 }, spin);
        plot.text(tip.x, tip.y, name, {
          anchor: 'middle',
          size: 14,
          color: 'var(--bm-fg-strong)',
        });
      }
    }

    // 向量 v 与它的像 Av
    const v = combine(0.55, 0.85);
    const av = place(v);
    const vp = rotate(v, spin);
    plot.arrow([0, 0], [vp.x, vp.y], {
      color: 'var(--bm-chart-outline)',
      width: 2.2,
      label: 'v',
    });
    if (p > 0.02) {
      plot.arrow([0, 0], [av.x, av.y], {
        color: 'var(--bm-accent)',
        width: 2.6,
        label: 'Av',
      });
    }

    // 第三幕的伸缩倍数
    if (index === 2 && turn > 0.6) {
      plot.text(3.45, 0.34, 'λ₁ = 4', { anchor: 'start', size: 15, color: 'var(--bm-fg-strong)' });
      plot.text(0.16, 1.62, 'λ₂ = 2', { anchor: 'start', size: 15, color: 'var(--bm-fg-strong)' });
      plot.text(-4.35, 4.15, 'P⁻¹AP = diag(4, 2)', {
        anchor: 'start',
        size: 14,
        color: 'var(--bm-fg-default)',
      });
    }
  };

  // ── 第二节：剪切不可对角化 ──────────────────────────────
  const drawShear = (t: number): void => {
    const plot = shearPlot;
    if (!plot) return;
    const { index, local } = phaseOf(t, T_SHEAR);

    // 剪切量：第一幕 0，第二幕连续到 1，第三幕按幂次 n 增长
    const n = index === 2 ? 1 + 7 * local : index === 1 ? smoothstep(0.02, 0.86, local) : 0;
    const m = mat(1, n, 0, 1);

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    // 网格：竖线 x = k 被推成斜线 x = k + n y
    for (const k of [-3, -2, -1, 0, 1, 2, 3]) {
      plot.segment([k + n * -3.4, -3.4], [k + n * 3.4, 3.4], {
        color: 'var(--bm-chart-fill)',
        width: 1,
        opacity: 0.42,
      });
    }
    for (const k of [-3, -2, -1, 0, 1, 2, 3]) {
      plot.segment([-3.4 + n * k, k], [3.4 + n * k, k], {
        color: 'var(--bm-chart-fill)',
        width: 1,
        opacity: 0.42,
      });
    }

    // 单位正方形 → 平行四边形
    const square = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1 + n, y: 1 },
      { x: n, y: 1 },
    ];
    polygon(plot, square, {
      fill: 'var(--bm-chart-area)',
      opacity: 0.85,
      stroke: 'var(--bm-chart-line)',
      width: 2.4,
    });

    // e₁ 不动，e₂ 被推成 (1, 1)
    const e1 = apply(m, { x: 1, y: 0 });
    const e2 = apply(m, { x: 0, y: 1 });
    plot.arrow([0, 0], [e1.x, e1.y], {
      color: 'var(--bm-chart-outline)',
      width: 2.2,
      label: 'Ae₁',
    });
    if (index < 2) {
      plot.arrow([0, 0], [e2.x, e2.y], {
        color: 'var(--bm-accent)',
        width: 2.6,
        label: 'Ae₂',
      });
    }

    // 唯一的不变方向：e₁
    plot.segment([-3.4, 0], [3.4, 0], {
      color: 'var(--bm-chart-outline)',
      width: 1.2,
      dash: '5 5',
      opacity: 0.8,
    });
    plot.text(3.15, 0.22, '不变方向', {
      anchor: 'end',
      size: 13,
      color: 'var(--bm-fg-muted)',
    });

    if (index === 2) {
      plot.text(-3.3, 3.2, `Aⁿ = [[1, ${n.toFixed(1)}], [0, 1]]`, {
        anchor: 'start',
        size: 14,
        color: 'var(--bm-fg-default)',
      });
    }

    shearSlider?.set(Math.round(n * 10) / 10);
    shearRead?.set(n.toFixed(1));
    shearMatrix?.set(`[[1, ${n.toFixed(1)}], [0, 1]]`);
  };

  // ── 第三节：拖四个矩阵元 ────────────────────────────────
  const drawFree = (): void => {
    const plot = freePlot;
    if (!plot) return;
    const m = mat(free.a, free.b, free.c, free.d);
    const info = diagonalizable(m);
    const e = eigen(m);

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // 单位圆 → 椭圆
    const circle = Array.from({ length: 161 }, (_, i) => {
      const angle = (i / 160) * Math.PI * 2;
      return { x: Math.cos(angle), y: Math.sin(angle) };
    });
    plot.curve(
      circle.map((v) => {
        const w = apply(m, v);
        return [w.x, w.y] as [number, number];
      }),
      { color: 'var(--bm-chart-line)', width: 2.8 },
    );

    // 实特征方向
    if (e && info.reason !== 'complex') {
      const dirs =
        info.reason === 'defective' ? [e.v1] : info.reason === 'scalar' ? [] : [e.v1, e.v2];
      for (const v of dirs) {
        plot.segment([-2.6 * v.x, -2.6 * v.y], [2.6 * v.x, 2.6 * v.y], {
          color: 'var(--bm-chart-outline)',
          width: 1.8,
          dash: '6 5',
        });
      }
      if (info.reason === 'scalar') {
        plot.text(-2.8, 2.45, '每个方向都是特征方向', {
          anchor: 'start',
          size: 13,
          color: 'var(--bm-fg-muted)',
        });
      }
    }

    const trace = m.a + m.d;
    const disc = info.disc;
    if (disc >= 0) {
      const root = Math.sqrt(Math.max(0, disc));
      freeReads?.l1.set(((trace + root) / 2).toFixed(2));
      freeReads?.l2.set(((trace - root) / 2).toFixed(2));
    } else {
      const re = trace / 2;
      const im = Math.sqrt(-disc) / 2;
      freeReads?.l1.set(`${re.toFixed(2)} ± ${im.toFixed(2)}i`);
      freeReads?.l2.set('无实特征值');
    }
    freeReads?.disc.set(disc.toFixed(2));

    if (freeBadge) {
      freeBadge.textContent =
        info.reason === 'distinct'
          ? '可对角化：两个实特征方向'
          : info.reason === 'scalar'
            ? 'A = λI：每个方向都是特征方向'
            : info.reason === 'defective'
              ? '只有一条特征方向：不可对角化'
              : '无实特征方向：在 R 上不可对角化';
    }
  };

  return lesson(
    {
      title: '换到特征基',
      intro: '同一个线性变换，换一套坐标轴看，也许就只剩伸缩。',
      seconds: [2.6, 4.2, 3.6],
      captions: [
        '先在特征基里取一个单位正方形：它的两条边正是 u₁、u₂。',
        'A 把它拉成 8×4 的矩形：两个方向分别放大 4 倍和 2 倍。',
        '把坐标轴转到 u₁、u₂：矩阵只剩对角元，这就是对角化。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        basisPlot = new Plot(host, {
          width: 620,
          height: 560,
          xDomain: [-4.6, 4.6],
          yDomain: [-4.6, 4.6],
          equal: true,
        });
        drawBasis(0);
      },
      mountPanel(host) {
        card(host, {
          title: '这个矩阵',
          body: '实对称矩阵的特征方向互相垂直，所以可以选一组正交基。',
          formula: 'A=\\begin{pmatrix}3 & 1\\\\ 1 & 3\\end{pmatrix}',
        });
        readout(host, { label: 'λ₁（沿 u₁）', value: '4.00' });
        readout(host, { label: 'λ₂（沿 u₂）', value: '2.00' });
        readout(host, { label: 'det A', value: '8.00' });
        hint(host, '$u_1=\\frac{1}{\\sqrt2}(1,1)$，$u_2=\\frac{1}{\\sqrt2}(1,-1)$；$P^{-1}AP=\\operatorname{diag}(4,2)$。');
      },
      update(t) {
        drawBasis(t);
      },
    },
    {
      title: '特征向量不够时',
      intro: '剪切矩阵只有一个特征方向：另一个方向被推走，再也回不来。',
      seconds: [2.4, 4.4, 3.2],
      captions: [
        'e₁ 没被动过：A e₁ = e₁，它是唯一的不变方向。',
        'e₂ 被斜着推走：A e₂ = e₁ + e₂，多出来的水平分量就是剪切。',
        '反复作用 n 次，剪切量 n 线性增长：这个 1 在任何基下都消不掉。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        shearPlot = new Plot(host, {
          width: 620,
          height: 560,
          xDomain: [-3.6, 3.6],
          yDomain: [-3.6, 3.6],
          equal: true,
        });
        drawShear(0);
      },
      mountPanel(host, ctx) {
        shearCtx = ctx;
        card(host, {
          title: '剪切矩阵',
          body: '特征值 1 是二重的，但特征空间只有一维。',
          formula: 'A=\\begin{pmatrix}1 & 1\\\\ 0 & 1\\end{pmatrix},\\quad A^n=\\begin{pmatrix}1 & n\\\\ 0 & 1\\end{pmatrix}',
        });
        shearRead = readout(host, { label: '幂次 n' });
        shearMatrix = readout(host, { label: 'Aⁿ' });
        shearSlider = slider(host, {
          label: '幂次 n',
          min: 1,
          max: 8,
          step: 1,
          value: 1,
          onInput(value) {
            // 反向驱动进度：把播放头推到第三幕里 n 对应的位置
            const p = (value - 1) / 7;
            shearCtx?.setProgress(T_SHEAR_ACT2 + p * (T_SHEAR_END - T_SHEAR_ACT2));
          },
        });
        hint(host, '几何重数 1 < 代数重数 2，所以不能在 R 上对角化。');
        drawShear(0);
      },
      update(t) {
        drawShear(t);
      },
    },
    {
      title: '判别式说了算',
      intro: '拖动四个矩阵元：判别式的符号决定有几个实特征方向。',
      captions: ['Δ > 0 两个方向，Δ = 0 一个方向，Δ < 0 没有实方向。'],
      columns: 1,
      mountFigure(host) {
        freePlot = new Plot(host, {
          width: 620,
          height: 560,
          xDomain: [-3.4, 3.4],
          yDomain: [-3.4, 3.4],
          equal: true,
        });
        drawFree();
      },
      mountPanel(host) {
        freeReads = {
          l1: readout(host, { label: 'λ₁' }),
          l2: readout(host, { label: 'λ₂' }),
          disc: readout(host, { label: '判别式 Δ' }),
        };
        freeBadge = badge(host, 'accent');
        const bind = (key: 'a' | 'b' | 'c' | 'd') => (value: number): void => {
          free[key] = value;
          drawFree();
        };
        slider(host, { label: 'a', min: -2, max: 2, step: 0.01, value: free.a, onInput: bind('a') });
        slider(host, { label: 'b', min: -2, max: 2, step: 0.01, value: free.b, onInput: bind('b') });
        slider(host, { label: 'c', min: -2, max: 2, step: 0.01, value: free.c, onInput: bind('c') });
        slider(host, { label: 'd', min: -2, max: 2, step: 0.01, value: free.d, onInput: bind('d') });
        hint(host, 'Δ = (a − d)² + 4bc；Δ > 0 时两个实特征值一定给出两个线性无关的特征向量。');
        drawFree();
      },
      update() {
        // 无时间轴：滑杆驱动
      },
    },
  );
}
