/**
 * 欧氏空间与连续映射
 *
 * 一句话：连续不是「一笔画得下来」，而是「每个开集的原像还是开集」。
 *
 * 第一节从开球讲起：球内每一点都能再放一个小球（内点），
 * 一旦把边界也圈进来，边界上的点无论球多小都会露到外面 —— 这就不是开集。
 * 第二节把同一套话搬到映射上：连续函数的开区间原像两端都空心，
 * 跳变函数则会把端点 0 一起吞进去。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import {
  formatPiece,
  isOpenSet,
  jumpAtZero,
  preimagePieces,
  steepContinuous,
  type Point,
  type PreimagePiece,
} from './math';

const P: Point = { x: 0.2, y: 0.05 };

/** 第一节：球邻域与开集 */
const TIMER_A = timing([2.8, 4.4, 3.8]);
/** 第二节：连续 = 开集的原像开 */
const TIMER_B = timing([3.0, 4.0, 3.6]);

const TWO_PI = Math.PI * 2;

export function createViz() {
  // ── 第一节 ──────────────────────────────────────────────
  let plotA: Plot | null = null;
  let eps = 1.25;
  const readMargin = { node: null as ReturnType<typeof readout> | null };

  /** 小球 B(q, r) 露在大圆盘 B(p, R) 外面那一段弧（恰好一段，跨 0 角时也不会断） */
  const outsideArc = (q: Point, r: number, R: number): Array<[number, number]> => {
    const steps = 240;
    const outside = (i: number): boolean => {
      const a = (i / steps) * TWO_PI;
      return Math.hypot(q.x + r * Math.cos(a) - P.x, q.y + r * Math.sin(a) - P.y) > R;
    };
    const inside = (i: number): boolean => !outside(i);
    // 露在外面的恰好是一段连续弧：从「内 → 外」的那一次跳变开始收集
    let start = -1;
    for (let i = 0; i < steps; i += 1) {
      if (inside(i) && outside(i + 1)) {
        start = (i + 1) % steps;
        break;
      }
    }
    if (start < 0) return [];
    const arc: Array<[number, number]> = [];
    for (let k = 0; k < steps; k += 1) {
      const i = (start + k) % steps;
      if (!outside(i)) break;
      const a = (i / steps) * TWO_PI;
      arc.push([q.x + r * Math.cos(a), q.y + r * Math.sin(a)]);
    }
    return arc;
  };

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    plot.clear();
    plot.axes({ grid: false, labels: false, xLabel: 'x', yLabel: 'y' });

    const radiusPx = Math.abs(plot.sx(P.x + eps) - plot.sx(P.x));
    const toPx = (len: number): number => Math.abs(plot.sx(P.x + len) - plot.sx(P.x));

    // 球本身：始终在；第二幕之后的边界点实验里退到背景
    plot.circle(P.x, P.y, radiusPx, {
      fill: 'var(--bm-chart-area)',
      stroke: 'var(--bm-chart-line)',
      width: 2.4,
      opacity: index === 2 ? 0.5 : 1,
    });
    plot.dot(P.x, P.y, { r: 5.5, fill: 'var(--bm-chart-dot)', label: 'p', labelAt: 'right' });

    if (index === 0) {
      // 一根转动的半径：ε 就是那个阈值
      const a = local * TWO_PI * 0.75 - 0.6;
      const tip: [number, number] = [P.x + eps * Math.cos(a), P.y + eps * Math.sin(a)];
      plot.segment([P.x, P.y], tip, {
        color: 'var(--bm-chart-outline)',
        width: 1.6,
        dash: '5 5',
      });
      plot.text(P.x + eps * 0.5 * Math.cos(a), P.y + eps * 0.5 * Math.sin(a) + 0.15, 'ε', {
        size: 14,
        color: 'var(--bm-fg-strong)',
        italic: true,
      });
      plot.dot(tip[0], tip[1], { r: 4, fill: 'var(--bm-chart-dot)', opacity: 0.85 });
      readMargin.node?.set('ε 以内的点全都在球里');
    }

    if (index === 1) {
      // 球内一点 q，以及它自己的小球：半径 = 到边界的余量
      const ang = -0.4 + local * 0.9;
      const rq = eps * (0.34 + 0.4 * Math.abs(Math.sin(local * Math.PI)));
      const q: Point = { x: P.x + rq * Math.cos(ang), y: P.y + rq * Math.sin(ang) };
      const delta = eps - rq;
      plot.segment([P.x, P.y], [q.x, q.y], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '4 5',
      });
      plot.circle(q.x, q.y, toPx(delta), {
        fill: 'var(--bm-brand-a18)',
        stroke: 'var(--bm-chart-line)',
        width: 1.8,
      });
      plot.dot(q.x, q.y, { r: 5, fill: 'var(--bm-chart-dot)', label: 'q', labelAt: 'top' });
      plot.text(P.x + (q.x - P.x) * 0.45 - 0.12, P.y + (q.y - P.y) * 0.45, '|p−q|', {
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      readMargin.node?.set(`δ = ${delta.toFixed(2)} > 0，q 是内点`);
    }

    if (index === 2) {
      // 边界上的点：小球无论多小，总有一段露在外面
      const rb = eps * (0.3 - 0.11 * smoothstep(0.15, 0.85, local));
      const ang = -1.15 + local * 0.5;
      const q: Point = { x: P.x + eps * Math.cos(ang), y: P.y + eps * Math.sin(ang) };
      const arc = outsideArc(q, rb, eps);
      if (arc.length > 2) {
        plot.curve(arc, { color: 'var(--bm-status-warning)', width: 3.2 });
      }
      plot.circle(q.x, q.y, toPx(rb), {
        stroke: 'var(--bm-status-warning)',
        width: 1.6,
        dash: '4 4',
      });
      plot.dot(q.x, q.y, {
        r: 5,
        fill: 'var(--bm-status-warning)',
        label: '边界点',
        labelAt: 'bottom',
      });
      readMargin.node?.set('δ = 0，q 在边界上，不是内点');
    }
  };

  // ── 第二节 ──────────────────────────────────────────────
  let plotB: Plot | null = null;
  let lo = 0.35;
  let hi = 1.5;
  const readPre = { node: null as ReturnType<typeof readout> | null };

  /** 把一段原像画成一条粗横条：实心端点属于原像，空心端点不属于 */
  const pieceBar = (plot: Plot, piece: PreimagePiece, y: number, color: string): void => {
    const height = 0.16;
    const mid = y + height / 2;
    plot.rect(piece.a, y, Math.max(1e-4, piece.b - piece.a), height, {
      fill: color,
      opacity: 0.85,
      rx: 6,
    });
    for (const [x, isIn] of [
      [piece.a, piece.aIn],
      [piece.b, piece.bIn],
    ] as const) {
      if (isIn) {
        plot.dot(x, mid, { r: 5.5, fill: 'var(--bm-chart-dot)' });
      } else {
        plot.circle(x, mid, 5.5, {
          fill: 'var(--bm-bg-canvas)',
          stroke: 'var(--bm-chart-dot)',
          width: 1.8,
        });
      }
    }
  };

  const drawB = (t: number): void => {
    const plot = plotB;
    if (!plot) return;
    const { index } = phaseOf(t, TIMER_B.ends);
    plot.clear();
    plot.axes({ grid: false, labels: true, xLabel: 'x', yLabel: 'y', xTicks: 4, yTicks: 4 });

    // 值域里的开区间 V：一条横带
    plot.rect(-2, lo, 4, hi - lo, { fill: 'var(--bm-chart-area)', opacity: 0.9, rx: 4 });
    for (const y of [lo, hi]) {
      plot.segment([-2, y], [2, y], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '6 5',
      });
    }
    plot.text(1.86, hi + 0.1, 'V', {
      anchor: 'end',
      size: 15,
      color: 'var(--bm-fg-strong)',
      italic: true,
    });

    const orange = 'var(--bm-status-warning)';

    if (index < 2) {
      const f = index === 0 ? steepContinuous : jumpAtZero;
      plot.curve(f, { from: -2, to: 2, color: 'var(--bm-chart-line)', width: 3 });
      const pieces = preimagePieces(f, lo, hi, -2, 2);

      for (const piece of pieces) {
        // 曲线与 V 的两个交界处，竖直引到下面的原像条
        for (const x of [piece.a, piece.b]) {
          plot.segment([x, Math.min(Math.max(f(x), lo), hi)], [x, -1.3], {
            color: 'var(--bm-chart-outline)',
            width: 1,
            dash: '3 5',
            opacity: 0.7,
          });
        }
        pieceBar(plot, piece, -1.62, 'var(--bm-chart-fill)');
        plot.text(piece.b + 0.08, -1.5, formatPiece(piece), {
          anchor: 'start',
          size: 13,
          color: 'var(--bm-fg-strong)',
        });
      }

      if (index === 1) {
        // 0 处的小球：左半边落在原像外面
        const rb = 0.2;
        const arc: Array<[number, number]> = [];
        for (let i = 0; i <= 120; i += 1) {
          const a = -Math.PI / 2 + (i / 120) * Math.PI;
          const x = rb * Math.cos(a);
          if (x < 0) arc.push([x, -1.54 + rb * Math.sin(a) * 0.6]);
        }
        if (arc.length > 2) plot.curve(arc, { color: orange, width: 2.6 });
        plot.circle(0, -1.54, Math.abs(plot.sx(rb) - plot.sx(0)), {
          stroke: orange,
          width: 1.4,
          dash: '3 4',
        });
        plot.text(-0.24, -1.86, '这段不在原像里', {
          anchor: 'end',
          size: 12,
          color: 'var(--bm-status-warning)',
        });
      }

      readPre.node?.set(
        pieces.length === 0
          ? '∅'
          : `${pieces.map((piece) => formatPiece(piece)).join(' ∪ ')}${
              isOpenSet(pieces) ? '（开集）' : '（不是开集）'
            }`,
      );
    } else {
      // 两个原像上下对照：同一根 x 轴，同一个 V
      plot.curve(steepContinuous, {
        from: -2,
        to: 2,
        color: 'var(--bm-chart-line)',
        width: 2.4,
        opacity: 0.4,
      });
      const jumpPieces = preimagePieces(jumpAtZero, lo, hi, -2, 2);
      const contPieces = preimagePieces(steepContinuous, lo, hi, -2, 2);
      for (const piece of jumpPieces) pieceBar(plot, piece, -1.42, 'var(--bm-chart-fill)');
      for (const piece of contPieces) pieceBar(plot, piece, -1.78, 'var(--bm-chart-outline)');
      plot.segment([0, -2.0], [0, -1.15], {
        color: 'var(--bm-chart-divider)',
        width: 1.2,
        dash: '2 4',
      });
      plot.text(-1.96, -1.3, '跳变 f', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
      plot.text(-1.96, -1.66, '连续 g', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      const jumpText = jumpPieces.map((piece) => formatPiece(piece)).join(' ∪ ') || '∅';
      const contText = contPieces.map((piece) => formatPiece(piece)).join(' ∪ ') || '∅';
      plot.text(0.12, -1.42, jumpText, {
        anchor: 'start',
        size: 13,
        color: 'var(--bm-fg-strong)',
      });
      plot.text(0.12, -1.78, contText, {
        anchor: 'start',
        size: 13,
        color: 'var(--bm-fg-strong)',
      });
      readPre.node?.set(`${jumpText}  vs  ${contText}`);
    }
  };

  return lesson(
    {
      title: '开球与内点',
      intro: '先把「近」说清楚：到 $p$ 的距离小于 $\\varepsilon$ 的点，构成一个开球。',
      seconds: [2.8, 4.4, 3.8],
      captions: [
        '开球 $B(p,\\varepsilon)$：到 $p$ 的距离严格小于 ε 的点。',
        '球内任取一点 $q$，都能再放一个小球 —— 球里没有「边界点」。',
        '一旦把边界圈进来，边界上的点无论小球多小都会露出去。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 600,
          height: 560,
          xDomain: [-2.5, 2.5],
          yDomain: [-2.5, 2.5],
          equal: true,
          padding: [24, 30, 40, 44],
        });
        drawA(0);
      },
      mountPanel(host) {
        slider(host, {
          label: '半径 ε',
          min: 0.5,
          max: 1.7,
          step: 0.01,
          value: eps,
          onInput(value) {
            eps = value;
            drawA(0);
          },
        });
        readMargin.node = readout(host, { label: '余量 δ = ε − |p−q|' });
        hint(host, '$\\delta>0$ 就是「球里每一点都是内点」的意思。');
        card(host, {
          title: '开集',
          body: '集合 $U$ 叫开集：$U$ 里每个点都有一个够小的球整个落在 $U$ 里。',
          formula: 'B(p,\\varepsilon)\\subset U',
        });
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '连续：开集的原像还是开集',
      intro: '把「近」换成开集来说：连续就是每个开集的原像都开。',
      seconds: [3.0, 4.0, 3.6],
      captions: [
        '连续函数：值域里开区间 $V$ 的原像，是一个开区间。',
        '同一个 $V$，换成 0 处跳变的函数：原像含了点 0，不再是开集。',
        '并排看：连续的那个两端空心，跳的那个多含一个端点。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 660,
          height: 520,
          xDomain: [-2, 2],
          yDomain: [-2.05, 2.35],
          padding: [26, 30, 52, 48],
        });
        drawB(0);
      },
      mountPanel(host) {
        slider(host, {
          label: 'V 的上端 b',
          min: 1.05,
          max: 2.05,
          step: 0.01,
          value: hi,
          onInput(value) {
            hi = value;
            drawB(0);
          },
        });
        readPre.node = readout(host, { label: '原像 f⁻¹(V)' });
        hint(host, '实心端点在原像里，空心端点不在 —— 开与不开就差这一点。');
        card(host, {
          title: '等价定义',
          body: '$f$ 连续，当且仅当每个开集的原像都开。',
          formula: 'f^{-1}(V)\\ \\text{开}',
        });
      },
      update(t) {
        drawB(t);
      },
    },
  );
}