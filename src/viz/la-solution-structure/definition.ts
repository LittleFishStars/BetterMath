/**
 * 线性方程组解的结构
 *
 * 一句话：方程组有解时，解集 = 一个特解 + 齐次解空间 ——
 * 也就是把过原点的 N(A) 整体平移，得到的仿射子空间。
 *
 * 第一节在平面上看一条解直线：特解是一个点，齐次解给出方向，
 * 把方向线平移过去才得到整条解集。
 * 第二节到三维：一个方程、三个未知数，齐次解是一整张平面；
 * 特解把它平移出去，解集是与它平行的另一张平面。
 */
import { phaseOf, smoothstep, timing, within } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout } from '../kit/panel';
import { Plot } from '../kit/plot';
import { PALETTE } from '../kit/tokens';
import { Scene3D, type V3 } from '../kit/three';
import type { Vec2, Vec3 } from './math';
import { clipLineToBox, nullity, planeBasis, scaleVec, solve2, type System2 } from './math';

/** 2x + y = 4 与 4x + 2y = 8：两个方程其实是同一条直线 */
const SYSTEM: System2 = { a: 2, b: 1, c: 4, d: 2, e: 4, f: 8 };
const SOLUTION = solve2(SYSTEM);
const PARTICULAR: Vec2 = SOLUTION.particular ?? { x: 2, y: 0 };
/** 齐次解空间的方向；消元给出 (−0.5, 1)，乘 2 换成整数方便看 */
const DIRECTION: Vec2 = scaleVec(SOLUTION.nullBasis[0] ?? { x: 1, y: 0 }, 2);

const SEC1 = [2.8, 3.4, 3.8, 4.2];
const ENDS1 = timing(SEC1).ends;

const SEC2 = [3.0, 3.4, 4.2];
const ENDS2 = timing(SEC2).ends;

/* ── 三维：x + y + z = 1 ───────────────────────────────── */
const NORMAL: Vec3 = { x: 1, y: 1, z: 1 };
const [E1, E2] = planeBasis(NORMAL);
const PLANE_R = 1.8;
const PARTICULAR3: V3 = [1, 0, 0];

const toV3 = (v: Vec3, k = 1): V3 => [v.x * k, v.y * k, v.z * k];
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** 以 origin 为中心、边长 2R 的平面片 */
function patch(origin: V3): V3[] {
  const e1 = toV3(E1, PLANE_R);
  const e2 = toV3(E2, PLANE_R);
  return [
    add3(add3(origin, [-e1[0], -e1[1], -e1[2]]), [-e2[0], -e2[1], -e2[2]]),
    add3(add3(origin, e1), [-e2[0], -e2[1], -e2[2]]),
    add3(add3(origin, e1), e2),
    add3(add3(origin, [-e1[0], -e1[1], -e1[2]]), e2),
  ];
}

export function createViz() {
  let plot: Plot | null = null;

  const draw2 = (t: number): void => {
    const target = plot;
    if (!target) return;
    const { index, local } = phaseOf(t, ENDS1);
    const box = { x0: target.xRange[0], x1: target.xRange[1], y0: target.yRange[0], y1: target.yRange[1] };

    target.clear();
    target.axes({ xLabel: 'x', yLabel: 'y' });

    // ① 解直线：2x + y = 4
    const lineFade = smoothstep(0, 0.5, local);
    const [a0, a1] = clipLineToBox(PARTICULAR, DIRECTION, box);
    target.segment(a0, a1, {
      color: 'var(--bm-chart-line)',
      width: 3.1,
      opacity: lineFade,
    });

    // ② 特解：整条线上的一个点
    const pFade = index === 0 ? 0 : index === 1 ? smoothstep(0.15, 0.6, local) : 1;
    if (pFade > 0.01) {
      target.dot(PARTICULAR.x, PARTICULAR.y, {
        r: 6,
        fill: 'var(--bm-chart-dot)',
        opacity: pFade,
      });
      target.text(PARTICULAR.x + 0.16, PARTICULAR.y - 0.3, 'xₚ', {
        anchor: 'start',
        size: 15,
        color: 'var(--bm-fg-strong)',
      });
    }

    // ③ 齐次解：过原点的直线 2x + y = 0
    const nullFade = index === 0 ? 0 : index === 1 ? 0 : index === 2 ? smoothstep(0.1, 0.55, local) : 1;
    if (nullFade > 0.01) {
      const [n0, n1] = clipLineToBox({ x: 0, y: 0 }, DIRECTION, box);
      target.segment(n0, n1, {
        color: 'var(--bm-chart-outline)',
        width: 2.2,
        dash: '7 6',
        opacity: nullFade * (index >= 3 ? 0.42 : 1),
      });
      // 方向向量 d = (−1, 2)
      target.arrow([0, 0], [DIRECTION.x * 0.9, DIRECTION.y * 0.9], {
        color: 'var(--bm-chart-outline)',
        width: 2,
        opacity: nullFade,
      });
      target.text(DIRECTION.x * 0.9 - 0.24, DIRECTION.y * 0.9 + 0.1, 'd', {
        anchor: 'end',
        size: 15,
        color: 'var(--bm-fg-strong)',
      });
      target.text(-1.85, 1.55, 'N(A)', {
        anchor: 'start',
        size: 14,
        color: 'var(--bm-fg-muted)',
      });
    }

    // ④ 平移：把过原点的直线搬到 xₚ 上
    if (index >= 3) {
      const shift = within(0, 1, smoothstep(0.08, 0.86, local));
      const origin: Vec2 = { x: PARTICULAR.x * shift, y: PARTICULAR.y * shift };
      const [m0, m1] = clipLineToBox(origin, DIRECTION, box);
      target.segment(m0, m1, {
        color: 'var(--bm-chart-outline)',
        width: 2.6,
        dash: '7 6',
        opacity: 1,
      });
      target.arrow([0, 0], [origin.x, origin.y], {
        color: 'var(--bm-accent)',
        width: 2,
        opacity: 1,
      });
      // 平移后直线上的一点：xₚ + 0.55·d
      const sample: Vec2 = { x: origin.x + DIRECTION.x * 0.55, y: origin.y + DIRECTION.y * 0.55 };
      target.dot(sample.x, sample.y, {
        r: 5,
        fill: 'var(--bm-chart-dot)',
        opacity: smoothstep(0.5, 0.9, shift),
      });
      target.text(sample.x + 0.14, sample.y + 0.3, 'xₚ + t d', {
        anchor: 'start',
        size: 13,
        color: 'var(--bm-fg-muted)',
      });
      if (shift > 0.98) {
        target.text(2.1, 2.1, 'xₚ + N(A)', {
          anchor: 'start',
          size: 14,
          color: 'var(--bm-fg-strong)',
        });
      }
    }
  };

  /* ── 第二节：三维平面 ───────────────────────────────── */
  let scene: Scene3D | null = null;
  let last3 = 0;

  const draw3 = (t: number): void => {
    const view = scene;
    if (!view) return;
    last3 = t;
    const { index, local } = phaseOf(t, ENDS2);
    const shift = index >= 2 ? within(0, 1, smoothstep(0.1, 0.85, local)) : 0;
    const moving = [PARTICULAR3[0] * shift, 0, 0] as V3;

    view.begin();

    // 坐标轴：给平面一个方位感
    for (const [dir, name] of [
      [[2.3, 0, 0], 'x'],
      [[0, 2.3, 0], 'y'],
      [[0, 0, 2.3], 'z'],
    ] as const) {
      view.arrow([0, 0, 0], dir as V3, { color: PALETTE.muted, width: 1.1, opacity: 0.42 });
      view.label(dir as V3, name, { color: PALETTE.muted, size: 12 });
    }

    // 齐次解平面：x + y + z = 0
    view.polygon(patch([0, 0, 0]), {
      fill: PALETTE.accent,
      alpha: index >= 2 ? 0 : 0.09,
      outline: PALETTE.accent,
      outlineDash: '5 5',
      outlineAlpha: index >= 2 ? 0.4 : 0.75,
    });

    // 平移后的平面：x + y + z = 1
    if (shift > 0.001) {
      view.polygon(patch(moving), {
        fill: PALETTE.accent,
        alpha: 0.1,
        outline: PALETTE.accentSoft,
        outlineDash: '5 5',
        outlineAlpha: 0.8,
      });
    }

    // 两个基向量：张成整张齐次解平面
    view.arrow([0, 0, 0], toV3(E1, 1.15), { color: PALETTE.accentSoft, width: 2.2, opacity: 0.9 });
    view.arrow([0, 0, 0], toV3(E2, 1.15), { color: PALETTE.accentSoft, width: 2.2, opacity: 0.9 });
    view.label(toV3(E1, 1.25), 'e₁', { color: PALETTE.default, size: 12 });
    view.label(toV3(E2, 1.25), 'e₂', { color: PALETTE.default, size: 12 });

    // 特解与平移向量
    if (index >= 1) {
      view.arrow([0, 0, 0], moving, {
        color: PALETTE.strong,
        width: 2.4,
        opacity: index >= 2 ? 1 : 0.85,
      });
      view.point(moving, { color: PALETTE.strong, radius: 4.2 });
      view.label([moving[0] + 0.08, moving[1] - 0.12, moving[2] + 0.22], 'xₚ', {
        color: PALETTE.strong,
        size: 13,
      });
    }

    view.label([-PLANE_R * 0.02, -PLANE_R * 0.02, PLANE_R * 0.72], 'N(A)', {
      color: PALETTE.muted,
      size: 12,
    });
    if (shift > 0.4) {
      view.label([moving[0] + 0.1, PLANE_R * 0.5, PLANE_R * 0.55], 'xₚ + N(A)', {
        color: PALETTE.accent,
        size: 12,
      });
    }

    view.end();
  };

  return lesson(
    {
      title: '一条不过原点的直线',
      intro: '方程组有解时，解往往不止一个。先看看「多出来的那部分」长什么样。',
      seconds: SEC1,
      captions: [
        '两个方程其实是同一条直线 $2x+y=4$，解不唯一。',
        '先找一个解 $x_p=(2,0)$，它只是这条线上的一个点。',
        '对应齐次方程 $Ax=0$ 的解，是过原点的一条直线 $N(A)$。',
        '把 $N(A)$ 整体平移 $x_p$，就得到整条解集 —— 它不过原点。',
      ],
      pauseAtSegments: [2],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 560,
          height: 540,
          xDomain: [-2.6, 4.2],
          yDomain: [-2.6, 4.6],
          equal: true,
        });
        draw2(0);
      },
      mountPanel(host) {
        card(host, {
          title: '通解的形状',
          body: '特解负责把点放对位置，齐次解负责给出方向。',
          formula: 'x=\\begin{pmatrix}2\\\\0\\end{pmatrix}+t\\begin{pmatrix}-1\\\\2\\end{pmatrix}',
        });
        const r = readout(host, { label: '系数矩阵的秩 r' });
        const free = readout(host, { label: '自由变量个数 n − r' });
        const kind = readout(host, { label: '解集' });
        r.set(String(SOLUTION.rank));
        free.set(String(nullity(2, SOLUTION.rank)));
        kind.set('一条直线');
        hint(host, '如果把右端换成 $0$，直线正好穿过原点 —— 齐次方程组就是这样。');
      },
      update(t) {
        draw2(t);
      },
    },
    {
      title: '升到三维：一张平面的平移',
      intro: '一个方程、三个未知数，齐次解变成一整张平面。',
      seconds: SEC2,
      captions: [
        '齐次方程 $x+y+z=0$ 的解，是过原点的一整张平面。',
        '特解 $x_p=(1,0,0)$ 满足的是 $x+y+z=1$，它不在这张平面上。',
        '把整张平面平移出去：解集是与之平行的平面，仍然不过原点。',
      ],
      columns: 1,
      mountFigure(host) {
        scene = new Scene3D(host, {
          yaw: -0.72,
          pitch: 0.42,
          label: '齐次解平面与它的平移',
        });
        scene.onChange = () => draw3(last3);
        draw3(0);
      },
      mountPanel(host) {
        card(host, {
          title: '维数对得上',
          body: '一个方程、三个未知数：秩为 $1$，齐次解空间是 $3-1=2$ 维。',
          formula: '\\dim N(A)=n-r=3-1=2',
        });
        const r = readout(host, { label: '秩 r' });
        const dim = readout(host, { label: '解集维数' });
        r.set('1');
        dim.set('2');
        readout(host, { label: '解集的形状', value: '一张不过原点的平面' });
        hint(host, '拖动画面可以转视角，双击复位。');
      },
      update(t) {
        draw3(t);
      },
    },
  );
}
