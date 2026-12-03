/**
 * 乘积的行列式与秩
 *
 * 一句话：行列式是面积放大倍数，复合两次就乘两次；秩是像的维数，
 * 复合之后只会更小 —— 被「吃掉」的那部分，正好落在前一个映射的核里。
 *
 * 第一节用面积看 |AB| = |A||B|；
 * 第二节把 B 的像转进 ker A，看秩从 1 掉到 0。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { el } from '../svg';
import {
  det2,
  IDENTITY,
  mul,
  polygonOf,
  PROJECT_X,
  projection,
  rank2,
  type Mat2,
} from './math';

const A: Mat2 = { a: 1.5, b: 0.5, c: 0.2, d: 1.2 };
const B: Mat2 = { a: 0.8, b: -0.6, c: 0.6, d: 0.9 };
const AB = mul(A, B);

const DET_A = det2(A);
const DET_B = det2(B);
const DET_AB = det2(AB);

const SEC1 = [3.2, 3.6, 3.6];
const ENDS1 = timing(SEC1).ends;

const mix = (p: Mat2, q: Mat2, t: number): Mat2 => ({
  a: p.a + (q.a - p.a) * t,
  b: p.b + (q.b - p.b) * t,
  c: p.c + (q.c - p.c) * t,
  d: p.d + (q.d - p.d) * t,
});

function fillPolygon(target: Plot, pts: [number, number][], fill: string, opacity: number): void {
  const d =
    pts
      .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${target.sx(x).toFixed(2)} ${target.sy(y).toFixed(2)}`)
      .join(' ') + ' Z';
  target.root.append(el('path', { d, fill, opacity }));
}

export function createViz() {
  let plot: Plot | null = null;

  const drawArea = (t: number): void => {
    const target = plot;
    if (!target) return;
    const { index, local } = phaseOf(t, ENDS1);
    const p = smoothstep(0.1, 0.9, local);

    let current: Mat2;
    if (index === 0) current = mix(IDENTITY, B, p);
    else if (index === 1) current = mix(B, AB, p);
    else current = AB;

    target.clear();
    target.axes({ xLabel: 'x', yLabel: 'y' });

    // 单位正方形：面积 1，作为标尺
    target.curve([[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]], {
      color: 'var(--bm-fg-a22)',
      width: 1.4,
      dash: '4 5',
    });

    // 中间那一步：B 的像
    const ghost = index >= 1 ? 1 : 0;
    if (ghost > 0) {
      target.curve([...polygonOf(B), polygonOf(B)[0]], {
        color: 'var(--bm-chart-outline)',
        width: 1.8,
        dash: '6 5',
        opacity: 0.8,
      });
    }

    // 当前图形：面积 = |det|
    const poly = polygonOf(current);
    fillPolygon(target, poly, 'var(--bm-chart-area)', 0.85);
    target.curve([...poly, poly[0]], {
      color: 'var(--bm-chart-line)',
      width: 2.8,
    });

    // 面积账本
    target.textAt(24, 40, '单位正方形 · 面积 1', { size: 12, color: 'var(--bm-fg-muted)' });
    const ledger = [
      { on: true, text: `× |det B| = ${DET_B.toFixed(2)}` },
      { on: index >= 1, text: `× |det A| = ${DET_A.toFixed(2)}` },
      { on: index >= 2, text: `= |det AB| = ${Math.abs(DET_AB).toFixed(3)}` },
    ];
    ledger.forEach((line, i) => {
      if (!line.on) return;
      target.textAt(24, 62 + i * 20, line.text, { size: 13, color: 'var(--bm-fg-default)' });
    });

    // 当前面积
    target.textAt(24, 152, `面积 ${Math.abs(det2(current)).toFixed(3)}`, {
      size: 15,
      color: 'var(--bm-fg-strong)',
      weight: 600,
    });
  };

  /* ── 第二节：秩 ─────────────────────────────────────── */
  let rankPlot: Plot | null = null;
  const params = { deg: 55 };
  let reads: {
    rankAB: ReturnType<typeof readout>;
    overlap: ReturnType<typeof readout>;
  } | null = null;

  const drawRank = (): void => {
    const target = rankPlot;
    if (!target) return;
    const theta = (params.deg * Math.PI) / 180;
    const bMat = projection(theta);
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    const abRank = rank2(mul(PROJECT_X, bMat));
    const overlap = Math.abs(cos) < 1e-4 ? 1 : 0;

    target.clear();
    target.axes({ xLabel: 'x', yLabel: 'y', grid: false });

    // 单位圆：两张像都从它出发
    target.circle(0, 0, 132, {
      stroke: 'var(--bm-fg-a22)',
      width: 1.4,
      dash: '4 5',
    });

    // ker A：y 轴
    target.segment([0, -1.7], [0, 1.7], {
      color: 'var(--bm-chart-outline)',
      width: 2,
      dash: '7 6',
    });
    target.text(0.14, 1.58, 'ker A', { anchor: 'start', size: 13, color: 'var(--bm-fg-muted)' });

    // B 的像：沿 u 的一条线段
    target.segment([-cos, -sin], [cos, sin], {
      color: 'var(--bm-chart-line)',
      width: 4,
      opacity: 0.9,
    });
    target.text(cos * 1.06 + 0.1, sin * 1.06 + 0.12, 'B 的像', {
      anchor: 'start',
      size: 13,
      color: 'var(--bm-fg-strong)',
    });

    // AB 的像：再投影到 x 轴，长度缩到 |cos θ|
    const half = Math.abs(cos);
    if (half < 1e-3) {
      target.dot(0, 0, { r: 6, fill: 'var(--bm-chart-dot)' });
      target.text(0.14, -0.24, 'AB 的像缩成一点', {
        anchor: 'start',
        size: 13,
        color: 'var(--bm-fg-strong)',
      });
    } else {
      target.segment([-half, 0], [half, 0], {
        color: 'var(--bm-chart-dot)',
        width: 5,
      });
      target.text(half + 0.12, -0.24, 'AB 的像', {
        anchor: 'start',
        size: 13,
        color: 'var(--bm-fg-strong)',
      });
    }

    // 方向角
    target.text(0.62, 0.34, `θ = ${params.deg}°`, {
      anchor: 'start',
      size: 13,
      color: 'var(--bm-fg-muted)',
    });

    reads?.rankAB.set(String(abRank));
    reads?.overlap.set(String(overlap));
  };

  return lesson(
    {
      title: '面积被放大几次',
      intro: '行列式是面积放大的倍数。复合两个变换，面积会怎么变？',
      seconds: SEC1,
      captions: [
        '单位正方形面积是 $1$。$B$ 把它变成一个平行四边形，面积 $1.08$。',
        '再叠上 $A$：面积又乘 $1.7$，于是变成 $1.836$。',
        '这两步合起来就是 $AB$，所以 $|AB|=|A||B|=1.836$。',
      ],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 580,
          height: 540,
          xDomain: [-1.1, 2.1],
          yDomain: [-0.5, 2.3],
          equal: true,
        });
        drawArea(0);
      },
      mountPanel(host) {
        card(host, {
          title: '两次缩放相乘',
          body: '行列式只关心「面积放大多少」，而复合的面积倍数是两次倍数的积。',
          formula:
            '\\begin{aligned}A&=\\begin{pmatrix}1.5&0.5\\\\0.2&1.2\\end{pmatrix}\\\\[2pt]B&=\\begin{pmatrix}0.8&-0.6\\\\0.6&0.9\\end{pmatrix}\\end{aligned}',
        });
        const dA = readout(host, { label: 'det A' });
        const dB = readout(host, { label: 'det B' });
        const dAB = readout(host, { label: 'det AB' });
        dA.set(DET_A.toFixed(2));
        dB.set(DET_B.toFixed(2));
        dAB.set(DET_AB.toFixed(3));
        hint(host, '只要有一个行列式是 $0$，面积就变成 $0$ —— 平面被压成一条线。');
      },
      update(t) {
        drawArea(t);
      },
    },
    {
      title: '秩只会越乘越小',
      captions: ['拖动 θ：B 的像一旦整条落进 ker A，复合就把平面压成一点。'],
      columns: 1,
      mountFigure(host) {
        rankPlot = new Plot(host, {
          width: 560,
          height: 540,
          xDomain: [-1.9, 1.9],
          yDomain: [-1.9, 1.9],
          equal: true,
        });
        drawRank();
      },
      mountPanel(host) {
        card(host, {
          title: '被吃掉的维数',
          body: '复合之后剩下的维数，等于 $B$ 的像里没落进 $\\ker A$ 的那部分。',
          formula:
            '\\begin{aligned}\\operatorname{rank}(AB)&=\\operatorname{rank}B\\\\[-2pt]&\\quad-\\dim(\\ker A\\cap\\operatorname{Im}B)\\end{aligned}',
        });
        readout(host, { label: 'rank A', value: '1' });
        readout(host, { label: 'rank B', value: '1' });
        reads = {
          rankAB: readout(host, { label: 'rank AB' }),
          overlap: readout(host, { label: 'dim(ker A ∩ Im B)' }),
        };
        slider(host, {
          label: 'θ（B 的像的方向）',
          min: 0,
          max: 180,
          step: 1,
          value: params.deg,
          format: (value) => `${value}°`,
          onInput(value) {
            params.deg = value;
            drawRank();
          },
        });
        hint(host, '这里取到了下界：$\\operatorname{rank}AB\\ge \\operatorname{rank}A+\\operatorname{rank}B-n=0$。');
        drawRank();
      },
    },
  );
}
