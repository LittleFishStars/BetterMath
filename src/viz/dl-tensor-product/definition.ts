/**
 * 张量积
 *
 * 一句话：把「双线性」变成「线性」的最小空间就是张量积，它的维数是两个因子维数之积。
 *
 * 第一节：V = W = ℝ²，纯张量 v⊗w 的四个分量是 v_i·w_j —— 四条乘法铺出一张 2×2 表。
 *   行列式恒为 0，所以纯张量在 4 维里只占 3 维；把 v⊗w 与 w⊗v 相加，det 才不为 0。
 * 第二节：泛性质 —— 任意双线性 B 都唯一地拆成 B = f ∘ ⊗，f 是 V⊗W 上的线性函数；
 *   于是双线性的 4 个系数，就是那个线性函数的 4 个分量。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { PALETTE, rgba } from '../kit/tokens';
import type { VizContext } from '../types';
import { blendTensor, det, entries, pureTensor, unit, type Mat2 } from './math';

const TENSOR_SECONDS = [3.4, 4.0, 3.6];
const TENSOR_TIMER = timing(TENSOR_SECONDS);
const T_ENDS = TENSOR_TIMER.ends;
const T_ACT_BLEND = T_ENDS[1] + 0.004;

const UNIVERSAL_SECONDS = [3.4, 4.2];
const UNIVERSAL_TIMER = timing(UNIVERSAL_SECONDS);
const U_ENDS = UNIVERSAL_TIMER.ends;

const CELL = 1.5;
const TABLE_X = -2.5;
const CIRCLE_X = 2.5;
const CIRCLE_Y = 0.15;
const CIRCLE_R = 1.15;

const BASIS = ['e₁⊗f₁', 'e₁⊗f₂', 'e₂⊗f₁', 'e₂⊗f₂'] as const;

function signed(value: number): string {
  return value.toFixed(2).replace('-', '−');
}

export function createViz() {
  // ── 第一节：四个格子 ──────────────────────────────────────
  let plotTable: Plot | null = null;
  let userAlpha = 0.9;
  let userBeta = 2.2;
  let tableRead: ReturnType<typeof readout> | null = null;
  let lastTableT = 0;
  let tableCtx: VizContext | null = null;

  const drawTable = (t: number): void => {
    const plot = plotTable;
    if (!plot) return;
    lastTableT = t;

    const { index, local } = phaseOf(t, T_ENDS);
    const alpha = index === 0 ? lerp(0.15, 0.9, smoothstep(0.05, 0.85, local)) : userAlpha;
    const beta = index === 0 ? lerp(0.15, 2.2, smoothstep(0.05, 0.85, local)) : userBeta;
    const lambda = index === 2 ? 0.5 * smoothstep(0.12, 0.88, local) : 0;

    const v = unit(alpha);
    const w = unit(beta);
    const pure = pureTensor(v, w);
    const swapped = pureTensor(w, v);
    const tensor: Mat2 = blendTensor(pure, swapped, lambda);
    const values = entries(tensor);

    plot.clear();

    // 2×2 的四个格子：一边是 v 的分量，一边是 w 的分量
    for (let i = 0; i < 2; i += 1) {
      for (let j = 0; j < 2; j += 1) {
        const x0 = TABLE_X - CELL + j * CELL;
        const yBottom = -i * CELL;
        const value = values[i * 2 + j];
        plot.rect(x0, yBottom, CELL, CELL, {
          fill: PALETTE.accent,
          opacity: 0.05 + 0.4 * Math.min(1, Math.abs(value)),
          rx: 12,
        });
        plot.text(x0 + CELL / 2, yBottom + CELL * 0.56, signed(value), {
          size: 21,
          color: 'var(--bm-fg-strong)',
        });
        plot.text(x0 + CELL / 2, yBottom + CELL * 0.2, BASIS[i * 2 + j], {
          size: 11,
          color: 'var(--bm-fg-muted)',
        });
      }
    }

    // 行标：v 的两个分量；列标：w 的两个分量
    plot.text(TABLE_X - CELL - 0.18, CELL - CELL / 2, `a=${signed(v[0]).replace('0.', '.')}`, {
      anchor: 'end',
      size: 13,
      color: 'var(--bm-accent)',
    });
    plot.text(TABLE_X - CELL - 0.18, -CELL / 2, `b=${signed(v[1]).replace('0.', '.')}`, {
      anchor: 'end',
      size: 13,
      color: 'var(--bm-accent)',
    });
    plot.text(TABLE_X - CELL / 2, CELL + 0.3, `c=${signed(w[0]).replace('0.', '.')}`, {
      size: 13,
      color: 'var(--bm-fg-muted)',
    });
    plot.text(TABLE_X + CELL / 2, CELL + 0.3, `d=${signed(w[1]).replace('0.', '.')}`, {
      size: 13,
      color: 'var(--bm-fg-muted)',
    });

    // 行列式：纯张量时恒为 0
    const determinant = det(tensor);
    plot.text(TABLE_X, -CELL - 0.55, `det = ${signed(determinant)}`, {
      size: 20,
      color: Math.abs(determinant) < 1e-3 ? 'var(--bm-fg-muted)' : 'var(--bm-accent)',
    });
    if (Math.abs(determinant) < 1e-3) {
      plot.text(TABLE_X, -CELL - 1.0, 'rank ≤ 1：还是纯张量', {
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    } else {
      plot.text(TABLE_X, -CELL - 1.0, 'rank = 2：要靠相加才拿得到', {
        size: 12,
        color: 'var(--bm-accent)',
      });
    }

    // 右边的两个单位向量
    plot.circle(CIRCLE_X, CIRCLE_Y, CIRCLE_R * (plot.sx(1) - plot.sx(0)), {
      stroke: 'var(--bm-chart-outline)',
      width: 1.2,
      dash: '4 5',
      opacity: 0.8,
    });
    plot.arrow([CIRCLE_X, CIRCLE_Y], [CIRCLE_X + v[0] * CIRCLE_R, CIRCLE_Y + v[1] * CIRCLE_R], {
      color: 'var(--bm-accent)',
      width: 2.4,
    });
    plot.arrow([CIRCLE_X, CIRCLE_Y], [CIRCLE_X + w[0] * CIRCLE_R, CIRCLE_Y + w[1] * CIRCLE_R], {
      color: 'var(--bm-fg-muted)',
      width: 2.4,
    });
    plot.text(CIRCLE_X + v[0] * CIRCLE_R * 1.16, CIRCLE_Y + v[1] * CIRCLE_R * 1.16, 'v', {
      size: 15,
      color: 'var(--bm-accent)',
    });
    plot.text(CIRCLE_X + w[0] * CIRCLE_R * 1.16, CIRCLE_Y + w[1] * CIRCLE_R * 1.16, 'w', {
      size: 15,
      color: 'var(--bm-fg-muted)',
    });
    plot.text(CIRCLE_X, CIRCLE_Y - CIRCLE_R - 1.5, 'v⊗w：把四个乘积铺进格子', {
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    // 第三幕：两项相加
    if (index === 2) {
      plot.text(CIRCLE_X, CIRCLE_Y - CIRCLE_R - 0.55, `T = (1−λ)·v⊗w + λ·w⊗v`, {
        size: 13,
        color: 'var(--bm-fg-strong)',
      });
      plot.text(CIRCLE_X, CIRCLE_Y - CIRCLE_R - 1.0, `λ = ${lambda.toFixed(2)}`, {
        size: 15,
        color: 'var(--bm-accent)',
      });
    }

    tableRead?.set(signed(determinant));
  };

  // ── 第二节：泛性质 ────────────────────────────────────────
  let plotDiagram: Plot | null = null;

  const drawDiagram = (t: number): void => {
    const plot = plotDiagram;
    if (!plot) return;
    const { index, local } = phaseOf(t, U_ENDS);

    const arcGrow = index === 0 ? smoothstep(0.08, 0.9, local) : 1;
    const arcFade = index === 0 ? 1 : 0.2;
    const facGrow = index === 0 ? 0 : smoothstep(0.12, 0.88, local);
    const showFac = facGrow > 0.02;

    plot.clear();

    const box = (x: number, width: number, label: string): void => {
      plot.rect(x, 0.42, width, 1.0, { fill: PALETTE.accent, opacity: 0.12, rx: 16 });
      plot.text(x + width / 2, 0.92, label, { size: 19, color: 'var(--bm-fg-strong)' });
    };
    box(-5.3, 2.2, 'V × W');
    box(-1.05, 2.1, 'V ⊗ W');
    box(3.3, 1.7, 'ℝ');

    // 双线性映射 B：一条绕开的弧线
    const arc: [number, number][] = [];
    const count = 90;
    const span = Math.round(count * arcGrow);
    for (let i = 0; i <= span; i += 1) {
      const s = (i / count) * 1;
      const mx = (1 - s) * (1 - s) * -4.2 + 2 * (1 - s) * s * 0.1 + s * s * 4.0;
      const my = (1 - s) * (1 - s) * 0.4 + 2 * (1 - s) * s * -1.35 + s * s * 0.4;
      arc.push([mx, my]);
    }
    if (arc.length >= 2) {
      plot.curve(arc, {
        color: PALETTE.muted,
        width: 2,
        dash: '6 5',
        opacity: arcFade,
      });
    }
    plot.text(0.1, -1.75, 'B：双线性', {
      size: 15,
      color: rgba(PALETTE.muted, arcFade),
    });

    // 分解：先 ⊗ 再 f
    if (showFac) {
      const from: [number, number] = [-3.05, 0.92];
      const to: [number, number] = [-1.15, 0.92];
      plot.arrow(from, [lerp(from[0], to[0], facGrow), to[1]], {
        color: PALETTE.accent,
        width: 2.2 + facGrow,
        opacity: facGrow,
      });
      plot.text(-2.1, 1.35, '⊗', {
        size: 18,
        color: rgba(PALETTE.accent, facGrow),
      });

      const from2: [number, number] = [1.15, 0.92];
      const to2: [number, number] = [3.25, 0.92];
      plot.arrow(from2, [lerp(from2[0], to2[0], facGrow), to2[1]], {
        color: PALETTE.accent,
        width: 2.2 + facGrow,
        opacity: facGrow,
      });
      plot.text(2.2, 1.35, 'f：线性', {
        size: 15,
        color: rgba(PALETTE.accent, facGrow),
      });

      plot.text(0.1, -2.25, 'B(v, w) = f(v ⊗ w)，且 M_ij = f(e_i ⊗ f_j)', {
        size: 15,
        color: rgba(PALETTE.default, facGrow),
      });
      plot.text(0.1, -2.68, '双线性的 4 个系数 = 线性函数 f 的 4 个分量 = dim(V⊗W)', {
        size: 13,
        color: rgba(PALETTE.muted, facGrow),
      });
    }
  };

  return lesson(
    {
      title: '四条乘法，四个格子',
      intro: 'V、W 都只有 2 维，它们的张量积却有 2×2 = 4 维。先把这 4 个数看清。',
      seconds: TENSOR_SECONDS,
      captions: [
        'v 的分量 a, b 与 w 的分量 c, d 两两相乘，铺满 2×2 的四个格子。',
        '拖两个角度：四个数一起变，可 $\\det=ad-bc$ 恒为 0 —— 纯张量只占 3 维。',
        '把 $v\\otimes w$ 与 $w\\otimes v$ 按比例相加，$\\det$ 不再为零：第 4 维要相加才补得上。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host, ctx) {
        tableCtx = ctx;
        plotTable = new Plot(host, {
          width: 760,
          height: 440,
          xDomain: [-5.2, 5.2],
          yDomain: [-2.9, 2.9],
          equal: true,
          padding: [16, 26, 44, 44],
        });
        drawTable(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '一行 4 个数就是一个张量',
          body: 'V⊗W 的基是 4 个 e_i⊗f_j，所以 4 个分量互不相关，维数 2×2 = 4。',
          formula: 'v\\otimes w=\\sum_{i,j}(v_iw_j)\\,e_i\\otimes f_j',
        });
        tableRead = readout(host, { label: 'det T', hint: '为 0 就是纯张量（秩 1）' });
        slider(host, {
          label: 'v 的方向 α',
          min: 0,
          max: Math.PI * 2,
          step: 0.01,
          value: userAlpha,
          onInput(value) {
            userAlpha = value;
            if (ctx.progress <= T_ACT_BLEND) ctx.setProgress(T_ACT_BLEND);
            drawTable(lastTableT);
          },
        });
        slider(host, {
          label: 'w 的方向 β',
          min: 0,
          max: Math.PI * 2,
          step: 0.01,
          value: userBeta,
          onInput(value) {
            userBeta = value;
            if (ctx.progress <= T_ACT_BLEND) ctx.setProgress(T_ACT_BLEND);
            drawTable(lastTableT);
          },
        });
        hint(host, '纯张量满足一个方程 $\\det=0$，所以只占 3 维；补上第 4 维只能靠相加。');
        drawTable(0);
      },
      update(t) {
        // 外壳在挂载时会被后一节声明的 0 栏盖掉，这里每帧重申一次（幂等）
        tableCtx?.setPanelColumns(1);
        drawTable(t);
      },
    },
    {
      title: '为什么这就是「张量积」',
      intro: '任何一个双线性映射，都会自动穿过张量积 —— 这就是它的泛性质。',
      seconds: UNIVERSAL_SECONDS,
      captions: [
        '双线性映射 B 一次吃两个向量：对每个变量各自线性。',
        '把它拆成「先做成张量、再作用线性 f」：B = f ∘ ⊗，而且这个 f 唯一。',
      ],
      columns: 0,
      mountFigure(host) {
        plotDiagram = new Plot(host, {
          width: 760,
          height: 420,
          xDomain: [-5.9, 5.9],
          yDomain: [-3.1, 1.9],
          padding: [16, 24, 20, 24],
        });
        drawDiagram(0);
      },
      update(t) {
        drawDiagram(t);
      },
    },
  );
}