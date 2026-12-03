/**
 * 逆矩阵与初等变换
 *
 * 一句话：把 [A | I] 的两块绑在一起做同样的行变换 ——
 * 左边的 A 被消成 I 的同时，右边那块记录下的正是 A⁻¹。
 *
 * 第一节是一个 2×2 例子的四步行变换动画；
 * 第二节把行列式拖到 0，看逆矩阵为什么在那一步消失。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { PALETTE, rgba } from '../kit/tokens';
import { el } from '../svg';
import { det2, factorText, reduceToIdentity, type ElimStep, type Mat2 } from './math';

const A: Mat2 = { a: 2, b: 1, c: 5, d: 3 };
const { steps } = reduceToIdentity(A);

const SEC1 = [3.2, 3.6, 3.0, 3.8];
const ENDS1 = timing(SEC1).ends;

const mix = (p: Mat2, q: Mat2, t: number): Mat2 => ({
  a: lerp(p.a, q.a, t),
  b: lerp(p.b, q.b, t),
  c: lerp(p.c, q.c, t),
  d: lerp(p.d, q.d, t),
});

const ROW = ['r₁', 'r₂'] as const;

function opText(step: ElimStep): string {
  const target = ROW[step.op.row];
  if (step.op.kind === 'scale') {
    return `${target} ← ${factorText(step.op.factor)}·${target}`;
  }
  const source = ROW[step.op.source];
  const sign = step.op.factor < 0 ? '−' : '+';
  return `${target} ← ${target} ${sign} ${factorText(step.op.factor)}·${source}`;
}

/* ── 版式 ─────────────────────────────────────────────── */
const VB_W = 560;
const Y0 = 108;
const CELL = 88;
const LEFT_X = 104;
const RIGHT_X = 350;
const SIZE = CELL * 2;

function bracket(x: number, side: 'left' | 'right'): SVGPathElement {
  const gap = 14;
  const d =
    side === 'left'
      ? `M ${x - gap} ${Y0 - 2} L ${x - gap - 10} ${Y0 - 2} L ${x - gap - 10} ${Y0 + SIZE + 2} L ${x - gap} ${Y0 + SIZE + 2}`
      : `M ${x + gap} ${Y0 - 2} L ${x + gap + 10} ${Y0 - 2} L ${x + gap + 10} ${Y0 + SIZE + 2} L ${x + gap} ${Y0 + SIZE + 2}`;
  return el('path', {
    d,
    fill: 'none',
    stroke: 'var(--bm-fg-default)',
    'stroke-width': 1.6,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  });
}

/* ── 第二节：接近奇异 ─────────────────────────────────── */
const EPS_MAX = 1;

export function createViz() {
  let root: SVGGElement | null = null;

  const drawInverse = (t: number): void => {
    const g = root;
    if (!g) return;
    g.replaceChildren();

    const { index, local } = phaseOf(t, ENDS1);
    const step = steps[Math.min(index, steps.length - 1)];
    const prevLeft = index === 0 ? A : steps[index - 1].left;
    const prevRight = index === 0 ? { a: 1, b: 0, c: 0, d: 1 } : steps[index - 1].right;
    const p = smoothstep(0.18, 0.92, local);
    const left = mix(prevLeft, step.left, p);
    const right = mix(prevRight, step.right, p);

    // 高亮正在被改动的那一行
    const bandAlpha = 0.5 * (1 - smoothstep(0.75, 1, local));
    for (const [x, alpha] of [
      [LEFT_X, bandAlpha],
      [RIGHT_X, bandAlpha],
    ] as const) {
      g.append(
        el('rect', {
          x,
          y: Y0 + step.op.row * CELL,
          width: SIZE,
          height: CELL,
          rx: 10,
          fill: 'var(--bm-chart-area)',
          opacity: alpha,
        }),
      );
    }

    // 两块的括号与数字
    for (const [x, m] of [
      [LEFT_X, left],
      [RIGHT_X, right],
    ] as const) {
      g.append(bracket(x, 'left'), bracket(x, 'right'));
      const values = [m.a, m.b, m.c, m.d];
      for (let i = 0; i < 2; i += 1) {
        for (let j = 0; j < 2; j += 1) {
          const value = values[i * 2 + j];
          const node = el('text', {
            x: x + CELL / 2 + j * CELL,
            y: Y0 + CELL / 2 + i * CELL + 12,
            'text-anchor': 'middle',
            'font-size': 34,
            fill: 'var(--bm-fg-strong)',
            'font-variant-numeric': 'tabular-nums',
          });
          node.textContent = Math.abs(value) < 1e-9 ? '0' : String(Number(value.toFixed(2)));
          g.append(node);
        }
      }
    }

    // 中间的竖线：两块是同一个矩阵的两半
    g.append(
      el('line', {
        x1: 316,
        y1: Y0 - 8,
        x2: 316,
        y2: Y0 + SIZE + 8,
        stroke: rgba(PALETTE.strong, 0.18),
        'stroke-width': 1.4,
        'stroke-dasharray': '4 6',
      }),
    );

    // 块名
    const labelLeft = el('text', {
      x: LEFT_X + SIZE / 2,
      y: Y0 - 24,
      'text-anchor': 'middle',
      'font-size': 16,
      fill: 'var(--bm-fg-muted)',
    });
    labelLeft.textContent = 'A';
    g.append(labelLeft);

    const done = index === steps.length - 1 && p > 0.8;
    const labelRight = el('text', {
      x: RIGHT_X + SIZE / 2,
      y: Y0 - 24,
      'text-anchor': 'middle',
      'font-size': 16,
      fill: done ? 'var(--bm-accent)' : 'var(--bm-fg-muted)',
      'font-weight': done ? 600 : 400,
    });
    labelRight.textContent = done ? 'A⁻¹' : 'I';
    g.append(labelRight);

    // 这一步做了什么
    const opNode = el('text', {
      x: VB_W / 2,
      y: 46,
      'text-anchor': 'middle',
      'font-size': 17,
      fill: 'var(--bm-fg-default)',
      opacity: 0.35 + 0.65 * smoothstep(0, 0.35, local),
    });
    opNode.textContent = opText(step);
    g.append(opNode);

    const note = el('text', {
      x: VB_W / 2,
      y: Y0 + SIZE + 44,
      'text-anchor': 'middle',
      'font-size': 13,
      fill: 'var(--bm-fg-muted)',
    });
    note.textContent = '两边做同一组行变换：左边被消成 I，右边记录下全部操作';
    g.append(note);
  };

  /* ── 第二节：交互 ─────────────────────────────────── */
  let plot: Plot | null = null;
  const params = { eps: 0.45 };
  let reads: {
    det: ReturnType<typeof readout>;
    ratio: ReturnType<typeof readout>;
    status: ReturnType<typeof readout>;
  } | null = null;

  const matrixOf = (eps: number): Mat2 => ({ a: 1, b: 2, c: 1, d: 2 + eps });

  const fillPolygon = (target: Plot, pts: [number, number][], fill: string, opacity: number): void => {
    const d =
      pts
        .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${target.sx(x).toFixed(2)} ${target.sy(y).toFixed(2)}`)
        .join(' ') + ' Z';
    target.root.append(el('path', { d, fill, opacity }));
  };

  const drawSingular = (): void => {
    const target = plot;
    if (!target) return;
    const eps = params.eps;
    const m = matrixOf(eps);
    const c1: [number, number] = [m.a, m.c];
    const c2: [number, number] = [m.b, m.d];
    const sum: [number, number] = [c1[0] + c2[0], c1[1] + c2[1]];

    target.clear();
    target.axes({ xLabel: 'x', yLabel: 'y' });

    // 单位正方形
    target.curve(
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
        [0, 0],
      ],
      { color: 'var(--bm-fg-a22)', width: 1.4, dash: '4 5' },
    );

    // 它的像：由两列张成的平行四边形，面积就是 det
    fillPolygon(target, [[0, 0], c1, sum, c2], 'var(--bm-chart-area)', 0.9);
    target.curve([[0, 0], c1, sum, c2, [0, 0]], {
      color: 'var(--bm-chart-line)',
      width: 2.6,
    });

    target.arrow([0, 0], c1, { color: 'var(--bm-chart-line)', width: 2.4 });
    target.arrow([0, 0], c2, { color: 'var(--bm-chart-outline)', width: 2.4 });
    target.text(c1[0] + 0.12, c1[1] - 0.18, 'c₁', { anchor: 'start', size: 14, color: 'var(--bm-fg-strong)' });
    target.text(c2[0] + 0.12, c2[1] - 0.18, 'c₂', { anchor: 'start', size: 14, color: 'var(--bm-fg-strong)' });

    target.textAt(320, 44, `det = ${Math.abs(eps) < 1e-9 ? '0' : eps.toFixed(2)}`, {
      size: 14,
      color: 'var(--bm-fg-muted)',
      weight: 600,
    });

    reads?.det.set(eps.toFixed(2));
    reads?.ratio.set(Math.abs(eps) < 1e-9 ? '∞' : (1 / eps).toFixed(1));
    reads?.status.set(Math.abs(eps) < 1e-9 ? '不可逆' : '可逆');
  };

  return lesson(
    {
      title: '把 A 化成 I',
      intro:
        '要求 $A^{-1}$，不必背公式：把 $[A\\,|\\,I]$ 的两半绑在一起做同样的行变换，左边消成 $I$ 时右边就是答案。',
      seconds: SEC1,
      captions: [
        '先把主元变成 $1$：$r_1\\leftarrow\\tfrac12 r_1$。',
        '再用新第一行消掉左下角：$r_2\\leftarrow r_2-5r_1$。',
        '第二个主元同样处理：$r_2\\leftarrow 2r_2$。',
        '回代消掉右上角：左边成 $I$，右边就是 $A^{-1}$。',
      ],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${VB_W} 340`,
          role: 'img',
          'aria-label': '用行变换求逆矩阵',
        });
        root = el('g', {});
        svg.append(root);
        host.append(svg);
        drawInverse(0);
      },
      mountPanel(host) {
        card(host, {
          title: '右边为什么是逆',
          body: '每一步行变换都是左乘一个初等矩阵 $E_k$；做完后有 $E_k\\cdots E_1A=I$。',
          formula:
            '\\begin{aligned}E_k\\cdots E_1A&=I\\\\ \\Rightarrow\\ E_k\\cdots E_1&=A^{-1}\\end{aligned}',
        });
        readout(host, { label: '本例的 det A', value: String(det2(A)) });
        hint(host, '右边那块相当于「操作记录本」：最后记下的就是全部操作的乘积。');
      },
      update(t) {
        drawInverse(t);
      },
    },
    {
      title: '当行列式趋于零',
      captions: ['拖动 ε：两列越来越平行，平行四边形被压扁；到 0 时就不可逆了。'],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 580,
          height: 540,
          xDomain: [-0.7, 3.7],
          yDomain: [-0.7, 4.4],
          equal: true,
        });
        drawSingular();
      },
      mountPanel(host) {
        card(host, {
          title: '逆矩阵的元素',
          body: '$\\varepsilon$ 越小，$1/\\varepsilon$ 越大 —— 逆矩阵的元素跟着爆炸。',
          formula:
            '\\begin{aligned}A&=\\begin{pmatrix}1&2\\\\1&2+\\varepsilon\\end{pmatrix}\\\\[2pt]A^{-1}&=\\frac{1}{\\varepsilon}\\begin{pmatrix}2+\\varepsilon&-2\\\\-1&1\\end{pmatrix}\\end{aligned}',
        });
        reads = {
          det: readout(host, { label: 'det A = ε' }),
          ratio: readout(host, { label: '逆矩阵的倍数 1/ε' }),
          status: readout(host, { label: '是否可逆' }),
        };
        slider(host, {
          label: 'ε（右下角与 2 的差）',
          min: 0,
          max: EPS_MAX,
          step: 0.01,
          value: params.eps,
          format: (value) => value.toFixed(2),
          onInput(value) {
            params.eps = value;
            drawSingular();
          },
        });
        hint(host, '两列共线时，平面被压成一条线 —— 这个映射没有逆。');
        drawSingular();
      },
    },
  );
}
