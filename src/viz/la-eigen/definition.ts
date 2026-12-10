/**
 * 特征值与特征向量
 *
 * 一句话：矩阵把单位圆拉成椭圆，而椭圆的两根轴就是特征方向 ——
 * 在这两个方向上，矩阵只做伸缩，不改变方向。
 *
 * 第一节用动画看「圆 → 椭圆 → 轴对齐」的全过程；
 * 第二节把矩阵交给读者，拖三个滑杆自己找特征方向。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { apply, blend, circlePoints, eigen, rotate, symmetric, type Mat2, type Vec2 } from './math';

const A: Mat2 = symmetric(1.7, 0.95, 1.0);
const TIMER = timing([2.2, 4.2, 3.0, 3.6]);
const T_ENDS = TIMER.ends;

const GRID = 2;

function toPoint(v: Vec2): [number, number] {
  return [v.x, v.y];
}

export function createViz() {
  let plot: Plot | null = null;

  const draw = (t: number): void => {
    if (!plot) return;
    const { index, local } = phaseOf(t, T_ENDS);

    // 变形进度：第一幕是单位阵，第二幕连续拉成 A，之后保持
    const p = index === 0 ? 0 : index === 1 ? smoothstep(0, 0.82, local) : 1;
    const m = blend(A, p);

    // 第四幕：把整个画面转回特征基，椭圆轴与坐标轴对齐
    const turn = index === 3 ? smoothstep(0.05, 0.82, local) : 0;
    const { l1, l2, v1, v2, theta } = eigen(A);
    const spin = -theta * turn;

    const place = (v: Vec2): [number, number] => toPoint(rotate(apply(m, v), spin));

    plot.clear();
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    // 原网格（灰色）与像网格（蓝色）：像网格随矩阵一起变形
    const gridAlpha = 0.15 + 0.5 * p;
    for (let k = -GRID; k <= GRID; k += 0.5) {
      plot.segment(place({ x: k, y: -GRID }), place({ x: k, y: GRID }), {
        color: 'var(--bm-chart-fill)',
        width: 1,
        opacity: gridAlpha * 0.7,
      });
      plot.segment(place({ x: -GRID, y: k }), place({ x: GRID, y: k }), {
        color: 'var(--bm-chart-fill)',
        width: 1,
        opacity: gridAlpha * 0.7,
      });
    }

    // 原来的单位圆：始终淡淡地留在那里，作为参照
    const circle = circlePoints(160);
    plot.curve(circle.map(toPoint), {
      color: 'var(--bm-fg-a22)',
      width: 1.4,
      dash: '4 5',
      opacity: 0.85,
    });

    // 变换后的圆：椭圆
    plot.curve(circle.map((v) => place(v)), {
      color: 'var(--bm-chart-line)',
      width: 3,
    });

    // 特征方向：第三幕淡入，第四幕跟着坐标轴转正
    const eigenAlpha = index === 2 ? smoothstep(0.05, 0.45, local) : index >= 3 ? 1 : 0;
    if (eigenAlpha > 0.01) {
      for (const [vec, len, name] of [
        [v1, l1, 'v₁'],
        [v2, l2, 'v₂'],
      ] as const) {
        const a = place({ x: -vec.x * 2.15, y: -vec.y * 2.15 });
        const b = place({ x: vec.x * 2.15, y: vec.y * 2.15 });
        plot.segment(a, b, {
          color: 'var(--bm-chart-outline)',
          width: 1.6,
          dash: '6 5',
          opacity: eigenAlpha,
        });
        const tip = place({ x: vec.x * Math.sqrt(Math.abs(len)) * 1.15, y: vec.y * Math.sqrt(Math.abs(len)) * 1.15 });
        plot.dot(tip[0], tip[1], {
          r: 5,
          fill: 'var(--bm-chart-dot)',
          opacity: eigenAlpha,
          label: name,
          labelAt: 'top',
        });
      }

      // 第四幕：直接标出两个伸缩倍数
      if (index === 3 && turn > 0.55) {
        plot.text(Math.sqrt(Math.abs(l1)) + 0.28, 0.18, `λ₁ ≈ ${l1.toFixed(2)}`, {
          anchor: 'start',
          size: 16,
          color: 'var(--bm-fg-strong)',
        });
        plot.text(-Math.sqrt(Math.abs(l2)) - 0.28, -0.24, `λ₂ ≈ ${l2.toFixed(2)}`, {
          anchor: 'end',
          size: 16,
          color: 'var(--bm-fg-strong)',
        });
      }
    }
  };


  // ── 第二节：交互 ─────────────────────────────────────────
  let interactivePlot: Plot | null = null;
  const params = { a: 1.5, b: 0.7, d: 1.1 };
  let interactiveReads: {
    l1: ReturnType<typeof readout>;
    l2: ReturnType<typeof readout>;
    det: ReturnType<typeof readout>;
  } | null = null;

  const drawInteractive = (): void => {
    const plot2 = interactivePlot;
    if (!plot2) return;

    const m = symmetric(params.a, params.b, params.d);
    const e = eigen(m);
    const circle = circlePoints(160);

    plot2.clear();
    plot2.axes({ grid: false, xLabel: 'x', yLabel: 'y' });

    for (let k = -GRID; k <= GRID; k += 0.5) {
      plot2.segment([k, -GRID], [k, GRID], {
        color: 'var(--bm-chart-fill)',
        width: 1,
        opacity: 0.28,
      });
      plot2.segment([-GRID, k], [GRID, k], {
        color: 'var(--bm-chart-fill)',
        width: 1,
        opacity: 0.28,
      });
    }

    plot2.curve(circle.map((v) => toPoint(apply(m, v))), {
      color: 'var(--bm-chart-line)',
      width: 3,
    });

    for (const [vec, len] of [
      [e.v1, e.l1],
      [e.v2, e.l2],
    ] as const) {
      plot2.segment([-vec.x * 2.2, -vec.y * 2.2], [vec.x * 2.2, vec.y * 2.2], {
        color: 'var(--bm-chart-outline)',
        width: 1.6,
        dash: '6 5',
      });
      const tip: [number, number] = [
        vec.x * Math.sqrt(Math.abs(len)) * 1.12,
        vec.y * Math.sqrt(Math.abs(len)) * 1.12,
      ];
      plot2.dot(tip[0], tip[1], { r: 4.5, fill: 'var(--bm-chart-dot)' });
    }

    interactiveReads?.l1.set(`≈ ${e.l1.toFixed(2)}`);
    interactiveReads?.l2.set(`≈ ${e.l2.toFixed(2)}`);
    interactiveReads?.det.set(`≈ ${(m.a * m.d - m.b * m.c).toFixed(2)}`);
  };

  return lesson(
    {
      title: '圆怎么变成椭圆',
      intro: '矩阵是线性变换：它把每个向量送到新位置。先盯着单位圆看。',
      seconds: [2.2, 4.2, 3.0, 3.6],
      captions: [
        '单位圆上的每个点，都代表一个长度为 1 的向量。',
        '乘上矩阵 A 后，圆被拉成了椭圆 —— 方向不同，拉伸的倍数也不同。',
        '但有两个方向很特殊：它们只被拉长，方向没有偏。这就是特征向量。',
        '换到这两个方向做坐标轴，矩阵就只剩两个伸缩倍数：对角化。',
      ],
      pauseAtSegments: [1],
      checkpoints: [
        {
          atSegment: 1,
          prompt: '椭圆的长轴、短轴方向上，向量被 $A$ 作用后方向会变吗？',
          options: ['会，只是偏得少', '不会，只被拉长或压短', '两个方向都转 90°'],
          answer: 1,
          explain: '这两个方向就是特征方向：$Av=\\lambda v$ —— 只乘一个倍数，方向不动。',
        },
      ],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 580,
          height: 580,
          xDomain: [-2.6, 2.6],
          yDomain: [-2.6, 2.6],
          equal: true,
        });
        draw(0);
      },
      mountPanel(host) {
        card(host, {
          title: '这个矩阵',
          body: '对称矩阵的两个特征方向互相垂直。',
          formula: 'A=\\begin{pmatrix}1.7 & 0.95\\\\ 0.95 & 1.0\\end{pmatrix}',
        });
        const l1 = readout(host, { label: 'λ₁（大特征值）', value: '≈ 2.30' });
        const l2 = readout(host, { label: 'λ₂（小特征值）', value: '≈ 0.40' });
        const e = eigen(A);
        l1.set(`≈ ${e.l1.toFixed(2)}`);
        l2.set(`≈ ${e.l2.toFixed(2)}`);
        hint(host, '盯住椭圆的两条轴：它们的方向就是 $v_1$、$v_2$。');
      },
      update(t) {
        draw(t);
      },
    },
    {
      title: '自己调一个对称矩阵',
      captions: ['一个对称矩阵把单位圆拉成椭圆：拖滑杆，看特征方向跟着转。'],
      columns: 1,
      mountFigure(host) {
        interactivePlot = new Plot(host, {
          width: 580,
          height: 580,
          xDomain: [-2.6, 2.6],
          yDomain: [-2.6, 2.6],
          equal: true,
        });
        drawInteractive();
      },
      mountPanel(host) {
        const bind = (key: 'a' | 'b' | 'd') => (value: number): void => {
          params[key] = value;
          drawInteractive();
        };

        interactiveReads = {
          l1: readout(host, { label: 'λ₁' }),
          l2: readout(host, { label: 'λ₂' }),
          det: readout(host, { label: 'det A' }),
        };

        slider(host, {
          label: 'a（左上）', min: 0.3, max: 2.4, step: 0.01, value: params.a,
          onInput: bind('a'),
        });
        slider(host, {
          label: 'b（副对角）', min: -1.4, max: 1.4, step: 0.01, value: params.b,
          onInput: bind('b'),
        });
        slider(host, {
          label: 'd（右下）', min: 0.3, max: 2.4, step: 0.01, value: params.d,
          onInput: bind('d'),
        });
        hint(host, '把 $b$ 拖到 $0$：对角阵的特征方向落到坐标轴上。');
        drawInteractive();
      },
    },
  );
}
