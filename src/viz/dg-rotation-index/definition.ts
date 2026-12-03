/**
 * 旋转指标与四顶点定理
 *
 * 一句话：把闭曲线的单位切向量搬到原点，端点绕单位圆转一整圈 —— 转过的圈数就是
 * 旋转指标，简单闭凸曲线恒为 1；而曲率沿曲线必有至少四个极值点（顶点）。
 *
 * 第一节让切向量沿椭圆走一整圈，右侧单位圆同步画出切向量端点的轨迹：端点绕一圈
 * 回到起点，旋转指标 = 1。第二节画曲率函数 $\kappa(\theta)$，标出椭圆的四个顶点
 * （两个极大、两个极小），这是四顶点定理的最小例子。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout } from '../kit/panel';
import {
  curvature,
  cumulativeTurn,
  ellipsePoint,
  tangentUnit,
  vertexAngles,
} from './math';

const A = 2;
const B = 1;
const TAU = Math.PI * 2;
/** 椭圆采样点数 */
const N = 200;

export function createViz() {
  // ── 第一节：切向量绕一圈 ────────────────────────────
  let plotCurve: Plot | null = null;
  let plotBall: Plot | null = null;
  let lastPhaseA: Phase = { index: 0, local: 0 };
  let readsA: {
    turn: ReturnType<typeof readout>;
    index: ReturnType<typeof readout>;
  } | null = null;

  const ellipsePoints = Array.from({ length: N + 1 }, (_, i) =>
    ellipsePoint(A, B, (TAU * i) / N),
  );

  const drawA = (phase: Phase): void => {
    lastPhaseA = phase;
    if (!plotCurve || !plotBall) return;
    const { index, local } = phase;

    // 切向量当前角度：幕 1 走一整圈，其余幕停在完整一圈的结尾
    const theta =
      index === 0 ? 0.7 : index === 1 ? smoothstep(0.05, 0.95, local) * TAU : TAU;
    const pos = ellipsePoint(A, B, theta);
    const tang = tangentUnit(A, B, theta);
    const turn = cumulativeTurn(A, B, theta);

    // 左图：椭圆 + 切向量
    plotCurve.clear();
    plotCurve.axes({ grid: false, xLabel: 'x', yLabel: 'y' });
    plotCurve.curve(ellipsePoints, { color: 'var(--bm-chart-line)', width: 2.6 });
    const arrowLen = 0.72;
    plotCurve.arrow(pos, [pos[0] + tang[0] * arrowLen, pos[1] + tang[1] * arrowLen], {
      color: 'var(--bm-accent)',
      width: 2.6,
      label: 'T',
    });
    plotCurve.dot(pos[0], pos[1], { r: 5, fill: 'var(--bm-chart-dot)' });

    // 右图：单位圆上切向量端点
    plotBall.clear();
    plotBall.axes({ grid: false, xLabel: '', yLabel: '' });
    plotBall.circle(0, 0, 1, { stroke: 'var(--bm-fg-a22)', width: 1.4 });
    // 端点走过的轨迹弧（从起点到当前）
    const trail: Array<readonly [number, number]> = [];
    const steps = 120;
    for (let i = 0; i <= steps; i += 1) {
      const tt = (theta * i) / steps;
      trail.push(tangentUnit(A, B, tt));
    }
    if (trail.length > 1) {
      plotBall.curve(trail, { color: 'var(--bm-chart-line)', width: 2.6 });
    }
    const tip = tangentUnit(A, B, theta);
    plotBall.dot(tip[0], tip[1], { r: 5, fill: 'var(--bm-chart-dot)', label: 'T(θ)' });
    plotBall.arrow([0, 0], tip, { color: 'var(--bm-chart-outline)', width: 1.6, dash: '4 4' });

    readsA?.turn.set(`${((turn / TAU) * 2).toFixed(3)} π`);
    readsA?.index.set(`${(turn / TAU).toFixed(3)}`);
  };

  // ── 第二节：曲率与四个顶点 ──────────────────────────
  let plotK: Plot | null = null;
  let lastPhaseB: Phase = { index: 0, local: 0 };

  const drawB = (phase: Phase): void => {
    lastPhaseB = phase;
    if (!plotK) return;
    const { index, local } = phase;

    // 顶点逐一亮起：幕 1 依次标出四个顶点
    const revealed = index === 0 ? 0 : index === 1 ? Math.floor(1 + smoothstep(0, 1, local) * 3.999) : 4;

    plotK.clear();
    plotK.axes({ xLabel: 'θ', yLabel: 'κ', grid: true });

    // κ(θ) 曲线
    plotK.curve(
      (th) => curvature(A, B, th),
      { from: 0, to: TAU, steps: 240, color: 'var(--bm-chart-line)', width: 2.6 },
    );

    // 标出顶点
    const angles = vertexAngles();
    const labels = ['θ=0', 'θ=π/2', 'θ=π', 'θ=3π/2'];
    for (let i = 0; i < angles.length; i += 1) {
      if (i >= revealed) break;
      const th = angles[i];
      const k = curvature(A, B, th);
      const isMax = i === 0 || i === 2;
      plotK.dot(th, k, {
        r: 6,
        fill: isMax ? 'var(--bm-chart-dot)' : 'var(--bm-chart-outline)',
        label: labels[i],
        labelAt: isMax ? 'top' : 'bottom',
      });
    }

    if (index >= 2) {
      plotK.text(TAU * 0.5, 1.6, '两个极大 + 两个极小 = 四个顶点', {
        anchor: 'middle',
        size: 13,
        color: 'var(--bm-fg-strong)',
      });
    }
  };

  return lesson(
    {
      title: '切向量绕一圈',
      intro: '闭曲线上的切向量沿曲线走一圈，方向转过了几圈？',
      seconds: [3.0, 5.2, 2.8],
      captions: [
        '切向量 $T$ 附着在椭圆上，随位置改变方向。',
        '把 $T$ 的端点搬到单位圆上：它沿椭圆走一圈，端点绕满一整圈。',
        '端点绕一圈回到起点 —— 旋转指标就是 1，简单闭凸曲线恒为 $\pm 1$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const wrap = document.createElement('div');
        wrap.style.display = 'flex';
        wrap.style.flexWrap = 'wrap';
        wrap.style.gap = '8px';
        const left = document.createElement('div');
        left.style.flex = '1 1 240px';
        left.style.minWidth = '240px';
        const right = document.createElement('div');
        right.style.flex = '1 1 200px';
        right.style.minWidth = '200px';
        wrap.append(left, right);
        host.append(wrap);

        plotCurve = new Plot(left, {
          xDomain: [-2.3, 2.3],
          yDomain: [-1.3, 1.3],
          equal: true,
        });
        plotBall = new Plot(right, {
          xDomain: [-1.25, 1.25],
          yDomain: [-1.25, 1.25],
          equal: true,
        });
        drawA(lastPhaseA);
      },
      mountPanel(host) {
        card(host, {
          title: '旋转指标',
          body: '切向量端点在单位圆上转过的总角度除以 $2\pi$。',
          formula: '\\mathrm{index}=\\frac{1}{2\\pi}\\oint \\mathrm{d}\\varphi',
        });
        readsA = {
          turn: readout(host, { label: '累计转角' }),
          index: readout(host, { label: '旋转指标' }),
        };
        hint(host, '椭圆的切向量绕一圈，转角恰好 $2\pi$，指标 = 1。');
        drawA(lastPhaseA);
      },
      update(_t, phase) {
        drawA(phase);
      },
    },
    {
      title: '曲率有四个顶点',
      intro: '曲率沿曲线变化，它至少有几个极值点？',
      seconds: [2.6, 4.4, 2.8],
      captions: [
        '画出曲率 $\kappa(\theta)$：它从 $\theta=0$ 起起伏伏。',
        '依次标出极值：$\theta=0,\pi$ 是极大 $\kappa=2$，$\theta=\pi/2,3\pi/2$ 是极小 $\kappa=0.25$。',
        '闭凸曲线至少有四个顶点 —— 这是四顶点定理。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotK = new Plot(host, {
          xDomain: [0, TAU],
          yDomain: [0, 2.3],
        });
        drawB(lastPhaseB);
      },
      mountPanel(host) {
        card(host, {
          title: '四顶点定理',
          body: '简单闭凸曲线的曲率至少有两个极大、两个极小。',
          formula: '\\kappa(\\theta)=\\frac{ab}{(a^{2}\\sin^{2}\\theta+b^{2}\\cos^{2}\\theta)^{3/2}}',
        });
        hint(host, '椭圆恰有四个顶点：$\\kappa_{\\max}=a/b^2=2$，$\\kappa_{\\min}=b/a^2=0.25$。');
        drawB(lastPhaseB);
      },
      update(_t, phase) {
        drawB(phase);
      },
    },
  );
}
