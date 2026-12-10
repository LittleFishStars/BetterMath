/**
 * 排列组合与二项式系数
 *
 * 一句话：讲顺序地挑，方法数是 n(n−1)…；不讲的，把重复的排列除回去就是组合数。
 * 而组合数恰好是 $(a+b)^n$ 展开时的系数 —— 它数的是「从 n 个括号里挑 k 个出 b」。
 *
 * 三幕：
 *   0  数格子   6 人挑 2 人当正副组长：一格一种排法，30 格；划掉镜像的一半，剩 15 组
 *   1  加法     杨辉三角里每一格 = 肩上两格之和，因为第 n 个括号要么出 b、要么出 a
 *   2  收束     第 n 行相加正好是 2^n（每个括号二选一）；换成 (a−b)^n，奇数位翻到轴下，和变 0
 *
 * 第一幕把人数钉死在 6：说明文字里的 30 和 15 必须和图上的格子对得上。
 * 后面两幕跟着滑杆走，说明文字只说结构（一格 = 两格之和、这一行相加 = 2^n），
 * 具体数字由画面自己报。
 */
import { clamp01, fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, type ReadoutHandle, type SliderHandle } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { VizContext } from '../types';
import { combination, pascalRow, permutation } from './math';

const TIMER = timing([4.4, 5.6, 4.6]);
const ENDS = TIMER.ends;
const T0 = ENDS[0];
const T1 = ENDS[1];

/** 第一幕固定看 6 个人：说明文字写的 30 与 15 才能和图上的格子一一对上 */
const EXAMPLE_N = 6;

/**
 * 绘图区的世界坐标：x ∈ [0, 7.2]、y ∈ [0, 4.6]。
 * 两个方向每单位都约 81px —— 方块不会画成扁的。
 */
const GRID_CELL = 0.5;
const GRID_X = 0.85;
const GRID_Y = 0.6;

interface GridCell {
  readonly i: number;
  readonly j: number;
  readonly rank: number;
}

/** 第一幕的 30 个格子：i = 先挑的人，j = 后挑的人（i ≠ j） */
const GRID_CELLS: readonly GridCell[] = (() => {
  const out: Array<{ i: number; j: number; rank: number }> = [];
  for (let i = 0; i < EXAMPLE_N; i += 1) {
    for (let j = 0; j < EXAMPLE_N; j += 1) {
      if (i !== j) out.push({ i, j, rank: 0 });
    }
  }
  // 按 i+j 斜着扫过去，铺格子时像一行一行填满
  out.sort((a, b) => a.i + a.j - (b.i + b.j) || a.i - b.i);
  out.forEach((cell, index) => {
    cell.rank = index;
  });
  return out;
})();

export function createViz() {
  let plot: Plot | null = null;
  let readPerm: ReadoutHandle | null = null;
  let readComb: ReadoutHandle | null = null;
  let sliderN: SliderHandle | null = null;
  let ctxRef: VizContext | null = null;
  let lastT = 0;

  /** 用户选的人数：第一幕不用它（钉在 6），后两幕跟着它走 */
  let userN = EXAMPLE_N;

  /** 唯一的真源：图形、读数、滑杆都读它 */
  const nOf = (t: number): number => (t <= T0 + 1e-9 ? EXAMPLE_N : userN);

  // ── 幕 0：6×6 的格子，划掉镜像的一半 ──────────────────────
  const drawGrid = (p: Plot, local: number): void => {
    // 格子铺在 [0, 6] 见方，单独设一次视野（后面两幕各有各的坐标）
    p.setDomain([0, 7.2], [0, 4.6]);
    const total = EXAMPLE_N * (EXAMPLE_N - 1);
    const pairs = combination(EXAMPLE_N, 2);
    const grow = smoothstep(0, 0.42, local);
    const fold = smoothstep(0.46, 0.82, local);
    const shown = grow * GRID_CELLS.length;

    for (const cell of GRID_CELLS) {
      const appear = clamp01(shown - cell.rank);
      if (appear <= 0.02) continue;
      const x = GRID_X + cell.i * GRID_CELL;
      const y = GRID_Y + cell.j * GRID_CELL;
      // i > j 是镜像格：(甲,乙) 与 (乙,甲) 是同一组人
      const mirror = cell.i > cell.j;
      p.rect(x + 0.04, y + 0.04, GRID_CELL - 0.08, GRID_CELL - 0.08, {
        fill: 'var(--bm-chart-fill)',
        opacity: appear * 0.85 * (mirror ? 1 - 0.8 * fold : 1),
        rx: 3,
      });
      if (mirror && fold > 0.02) {
        p.rect(x + 0.04, y + 0.04, GRID_CELL - 0.08, GRID_CELL - 0.08, {
          fill: 'none',
          stroke: 'var(--bm-chart-outline)',
          strokeWidth: 1,
          dash: '3 3',
          opacity: appear * 0.7 * fold,
          rx: 3,
        });
      }
    }

    // 行号、列号：第几个人
    for (let i = 0; i < EXAMPLE_N; i += 1) {
      p.textAt(p.sx(GRID_X + i * GRID_CELL + GRID_CELL / 2), p.sy(GRID_Y + EXAMPLE_N * GRID_CELL) + 16, String(i + 1), {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
      p.textAt(p.sx(GRID_X) - 12, p.sy(GRID_Y + i * GRID_CELL + GRID_CELL / 2) + 4, String(i + 1), {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 两块计数：讲顺序 30 格，不讲顺序 15 组。用文字+一条浅色横条分节，不用 border
    const bx = p.sx(GRID_X + EXAMPLE_N * GRID_CELL) + 44;
    const topRow = p.sy(GRID_Y + EXAMPLE_N * GRID_CELL) + 40;
    p.textAt(bx, topRow, '排法（讲顺序）', { size: 12, color: 'var(--bm-fg-muted)' });
    p.textAt(bx, topRow + 22, `${total} 格`, { size: 14, weight: 600, color: 'var(--bm-fg-default)' });
    p.rect(bx, p.sy(GRID_Y + 1.6) - 0.05, 3.2, 0.05, {
      fill: 'var(--bm-chart-area)',
      opacity: 0.85 * fold,
      rx: 1,
    });
    if (fold > 0.05) {
      p.textAt(bx, p.sy(GRID_Y + 1.45), '组合（不讲顺序）', { size: 12, color: 'var(--bm-fg-muted)' });
    }
    if (fold > 0.35) {
      p.textAt(bx, p.sy(GRID_Y + 0.75), `${pairs} 组`, { size: 14, weight: 600, color: 'var(--bm-accent)' });
    }
  };

  // ── 幕 1：杨辉三角，一格 = 肩上两格之和 ──────────────────
  const drawTriangle = (p: Plot, n: number, local: number): void => {
    const DX = 0.44;
    const DY = 0.42;
    const cx = 3.3;
    const topY = 3.9;
    // 视野跟着 n 收：n=6 时三角形只有 2.6 宽，用固定视野会缩成一小团
    const halfW = (n / 2) * DX + 1.0;
    p.setDomain([cx - halfW, cx + halfW], [topY - n * DY - 0.9, topY + 0.6]);
    // 取中间那一格演示：它正好由上一行的两格汇成
    const hk = Math.floor((n + 1) / 2);
    const arrowP = smoothstep(0.6, 0.86, local);

    for (let r = 0; r <= n; r += 1) {
      const appear = smoothstep(r * 0.08, r * 0.08 + 0.14, local);
      if (appear <= 0.02) continue;
      pascalRow(r).forEach((value, k) => {
        const x = cx + (k - r / 2) * DX;
        const y = topY - r * DY;
        const hot = r === n && k === hk;
        if (hot && arrowP > 0.02) {
          p.circle(x, y, 16, { fill: 'var(--bm-chart-area)', opacity: arrowP });
        }
        p.textAt(p.sx(x), p.sy(y) + 4, String(value), {
          anchor: 'middle',
          size: hot ? 13 : 12,
          weight: hot ? 600 : 400,
          color: hot && arrowP > 0.5 ? 'var(--bm-accent)' : 'var(--bm-fg-default)',
        });
      });
    }

    if (arrowP <= 0.02 || n < 2) return;

    // 上一行的两格 → 这一格。左边是「第 n 个括号出 b」，右边是「出 a」
    const target = { x: cx + (hk - n / 2) * DX, y: topY - n * DY };
    const parents = [
      { x: cx + (hk - 1 - (n - 1) / 2) * DX, y: topY - (n - 1) * DY },
      { x: cx + (hk - (n - 1) / 2) * DX, y: topY - (n - 1) * DY },
    ];
    for (const parent of parents) {
      const ex = parent.x + (target.x - parent.x) * arrowP;
      const ey = parent.y + (target.y - parent.y) * arrowP;
      p.arrow([parent.x, parent.y], [ex, ey], {
        color: 'var(--bm-accent)',
        width: 1.6,
        head: 7,
        opacity: 0.9,
      });
    }
  };

  // ── 幕 2：第 n 行的柱子，加号换减号后翻到轴下 ──────────────
  const drawBars = (p: Plot, n: number, local: number): void => {
    const row = pascalRow(n);
    const peak = Math.max(...row);
    const down = smoothstep(0.5, 0.82, local);
    const grow = smoothstep(0, 0.34, local);

    p.setDomain([-0.7, n + 0.7], [-peak * (0.12 + 1.4 * down), peak * 1.42]);
    p.axes({ xLabel: 'k', grid: true, xTicks: n + 1, yTicks: 4 });

    let sum = 0;
    row.forEach((value, k) => {
      const appear = clamp01(grow * 1.5 - k * 0.07);
      // 奇数位带减号：down 走满后整根柱子翻到 x 轴下面
      const h = value * appear * (k % 2 === 0 ? 1 : 1 - 2 * down);
      sum += h;
      if (Math.abs(h) < 0.05) return;
      const positive = h > 0;
      // 负号只靠「翻到轴下」表达；柱子仍然填实（用虚线框会被读成「缺失/出错」）
      p.rect(k - 0.32, 0, 0.64, h, {
        fill: 'var(--bm-chart-fill)',
        opacity: positive ? 0.9 : 0.42,
        rx: 3,
      });
      p.textAt(p.sx(k), positive ? p.sy(h) - 8 : p.sy(h) + 15, positive ? String(value) : `−${value}`, {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    });

    // 放在右上角：左下角是坐标轴刻度，写在那儿会互相压
    p.textAt(632, 30, '系数之和', { anchor: 'end', size: 11, color: 'var(--bm-fg-muted)' });
    p.textAt(632, 52, fmt(sum, 0), { anchor: 'end', size: 15, weight: 600, color: 'var(--bm-accent)' });
  };

  const draw = (t: number): void => {
    const p = plot;
    if (!p) return;
    lastT = t;
    const { index, local } = phaseOf(t, ENDS);
    const n = nOf(t);

    p.clear();
    if (index === 0) drawGrid(p, local);
    else if (index === 1) drawTriangle(p, n, local);
    else drawBars(p, n, local);

    readPerm?.set(String(permutation(n, 2)));
    readComb?.set(String(combination(n, 2)));
    sliderN?.set(n);
  };

  /** 面板改了人数：把进度推到「三角已经画满」的幕尾，否则改了 n 图上没反应 */
  const afterParam = (): void => {
    if (ctxRef) ctxRef.setProgress(Math.max(ctxRef.progress, T1));
    draw(lastT);
  };

  return lesson({
    title: '排列组合与二项式系数',
    intro:
      '从 6 个人里挑 2 个当正副组长，有 30 种排法；改成「只选 2 个人去值日」，' +
      '答案就只剩 15 —— 差掉的那一半，就是「顺序」。',
    seconds: [4.4, 5.6, 4.6],
    captions: [
      '6 人挑 2 人：讲顺序有 6×5=30 格，划掉镜像的一半，只剩 15 组。',
      '三角里每格 = 肩上两格之和：两条箭头就是「选 $b$」与「不选 $b$」。',
      '第 $n$ 行的柱子加起来 = $2^n$；换成 $(a-b)^n$，隔一根翻到轴下，和变 0。',
    ],
    pauseAtSegments: [0, 1],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 660,
        height: 440,
        xDomain: [0, 7.2],
        yDomain: [0, 4.6],
        padding: [26, 30, 46, 50],
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      ctxRef = ctx;
      card(host, {
        title: '二项式系数',
        body: '展开 $(a+b)^n$ 时，每个括号要么出 $a$、要么出 $b$；图上那两条箭头就是这两种走法，所以一格 = 肩上两格之和。',
        formula: '(a+b)^n=\\sum_{k=0}^{n}\\binom{n}{k}a^{n-k}b^{k}',
      });
      readPerm = readout(host, { label: '排列 A(n,2)' });
      readComb = readout(host, { label: '组合 C(n,2)' });
      sliderN = slider(host, {
        label: '人数 n',
        min: 3,
        max: 8,
        step: 1,
        value: EXAMPLE_N,
        format: (v) => String(Math.round(v)),
        onInput(value) {
          userN = Math.round(value);
          afterParam();
        },
      });
      hint(host, '拖 $n$ 换个规模：格子、三角、柱子会一起变。');
      draw(0);
    },
    update(t) {
      draw(t);
    },
  });

}
