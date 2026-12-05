/**
 * 自治方程与相线
 *
 * 一句话：自治方程 y'=f(y) 只依赖 y，于是能把它压到一条相线上看流向。
 *
 * 第一节 · 问题：y'=y−y³ 里没有 t，只需看 y 自己怎么变；平衡点是 f(y*)=0 的地方。
 * 第二节 · 相线：把 y 轴当作一维相线，箭头标明流向；f'(y*)<0 稳定、>0 不稳定。
 * 第三节 · 动手：拖初始值 y0，看轨迹被吸向哪个平衡点。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, legend, readout, slider } from '../kit/panel';
import { equilibriaInfo, flow, flowSign, settleTarget, trajectory } from './math';

const TIMER = timing([3.0, 4.6, 4.6]);
const T_ENDS = TIMER.ends;

const T_MIN = 0;
const T_MAX = 5;
const Y_MIN = -1.85;
const Y_MAX = 1.85;

const EQUI = equilibriaInfo();

/** 固定的一组初始值，每个都确定地流向某个平衡点 */
const SEED_Y0 = [-1.6, -1.25, -0.6, -0.35, 0.35, 0.6, 1.25, 1.6];

function drawTrajectory(plot: Plot, y0: number, grow: number, highlight: boolean): void {
  const pts = trajectory(y0, T_MAX, 200);
  // grow∈[0,1]：只画前面 grow 比例的一段
  const cut = Math.max(1, Math.floor(pts.length * grow));
  const seg = pts.slice(0, cut);
  if (seg.length < 2) return;
  plot.curve(seg, {
    color: highlight ? 'var(--bm-accent)' : 'var(--bm-chart-line)',
    width: highlight ? 2.8 : 1.6,
    opacity: highlight ? 1 : 0.5,
  });
}

/** 在相线（y 轴偏右一点）上画流向箭头 */
function drawPhaseArrows(plot: Plot, alpha: number): void {
  if (alpha <= 0.01) return;
  const xs = 0.12;
  const ys = [-1.52, -1.46, -0.82, -0.5, -0.18, 0.18, 0.5, 0.82, 1.46, 1.52];
  for (const y of ys) {
    const dir = flowSign(y);
    if (dir === 0) continue;
    const strength = Math.min(1, Math.abs(flow(y)) / 0.45);
    const length = 0.1 + 0.14 * strength; // 世界坐标下的箭头长度
    plot.arrow([xs, y], [xs, y + dir * length], {
      color: 'var(--bm-accent)',
      width: 1.6 + 1.2 * strength,
      opacity: alpha * (0.5 + 0.5 * strength),
      head: 7,
    });
  }
}

export function createViz() {
  let plot: Plot | null = null;
  let userY0 = 0.55;
  let lastT = 0;
  let y0Read: ReturnType<typeof readout> | null = null;
  let destRead: ReturnType<typeof readout> | null = null;
  let slopeRead: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    if (!plot) return;
    const { index, local } = phaseOf(t, T_ENDS);

    // 轨迹生长进度
    const grow =
      index === 0 ? smoothstep(0.1, 0.95, local) : index === 1 ? 1 : smoothstep(0, 0.9, local);

    plot.clear();
    plot.axes({ grid: true, xLabel: 't', yLabel: 'y', labels: true });

    // 平衡点：水平虚线 + 标签
    for (const e of EQUI) {
      plot.segment([T_MIN, e.value], [T_MAX, e.value], {
        color: 'var(--bm-chart-line)',
        width: 1.4,
        ...(e.value === 0 ? { dash: '6 5' } : {}),
        opacity: 0.5,
      });
      plot.textAt(
        plot.sx(T_MAX) - 6,
        plot.sy(e.value) - 6,
        `y*=${e.value}`,
        { anchor: 'end', size: 12, color: 'var(--bm-fg-muted)' },
      );
    }

    // 相线箭头（第二幕起显著；第一幕很淡地给出流向感）
    const phaseAlpha = index === 0 ? 0.0 : index === 1 ? smoothstep(0.05, 0.35, local) : 1;
    drawPhaseArrows(plot, phaseAlpha);

    // 轨迹
    if (index >= 2) {
      // 第三幕只画滑杆选的那一条
      drawTrajectory(plot, userY0, grow, true);
      plot.dot(0.18, userY0, { r: 5, fill: 'var(--bm-chart-dot)' });
    } else {
      for (const y0 of SEED_Y0) drawTrajectory(plot, y0, grow, false);
    }

    // 平衡点圆标：实心=稳定，空心=不稳定
    for (const e of EQUI) {
      const cx = 0.18;
      if (e.stable) {
        plot.dot(cx, e.value, { r: 6, fill: 'var(--bm-chart-dot)' });
      } else {
        plot.circle(cx, e.value, 6, {
          fill: 'var(--bm-bg-canvas)',
          stroke: 'var(--bm-chart-dot)',
          width: 2,
        });
      }
    }

    // 读数
    if (index >= 2) {
      const target = settleTarget(userY0);
      const atTarget = EQUI.find((e) => Math.abs(e.value - target) < 1e-9);
      y0Read?.set(userY0.toFixed(2));
      destRead?.set(target === 0 ? '0（停留）' : `${target > 0 ? '+' : ''}${target}`);
      slopeRead?.set(
        atTarget ? `f'=${atTarget.slope.toFixed(0)}（${atTarget.stable ? '稳定' : '不稳定'}）` : '—',
      );
    }
  };

  return lesson({
    title: '把方向压到一条相线上',
    intro: '方程 $y\'=y-y^3$ 里根本没有 $t$ —— 解怎么走，只看 $y$ 自己。',
    seconds: [3.0, 4.6, 4.6],
    captions: [
      '平衡点是 $f(y^*)=0$：$-1,\\ 0,\\ 1$ 三条水平线。',
      '$f\'(y^*)$ 定稳定性：在 $0$ 处为正（排斥），在 $\\pm1$ 处为负（吸引）。',
      '拖初始值 $y_0$：两条轨迹分别落入 $+1$ 或 $-1$，$0$ 处一碰就散。',
    ],
    pauseAtSegments: [2],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 620,
        height: 460,
        xDomain: [T_MIN, T_MAX],
        yDomain: [Y_MIN, Y_MAX],
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      card(host, {
        title: '自治方程与平衡点',
        body: '右端不显含 $t$，所以只需研究 $f(y)$。',
        formula: "y'=f(y),\\quad f(y^{\\ast})=0",
      });

      y0Read = readout(host, { label: '初始值 $y_0$', value: '0.55' });
      destRead = readout(host, { label: '最终去向', value: '+1' });
      slopeRead = readout(host, { label: "该点 $f'(y^*)$", value: "−2（稳定）" });

      slider(host, {
        label: '初始值 y₀',
        min: -1.6,
        max: 1.6,
        step: 0.05,
        value: userY0,
        format: (v) => v.toFixed(2),
        onInput: (v) => {
          userY0 = v;
          if (ctx.progress < T_ENDS[2]) ctx.setProgress(T_ENDS[2]);
          draw(lastT);
        },
      });

      legend(host, [
        { color: 'var(--bm-chart-dot)', label: '实心：稳定平衡点' },
        { color: 'var(--bm-bg-canvas)', label: '空心：不稳定平衡点' },
      ]);

      hint(
        host,
        "$f'(y^*)$ 的符号就是判据：$-2<0$ 为吸引，$+1>0$ 为排斥；$y=0$ 附近只要偏离一点就会被推走。",
      );
    },
    update(t) {
      lastT = t;
      draw(t);
    },
  });
}
