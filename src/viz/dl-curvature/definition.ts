/**
 * 截面曲率与 Jacobi 场
 *
 * 一句话：曲率决定「一起出发的测地线是散开还是会合」——
 * 球面上它们绕半个大圆就开始靠拢，走满一圈精确重逢；
 * 平面上永远线性散开；双曲平面上指数奔逃。
 *
 * 第一节（三幕，可拖动旋转）在单位球面上真的走一遍：s 从 0 走到 π，
 * 量一量两条大圆的端点距离，并把它和平面、双曲平面上的同一个 s 摆在一起。
 * 第二节把这件事写成 Jacobi 方程 J'' + K J = 0，K 交给滑杆。
 */
import { clamp, fmt, phaseOf, smoothstep, timing, within } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot, type Point } from '../kit/plot';
import { PALETTE } from '../kit/tokens';
import { Scene3D, type V3 } from '../kit/three';
import {
  EPS,
  firstConjugate,
  geodesicPoint,
  greatArc,
  hyperbolicGap,
  jacobiJ,
  planarGap,
  sphereGap,
} from './math';

const TIMER_A = timing([2.8, 3.4, 3.4]);
const TIMER_B = timing([3.6, 4.2]);
const ENDS_A = TIMER_A.ends;
const ENDS_B = TIMER_B.ends;

/** 第一节三个停靠点：半个大圆、四分之三个大圆、对径点 */
const S_HALF = Math.PI / 2;
const S_THREE = (3 * Math.PI) / 4;
const S_POLE = Math.PI;

/** 第二节纵轴范围；超出的部分截断（K=-1 的曲线会冲出画面） */
const Y_MIN = -1.3;
const Y_MAX = 3.5;

const degree = (rad: number): string => `${fmt((rad * 180) / Math.PI, 2)}°`;

export function createViz() {
  let scene: Scene3D | null = null;
  let lastA = 0;
  let reads: {
    s: ReturnType<typeof readout>;
    sphere: ReturnType<typeof readout>;
    plane: ReturnType<typeof readout>;
    hyperbolic: ReturnType<typeof readout>;
  } | null = null;

  // ── 第一节：球面上走一遍 ────────────────────────────────
  const drawSphere = (t: number): void => {
    const view = scene;
    if (!view) return;
    lastA = t;

    const { index, local } = phaseOf(t, ENDS_A);
    const sMax =
      index === 0 ? within(0, S_HALF, local) : index === 1 ? within(S_HALF, S_THREE, local) : within(S_THREE, S_POLE, local);

    view.begin();

    // 球面本体：淡淡的填充，够看出「这是球」就行
    view.surface((u, v) => [Math.sin(u) * Math.cos(v), Math.sin(u) * Math.sin(v), Math.cos(u)], {
      u: [0, Math.PI],
      v: [0, Math.PI * 2],
      res: [16, 32],
      fill: PALETTE.accent,
      alpha: 0.075,
    });

    // 两条完整的大圆：让「大圆」这个词有视觉对应
    const fullCircle = (phi: number): V3[] =>
      Array.from({ length: 97 }, (_, i) => geodesicPoint(phi, (i / 96) * Math.PI * 2));
    view.curve(fullCircle(0), { color: PALETTE.accent, width: 1, dash: '4 6', opacity: 0.3 });
    view.curve(fullCircle(EPS), { color: PALETTE.accentSoft, width: 1, dash: '4 6', opacity: 0.3 });

    // 已经走过的那两段弧
    const walked = (phi: number): V3[] =>
      Array.from({ length: 61 }, (_, i) => geodesicPoint(phi, (sMax * i) / 60));
    view.curve(walked(0), { color: PALETTE.accent, width: 3.2 });
    view.curve(walked(EPS), { color: PALETTE.accentSoft, width: 3.2 });

    // 端点之间的球面距离：这条弧本身就是 d(s)
    const a = geodesicPoint(0, sMax);
    const b = geodesicPoint(EPS, sMax);
    const gap = sphereGap(sMax);
    if (gap > 0.012) {
      view.curve(greatArc(a, b, 24), { color: PALETTE.strong, width: 3.4 });
      const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      const len = Math.hypot(mid[0], mid[1], mid[2]) || 1;
      view.label([mid[0] / len, mid[1] / len, mid[2] / len], `d = ${fmt(gap, 3)}`, {
        color: PALETTE.strong,
        size: 12,
      });
    }

    // 起点 p 与两个端点
    view.point([0, 0, 1], { color: PALETTE.strong, radius: 4 });
    view.label([0, 0, 1], 'p', { color: PALETTE.strong, size: 13 });
    view.point(a, { color: PALETTE.accent, radius: 3.2 });
    view.point(b, { color: PALETTE.accentSoft, radius: 3.2 });

    // 南极：走到 s = π 时两条线在这里重逢
    if (sMax > S_POLE - 0.06) {
      view.label([0, 0, -1], 's = π', { color: PALETTE.strong, size: 12 });
    }

    view.end();

    // 面板读数与图形同源：都读 sMax
    reads?.s.set(`${fmt(sMax, 2)} rad`);
    reads?.sphere.set(degree(gap));
    reads?.plane.set(degree(planarGap(sMax)));
    reads?.hyperbolic.set(degree(hyperbolicGap(sMax)));
  };

  // ── 第二节：Jacobi 方程 ────────────────────────────────
  let plot: Plot | null = null;
  let lastB = 0;
  let userK = 1;
  let readsB: {
    conjugate: ReturnType<typeof readout>;
    atPi: ReturnType<typeof readout>;
  } | null = null;

  /** 采样一条曲线，冲出纵轴范围就停笔（截断，而不是压扁整幅图） */
  const sample = (f: (s: number) => number, sTo: number): Point[] => {
    const points: Point[] = [];
    const steps = 180;
    for (let i = 0; i <= steps; i += 1) {
      const s = (sTo * i) / steps;
      const y = f(s);
      points.push([s, clamp(y, Y_MIN - 0.4, Y_MAX + 0.4)]);
      if (y > Y_MAX || y < Y_MIN) break;
    }
    return points;
  };

  const drawJacobi = (t: number): void => {
    const view = plot;
    if (!view) return;
    lastB = t;

    const { index, local } = phaseOf(t, ENDS_B);
    // 第一幕把三条参考曲线画全，第二幕交给滑杆
    const referenceAlpha = index === 0 ? smoothstep(0.06, 0.42, local) : 0.32;
    const currentAlpha = index === 0 ? 0 : smoothstep(0.1, 0.5, local);

    view.clear();
    view.axes({ xLabel: '弧长 s', yLabel: 'J(s)', grid: true });

    // s = π：走满一个大圆的界
    view.segment([Math.PI, Y_MIN], [Math.PI, Y_MAX], {
      color: 'var(--bm-chart-divider)',
      width: 1.2,
      dash: '4 5',
      opacity: 0.8,
    });
    view.text(Math.PI - 0.06, Y_MAX - 0.18, 's = π', { anchor: 'end', size: 12, color: 'var(--bm-fg-muted)' });

    // 三条参考曲线
    const references: readonly { k: number; color: string }[] = [
      { k: 1, color: 'var(--bm-chart-outline)' },
      { k: 0, color: 'var(--bm-chart-axis)' },
      { k: -1, color: 'var(--bm-chart-fill)' },
    ];
    for (const ref of references) {
      view.curve(sample((s) => jacobiJ(ref.k, s), Math.PI), {
        color: ref.color,
        width: 1.8,
        opacity: referenceAlpha,
        ...(ref.k === 1 ? {} : { dash: '5 5' }),
      });
    }
    if (referenceAlpha > 0.25) {
      view.text(3.02, 0.16, 'K = 1', { anchor: 'end', size: 12, color: 'var(--bm-fg-muted)' });
      view.text(3.02, Math.PI - 0.1, 'K = 0', { anchor: 'end', size: 12, color: 'var(--bm-fg-muted)' });
      view.text(1.94, Y_MAX - 0.22, 'K = −1', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
    }

    // 当前的 K：连续变化的实线
    if (currentAlpha > 0.01) {
      view.curve(sample((s) => jacobiJ(userK, s), Math.PI), {
        color: 'var(--bm-chart-line)',
        width: 3,
        opacity: currentAlpha,
      });

      const conjugate = firstConjugate(userK);
      if (conjugate !== null && conjugate <= Math.PI) {
        view.segment([conjugate, Y_MIN], [conjugate, Y_MAX], {
          color: 'var(--bm-chart-dot)',
          width: 1.6,
          dash: '3 4',
          opacity: 0.9 * currentAlpha,
        });
        view.dot(conjugate, 0, {
          r: 4,
          fill: 'var(--bm-chart-dot)',
          opacity: currentAlpha,
          label: '共轭点',
          labelAt: 'bottom',
        });
      }
    }

    const conjugate = firstConjugate(userK);
    readsB?.conjugate.set(
      conjugate === null ? '不存在' : conjugate <= Math.PI ? `s = ${fmt(conjugate, 2)}` : `${fmt(conjugate, 1)}（画面外）`,
    );
    readsB?.atPi.set(fmt(jacobiJ(userK, Math.PI), 2));
  };

  return lesson(
    {
      title: '球面上走一遍',
      intro: '从同一点出发的两条测地线，夹角只有 11°，它们会一直分开吗？',
      seconds: [2.8, 3.4, 3.4],
      captions: [
        '刚出发时它俩像在平面上：间距随弧长线性增大。',
        '半个大圆处间距最大，正好等于 ε；过了这里就开始收窄。',
        '走满 $s=\\pi$：两条大圆精确交于对径点，间距归零。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        scene = new Scene3D(host, { yaw: -0.72, pitch: 0.3, label: '单位球面上的两条大圆与它们的间距' });
        scene.onChange = () => drawSphere(lastA);
        drawSphere(0);
      },
      mountPanel(host) {
        card(host, {
          title: '两条大圆',
          body: '从北极 $p$ 出发，初始夹角固定为 $\\varepsilon$。图为单位球面，$K=1$。',
          formula: '\\varepsilon = 0.2 \\approx 11.5^\\circ',
        });
        reads = {
          s: readout(host, { label: '已走弧长 s' }),
          sphere: readout(host, { label: '球面 K=1 的间距' }),
          plane: readout(host, { label: '平面 K=0 的间距' }),
          hyperbolic: readout(host, { label: '双曲 K=−1 的间距' }),
        };
        hint(host, '三个读数都在同一个 $s$、同一个 $\\varepsilon$ 下算：曲率一变，分离的规律就变。');
        drawSphere(0);
      },
      update(t) {
        drawSphere(t);
      },
    },
    {
      title: '写成一个方程',
      intro: '这种「重新靠拢」不是巧合：法向的 Jacobi 场满足同一个二阶方程。',
      seconds: [3.6, 4.2],
      captions: [
        '三条曲线都是 $J\'\' + KJ = 0$ 的解，差别只在 $K$ 的符号。',
        '拖 $K$：正曲率的解会回头，负曲率的解指数奔逃。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 720,
          height: 460,
          xDomain: [0, Math.PI],
          yDomain: [Y_MIN, Y_MAX],
          padding: [26, 30, 48, 58],
        });
        drawJacobi(0);
      },
      mountPanel(host, ctx) {
        readsB = {
          conjugate: readout(host, { label: '第一个共轭点' }),
          atPi: readout(host, { label: 'J(π)' }),
        };
        slider(host, {
          label: '截面曲率 K',
          min: -2,
          max: 2,
          step: 0.02,
          value: userK,
          format: (value) => fmt(value, 2),
          onInput(value) {
            userK = value;
            // 滑杆一动就把进度推到「单曲线」那一幕，别让用户以为坏了
            if (ctx.progress < ENDS_B[0]) ctx.setProgress(ENDS_B[0]);
            else ctx.setProgress(ctx.progress);
            drawJacobi(lastB);
          },
        });
        card(host, {
          title: '沿测地线的 Jacobi 方程',
          body: '法向 $J$ 的模长就是两条测地线的间距：$K>0$ 让它回头，$K<0$ 让它指数增长。',
          formula: 'J\'\' + K\\,J = 0',
        });
        hint(host, '$K>0$ 时首次归零在 $s=\\pi/\\sqrt{K}$，那一点叫共轭点。');
        drawJacobi(0);
      },
      update(t) {
        drawJacobi(t);
      },
    },
  );
}
