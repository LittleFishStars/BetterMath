/**
 * 复流形与近复结构
 *
 * 一句话：近复结构 J 是切空间上满足 J²=−I 的线性映射 —— 它就是「乘 i」；
 * 全纯映射的微分与 J 交换（复线性），这正是 Cauchy–Riemann 方程。
 *
 * 第一节：在切平面（复平面）上演示 J 旋转 90°、转两次就是反向；
 * 第二节：全纯映射 f(z)=z² 把向量推过去，验证 dF(Jv)=J(dF(v))。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { applyJ, crError, dF, fSquared, unitCircle, type V2 } from './math';

export function createViz() {
  // ── 第一节：J² = −I，旋转两次就是反向 ─────────────────────
  let plotA: Plot | null = null;
  let readsA: { j2: ReturnType<typeof readout> } | null = null;
  let userPhi = 0.5;

  const drawJ = (phase: Phase): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phase;

    plot.clear();
    plot.axes({ grid: true, xLabel: 'Re', yLabel: 'Im' });

    // 单位圆参考
    plot.curve(unitCircle(120), {
      color: 'var(--bm-chart-fill)',
      width: 1,
      opacity: 0.5,
    });

    const v: V2 = [Math.cos(userPhi), Math.sin(userPhi)];

    if (index === 0) {
      // 第一幕：v 与 Jv，两者垂直
      const jv = applyJ(v);
      plot.arrow([0, 0], [v[0], v[1]], { color: 'var(--bm-accent)', width: 2.6, label: 'v' });
      plot.arrow([0, 0], [jv[0], jv[1]], { color: 'var(--bm-chart-outline)', width: 2, label: 'Jv' });
      plot.text(0, 1.35, 'J² = −I', { size: 15, color: 'var(--bm-fg-strong)' });
    } else {
      // 第二幕：依次转出四步，看到 J²v = −v
      const count = Math.min(4, Math.floor(local * 4.5));
      for (let k = 0; k <= count; k += 1) {
        const ang = userPhi + (k * Math.PI) / 2;
        const tip: V2 = [Math.cos(ang), Math.sin(ang)];
        if (k === 0) {
          plot.arrow([0, 0], tip, { color: 'var(--bm-accent)', width: 2.6, label: 'v' });
        } else {
          const label = k === 2 ? 'J²v=−v' : k === 1 ? 'Jv' : 'J³v';
          const color = k === 2 ? 'var(--bm-chart-gap)' : 'var(--bm-chart-outline)';
          if (k === 2) {
            plot.arrow([0, 0], tip, { color, width: 2, label, dash: '4 3' });
          } else {
            plot.arrow([0, 0], tip, { color, width: 2, label });
          }
        }
      }
    }

    // 读数：J²v 与 −v 是否一致
    const j2v = applyJ(applyJ(v));
    const err = Math.hypot(j2v[0] + v[0], j2v[1] + v[1]);
    readsA?.j2.set(err.toExponential(1));
  };

  // ── 第二节：全纯映射与 J 交换 ─────────────────────────────
  let plotB: Plot | null = null;
  let readsB: { cr: ReturnType<typeof readout> } | null = null;
  let userPhiB = 0.6;

  const PANE_K = 0.92;
  const PANE_CX = 2.15;
  const toWorld = (side: -1 | 1, local: V2): [number, number] => [
    side * PANE_CX + local[0] * PANE_K,
    local[1] * PANE_K,
  ];

  const drawCR = (phase: Phase): void => {
    const plot = plotB;
    if (!plot) return;
    const { index, local } = phase;
    const phi = index === 0 ? smoothstep(0.05, 0.95, local) * Math.PI * 2 : userPhiB;

    plot.clear();
    // 两个 pane 各自浅网格
    for (const side of [-1, 1] as const) {
      for (const k of [-1, -0.5, 0.5, 1]) {
        plot.segment(toWorld(side, [k, -1.5]), toWorld(side, [k, 1.5]), {
          color: 'var(--bm-chart-grid)',
          width: 1,
          opacity: 0.85,
        });
        plot.segment(toWorld(side, [-1.5, k]), toWorld(side, [1.5, k]), {
          color: 'var(--bm-chart-grid)',
          width: 1,
          opacity: 0.85,
        });
      }
    }

    // 两个 pane 的中心
    plot.dot(...toWorld(-1, [0, 0]), { r: 4, fill: 'var(--bm-chart-dot)' });
    plot.text(...toWorld(-1, [0, 0.14]), 'z', { size: 14, color: 'var(--bm-fg-strong)' });
    plot.dot(...toWorld(1, [0, 0]), { r: 4, fill: 'var(--bm-chart-dot)' });
    plot.text(...toWorld(1, [0, 0.14]), 'f(z)=z²', { size: 14, color: 'var(--bm-fg-strong)' });

    // 中间的映射箭头
    plot.arrow([-0.55, 0], [0.55, 0], { color: 'var(--bm-chart-outline)', width: 1.6, dash: '5 5' });
    plot.text(0, 0.3, 'f', { size: 16, color: 'var(--bm-fg-muted)', italic: true });

    // 域：一点 p 与切向量 v、Jv
    const p: V2 = [0.55, 0.3];
    const v: V2 = [Math.cos(phi), Math.sin(phi)];
    const jv = applyJ(v);

    plot.dot(...toWorld(-1, p), { r: 3.4, fill: 'var(--bm-chart-line)' });
    plot.arrow(toWorld(-1, p), toWorld(-1, [p[0] + v[0] * 0.5, p[1] + v[1] * 0.5]), {
      color: 'var(--bm-accent)',
      width: 2.2,
    });
    plot.arrow(toWorld(-1, p), toWorld(-1, [p[0] + jv[0] * 0.5, p[1] + jv[1] * 0.5]), {
      color: 'var(--bm-chart-outline)',
      width: 2,
      dash: '4 3',
    });
    plot.text(...toWorld(-1, [p[0] + v[0] * 0.58, p[1] + v[1] * 0.58]), 'v', { size: 13, color: 'var(--bm-accent)' });
    plot.text(...toWorld(-1, [p[0] + jv[0] * 0.58, p[1] + jv[1] * 0.58]), 'Jv', { size: 13, color: 'var(--bm-fg-muted)' });

    // 像：F(p)、dF(v)、dF(Jv)
    const Fp = fSquared(p);
    const dv = dF(p, v);
    const djv = dF(p, jv);

    plot.dot(...toWorld(1, Fp), { r: 3.4, fill: 'var(--bm-chart-line)' });
    plot.arrow(toWorld(1, Fp), toWorld(1, [Fp[0] + dv[0] * 0.5, Fp[1] + dv[1] * 0.5]), {
      color: 'var(--bm-accent)',
      width: 2.2,
    });
    plot.arrow(toWorld(1, Fp), toWorld(1, [Fp[0] + djv[0] * 0.5, Fp[1] + djv[1] * 0.5]), {
      color: 'var(--bm-chart-outline)',
      width: 2,
      dash: '4 3',
    });
    plot.text(...toWorld(1, [Fp[0] + dv[0] * 0.58, Fp[1] + dv[1] * 0.58]), 'dF·v', { size: 13, color: 'var(--bm-accent)' });
    plot.text(...toWorld(1, [Fp[0] + djv[0] * 0.58, Fp[1] + djv[1] * 0.58]), 'dF·Jv', { size: 13, color: 'var(--bm-fg-muted)' });

    const err = crError(p, v);
    readsB?.cr.set(err.toExponential(1));
  };

  return lesson(
    {
      title: 'J 就是乘 i',
      intro: '近复结构 $J$ 满足 $J^2=-I$：把切向量转 90°，转两次就是反向。',
      seconds: [3.2, 3.6],
      captions: [
        '拖动 $\varphi$：$J$ 把 $v$ 旋转 90° 得到 $Jv$，两者垂直。',
        '连用四次 $J$：$v\\to Jv\\to J^2v=-v\\to J^3v$，转满一圈回到原点。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 620,
          height: 560,
          xDomain: [-1.7, 1.7],
          yDomain: [-1.7, 1.7],
          equal: true,
        });
        drawJ({ index: 0, local: 0 });
      },
      mountPanel(host) {
        card(host, {
          title: '近复结构',
          body: '在实坐标下，$J$ 就是旋转 $\\pi/2$，矩阵 $\\left(\\begin{smallmatrix}0&-1\\\\1&0\\end{smallmatrix}\\right)$。',
          formula: 'J^2=-\\mathrm{id},\\qquad J=\\begin{pmatrix}0&-1\\\\1&0\\end{pmatrix}',
        });
        readsA = {
          j2: readout(host, { label: '‖J²v + v‖', value: '0.0e+0' }),
        };
        slider(host, {
          label: '方向 φ',
          min: 0,
          max: Math.PI * 2,
          step: 0.01,
          value: userPhi,
          format: (v) => v.toFixed(2),
          onInput(value) {
            userPhi = value;
            drawJ({ index: 0, local: 1 });
          },
        });
        hint(host, '$J^2=-\\mathrm{id}$ 是近复结构的定义；复流形的切空间天生带着它。');
      },
      update(_t, phase) {
        void _t;
        drawJ(phase);
      },
    },
    {
      title: '全纯映射与 J 交换',
      intro: '全纯映射 $f(z)=z^2$ 的微分是复线性的：$dF\\circ J=J\\circ dF$。',
      seconds: [3.6, 3.4],
      captions: [
        '左边域里的 $v$ 与 $Jv$，右边是它们被 $f$ 推过去的样子。',
        '无论 $v$ 取哪个方向，$dF(Jv)=J(dF(v))$ 都精确成立 —— 这就是 Cauchy–Riemann 方程。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 760,
          height: 430,
          xDomain: [-4.2, 4.2],
          yDomain: [-2.0, 2.0],
          equal: true,
          padding: [26, 30, 48, 40],
        });
        drawCR({ index: 0, local: 0 });
      },
      mountPanel(host) {
        card(host, {
          title: 'f(z) = z²',
          body: '$F(x,y)=(x^2-y^2,\\ 2xy)$，雅可比 $\\left(\\begin{smallmatrix}2x&-2y\\\\2y&2x\\end{smallmatrix}\\right)$ 与 $J$ 交换。',
          formula: 'dF\\circ J=J\\circ dF',
        });
        readsB = {
          cr: readout(host, { label: '‖dF(Jv) − J(dF(v))‖', value: '0.0e+0' }),
        };
        slider(host, {
          label: '切方向 φ',
          min: 0,
          max: Math.PI * 2,
          step: 0.01,
          value: userPhiB,
          format: (v) => v.toFixed(2),
          onInput(value) {
            userPhiB = value;
            drawCR({ index: 1, local: 1 });
          },
        });
        hint(host, '可积的近复结构由全纯坐标卡诱导；全纯映射的微分保持这个结构。');
      },
      update(_t, phase) {
        void _t;
        drawCR(phase);
      },
    },
  );
}
