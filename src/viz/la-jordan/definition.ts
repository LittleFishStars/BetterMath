/**
 * Jordan 标准形
 *
 * 一句话：特征向量不够用时，矩阵里多出一个剪切块；
 * 它的幂次让「剪切 / 缩放」的比值随 n 无界增长。
 *
 * 第一节：J = [[2,1],[0,2]] = 2I + N，只有一个特征方向 e₁；
 *         A e₂ = e₁ + 2e₂，e₂ 被推走；Jⁿ/2ⁿ = [[1, n/2],[0,1]]。
 * 第二节：A_ε = 2I + εN —— ε = 0 可对角化，ε ≠ 0 立刻不可对角化，
 *         对角化不是闭条件。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { badge, card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import { apply, normalizedPower, type Vec2 } from './math';

const TIMER = timing([2.8, 4.8]);
const T = TIMER.ends;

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
  let powerPlot: Plot | null = null;
  let familyPlot: Plot | null = null;

  let powerReads: {
    n: ReturnType<typeof readout>;
    shear: ReturnType<typeof readout>;
  } | null = null;

  const fam = { n: 3, epsilon: 0.6 };
  let famReads: {
    shear: ReturnType<typeof readout>;
    eig: ReturnType<typeof readout>;
  } | null = null;
  let famBadge: HTMLElement | null = null;

  // ── 第一节：只有一个特征方向 ────────────────────────────
  const drawPower = (t: number): void => {
    const plot = powerPlot;
    if (!plot) return;
    const { index, local } = phaseOf(t, T);

    // 第一幕：矩阵本身；第二幕：除掉整体缩放 2ⁿ，只看剪切
    const n = index === 0 ? 1 : 1 + 7 * smoothstep(0.04, 0.9, local);
    const shearAmount = index === 0 ? 1 : n / 2;
    const m = index === 0 ? { a: 2, b: 1, c: 0, d: 2 } : normalizedPower(n, 1);

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    // 网格
    for (let k = -3; k <= 3; k += 1) {
      const a = apply(m, { x: k, y: -3.2 });
      const b = apply(m, { x: k, y: 3.2 });
      plot.segment([a.x, a.y], [b.x, b.y], {
        color: 'var(--bm-chart-fill)',
        width: 1,
        opacity: 0.38,
      });
      const c = apply(m, { x: -3.2, y: k });
      const d = apply(m, { x: 3.2, y: k });
      plot.segment([c.x, c.y], [d.x, d.y], {
        color: 'var(--bm-chart-fill)',
        width: 1,
        opacity: 0.38,
      });
    }

    // 单位正方形 → 平行四边形
    const unit: Vec2[] = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    polygon(plot, unit, {
      fill: 'none',
      stroke: 'var(--bm-fg-a22)',
      width: 1.2,
      dash: '4 4',
    });
    polygon(plot, unit.map((v) => apply(m, v)), {
      fill: 'var(--bm-chart-area)',
      stroke: 'var(--bm-chart-line)',
      width: 2.2,
    });

    // 唯一的不变方向 e₁
    plot.segment([-4.4, 0], [4.4, 0], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '6 5',
      opacity: 0.9,
    });

    // e₂ 被推走：A e₂ = e₁ + 2e₂（第一幕）；归一化后是 (1, n/2)
    const ae2 = apply(m, { x: 0, y: 1 });
    if (index === 0) {
      plot.arrow([0, 0], [0, 1], {
        color: 'var(--bm-chart-outline)',
        width: 2,
        label: 'e₂',
      });
      plot.segment([0, 0], [1, 0], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '4 4',
      });
      plot.segment([1, 0], [1, 2], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '4 4',
      });
    }
    plot.arrow([0, 0], [ae2.x, ae2.y], {
      color: 'var(--bm-accent)',
      width: 2.8,
      label: index === 0 ? 'Ae₂' : 'Aⁿe₂ / 2ⁿ',
    });

    plot.text(-4.3, 0.28, '不变方向 e₁', {
      anchor: 'start',
      size: 13,
      color: 'var(--bm-fg-muted)',
    });

    if (index === 1) {
      plot.text(-4.3, 4.15, `Aⁿ / 2ⁿ = [[1, ${shearAmount.toFixed(2)}], [0, 1]]`, {
        anchor: 'start',
        size: 14,
        color: 'var(--bm-fg-default)',
      });
      plot.text(1.1, shearAmount * 0.5 + 0.15, `n = ${n.toFixed(1)}`, {
        anchor: 'start',
        size: 13,
        color: 'var(--bm-fg-muted)',
      });
    }

    powerReads?.n.set(n.toFixed(1));
    powerReads?.shear.set(shearAmount.toFixed(2));
  };

  // ── 第二节：对角化不是闭条件 ────────────────────────────
  const drawFamily = (): void => {
    const plot = familyPlot;
    if (!plot) return;
    const s = (fam.n * fam.epsilon) / 2;
    const m = normalizedPower(fam.n, fam.epsilon);

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    const unit: Vec2[] = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    polygon(plot, unit, {
      fill: 'none',
      stroke: 'var(--bm-fg-a22)',
      width: 1.2,
      dash: '4 4',
    });
    polygon(plot, unit.map((v) => apply(m, v)), {
      fill: 'var(--bm-chart-area)',
      stroke: 'var(--bm-chart-line)',
      width: 2.4,
    });

    // ε = 0 时每个方向都不变；ε ≠ 0 时只剩 e₁
    plot.segment([-1.4, 0], [4.8, 0], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '6 5',
      opacity: 0.9,
    });
    const ae2 = apply(m, { x: 0, y: 1 });
    plot.arrow([0, 0], [ae2.x, ae2.y], {
      color: 'var(--bm-accent)',
      width: 2.6,
      label: 'A_εⁿ e₂ / 2ⁿ',
    });
    plot.text(-1.3, 2.25, fam.epsilon < 1e-9 ? '每个方向都是特征方向' : '只剩 e₁ 一个特征方向', {
      anchor: 'start',
      size: 13,
      color: 'var(--bm-fg-muted)',
    });

    famReads?.shear.set(s.toFixed(2));
    famReads?.eig.set(fam.epsilon < 1e-9 ? '无穷多' : '1');
    if (famBadge) {
      famBadge.textContent =
        fam.epsilon < 1e-9 ? 'A_ε = 2I：可对角化' : 'ε ≠ 0：不可对角化';
    }
  };

  return lesson(
    {
      title: '缺一个特征向量',
      intro: '两个特征值都是 2，但特征方向只有一条：另一个方向被剪切推走。',
      seconds: [2.8, 4.8],
      captions: [
        'e₁ 是特征向量；e₂ 的像多出水平分量：A e₂ = e₁ + 2e₂。',
        '除掉整体缩放 2ⁿ：剪切量 n/2 随 n 线性增长，这个 1 消不掉。',
      ],
      columns: 1,
      mountFigure(host) {
        powerPlot = new Plot(host, {
          width: 640,
          height: 560,
          xDomain: [-4.6, 4.6],
          yDomain: [-4.6, 4.6],
          equal: true,
        });
        drawPower(0);
      },
      mountPanel(host) {
        card(host, {
          title: 'Jordan 块',
          body: 'J = 2I + N，N 是幂零的：N² = 0。',
          formula: 'J=\\begin{pmatrix}2 & 1\\\\ 0 & 2\\end{pmatrix},\\quad J^n=\\begin{pmatrix}2^n & n\\,2^{n-1}\\\\ 0 & 2^n\\end{pmatrix}',
        });
        powerReads = {
          n: readout(host, { label: '幂次 n', value: '1.0' }),
          shear: readout(host, { label: '超对角元', value: '1.00' }),
        };
        hint(host, '特征值 2 的代数重数是 2，几何重数只有 1。');
        drawPower(0);
      },
      update(t) {
        drawPower(t);
      },
    },
    {
      title: '对角化不是闭条件',
      intro: '把超对角元 ε 从 0 拖开：矩阵立刻从「数乘」变成不可对角化。',
      captions: ['ε = 0 时 A_ε = 2I；ε 只要不为 0，特征方向就只剩一条。'],
      columns: 1,
      mountFigure(host) {
        familyPlot = new Plot(host, {
          width: 640,
          height: 560,
          xDomain: [-1.8, 5.4],
          yDomain: [-2.6, 2.6],
          equal: true,
        });
        drawFamily();
      },
      mountPanel(host) {
        card(host, {
          title: '一族矩阵',
          body: 'A_ε = 2I + εN；ε = 0 时可对角化，ε ≠ 0 时只有一个特征方向。',
          formula: 'A_\\varepsilon=\\begin{pmatrix}2 & \\varepsilon\\\\ 0 & 2\\end{pmatrix}',
        });
        famReads = {
          shear: readout(host, { label: '归一化剪切量 nε / 2' }),
          eig: readout(host, { label: '特征方向数' }),
        };
        famBadge = badge(host, 'accent');
        slider(host, {
          label: '幂次 n',
          min: 0,
          max: 6,
          step: 1,
          value: fam.n,
          onInput(value) {
            fam.n = value;
            drawFamily();
          },
        });
        slider(host, {
          label: '超对角元 ε',
          min: 0,
          max: 1,
          step: 0.01,
          value: fam.epsilon,
          onInput(value) {
            fam.epsilon = value;
            drawFamily();
          },
        });
        hint(host, 'ε 任意小都不行：不可对角化的矩阵可以在任意近处找到。');
        drawFamily();
      },
      update() {
        // 无时间轴：滑杆驱动
      },
    },
  );
}
