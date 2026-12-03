/**
 * 酉空间
 *
 * 一句话：复内积先共轭再相乘 —— 交换两个向量只换出共轭；
 * 酉变换是这套内积下的保长变换。
 *
 * 一、⟨u,v⟩ = ūv 落在复平面上：实部是欧氏内积，虚部是有向面积。
 * 二、U(θ,φ) 把 z=(z₁,z₂) 的两个复分量互相搬，平方和始终不变。
 * 三、共轭 → 正定 → 范数 → 保长：这条链就是酉空间的骨架。
 */
import { deg, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { el } from '../svg';
import type { VizDefinition } from '../types';
import { abs, abs2, applyMat, arg, c, conj, hermite, rotation, type C, type C2 } from './math';

/** 固定的 u = 1.5 + 0.4i */
const U: C = c(1.5, 0.4);
const V_RADIUS = 1.2;

/** 第二节的向量：z = (1, i)，两个分量各自长度为 1 */
const Z: C2 = { z1: c(1, 0), z2: c(0, 1) };

const A_SECONDS = [2.6, 3.4, 3.8];
const B_SECONDS = [3.0, 3.6, 3.4];
const C_SECONDS = [4.6];

const A_ENDS = timing(A_SECONDS).ends;
const B_ENDS = timing(B_SECONDS).ends;
const C_T = timing(C_SECONDS);

export function createViz(): VizDefinition {
  // ── 第一节：⟨u,v⟩ = ūv 在复平面上 ─────────────────────────
  let plotA: Plot | null = null;
  let angleUser: number | null = null;
  let lastA = 0;
  let readsA: {
    re: ReturnType<typeof readout>;
    im: ReturnType<typeof readout>;
    mod: ReturnType<typeof readout>;
    delta: ReturnType<typeof readout>;
  } | null = null;

  /** 幕一让 v 扫过一段角；之后固定在 2.35 rad，便于看镜像 */
  const angleAt = (t: number): number => {
    if (angleUser !== null) return angleUser;
    const { index, local } = phaseOf(t, A_ENDS);
    return index === 0 ? lerp(0.55, 2.35, smoothstep(0.06, 0.94, local)) : 2.35;
  };

  const drawA = (t: number): void => {
    lastA = t;
    const plot = plotA;
    if (!plot) return;

    const { index, local } = phaseOf(t, A_ENDS);
    const theta = angleAt(t);
    const v = c(V_RADIUS * Math.cos(theta), V_RADIUS * Math.sin(theta));
    const p = hermite(U, v);
    const radius = abs(U) * V_RADIUS;
    const unit = plot.sx(1) - plot.sx(0);

    plot.clear();
    plot.axes({ xLabel: 'Re', yLabel: 'Im' });

    // |⟨u,v⟩| = |u||v|：两个积点始终落在这个圆上
    plot.circle(0, 0, radius * unit, {
      stroke: 'var(--bm-chart-outline)',
      width: 1.2,
      dash: '4 6',
      opacity: 0.8,
    });

    // 第二幕：把实轴当成镜面
    const mirror = index === 1 ? smoothstep(0.08, 0.5, local) : index >= 2 ? 0.5 : 0;
    if (mirror > 0.01) {
      plot.segment([-2.6, 0], [2.6, 0], {
        color: 'var(--bm-chart-outline)',
        width: 1.6,
        opacity: mirror,
      });
    }

    plot.arrow([0, 0], [U.re, U.im], {
      color: 'var(--bm-accent)',
      width: 2.4,
      label: 'u',
    });
    plot.arrow([0, 0], [v.re, v.im], {
      color: 'var(--bm-chart-line)',
      width: 2.2,
      label: 'v',
    });

    const dotAlpha = index === 0 ? smoothstep(0.08, 0.4, local) : 1;
    plot.segment([0, 0], [p.re, p.im], {
      color: 'var(--bm-chart-outline)',
      width: 1,
      dash: '3 4',
      opacity: 0.6 * dotAlpha,
    });
    plot.dot(p.re, p.im, {
      r: 5.5,
      fill: 'var(--bm-chart-dot)',
      opacity: dotAlpha,
      label: 'ūv',
      labelAt: 'right',
    });

    // 第二幕：交换次序 → 共轭，两点关于实轴对称
    if (index >= 1) {
      const q = conj(p);
      const alpha = index === 1 ? smoothstep(0.4, 0.8, local) : 0.85;
      plot.segment([p.re, p.im], [q.re, q.im], {
        color: 'var(--bm-chart-outline)',
        width: 1,
        dash: '2 4',
        opacity: alpha,
      });
      plot.dot(q.re, q.im, {
        r: 5,
        fill: 'var(--bm-accent)',
        opacity: alpha,
        label: 'v̄u',
        labelAt: 'right',
      });
    }

    // 第三幕：实部就是欧氏内积
    if (index >= 2) {
      const alpha = smoothstep(0.1, 0.5, local);
      plot.segment([p.re, p.im], [p.re, 0], {
        color: 'var(--bm-chart-outline)',
        width: 1,
        dash: '3 4',
        opacity: alpha,
      });
      plot.segment([0, 0], [p.re, 0], {
        color: 'var(--bm-accent)',
        width: 3,
        opacity: alpha * 0.4,
      });
      plot.dot(p.re, 0, { r: 4, fill: 'var(--bm-accent)', opacity: alpha });
      plot.text(p.re, -0.34, '|u||v|cos Δ', {
        size: 12,
        color: 'var(--bm-fg-muted)',
        anchor: p.re >= 0 ? 'start' : 'end',
      });
    }

    readsA?.re.set(p.re.toFixed(3));
    readsA?.im.set(p.im.toFixed(3));
    readsA?.mod.set(radius.toFixed(3));
    readsA?.delta.set(`${deg(theta - arg(U)).toFixed(1)}°`);
  };

  // ── 第二节：酉变换把分量搬来搬去，长度不变 ────────────────
  let plotB: Plot | null = null;
  let barLayer: SVGGElement | null = null;
  let phiUser = Math.PI / 2;
  let lastB = 0;
  let readsB: {
    z1: ReturnType<typeof readout>;
    z2: ReturnType<typeof readout>;
    total: ReturnType<typeof readout>;
  } | null = null;

  /** θ 在幕一、二里连续从 0 转到 π/2；右栏的读数与 slider 都读它 */
  const thetaAt = (t: number): number => {
    const { index, local } = phaseOf(t, B_ENDS);
    if (index === 0) return 0;
    if (index === 1) return lerp(0, Math.PI / 4, smoothstep(0.08, 0.92, local));
    return lerp(Math.PI / 4, Math.PI / 2, smoothstep(0.08, 0.92, local));
  };

  const drawB = (t: number): void => {
    lastB = t;
    const plot = plotB;
    if (!plot) return;

    const { index, local } = phaseOf(t, B_ENDS);
    const theta = thetaAt(t);
    const image = applyMat(rotation(theta, phiUser), Z);
    const total = abs2(image.z1) + abs2(image.z2);

    plot.clear();
    plot.axes({ xLabel: 'Re', yLabel: 'Im' });

    // 原来的位置：淡虚线，用来对照「长度没变、方向变了」
    const ghost = index === 0 ? smoothstep(0.05, 0.35, local) : 0.22;
    if (ghost > 0.01) {
      plot.arrow([0, 0], [Z.z1.re, Z.z1.im], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '3 4',
        opacity: ghost,
      });
      plot.arrow([0, 0], [Z.z2.re, Z.z2.im], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '3 4',
        opacity: ghost,
      });
    }

    plot.arrow([0, 0], [image.z1.re, image.z1.im], {
      color: 'var(--bm-accent)',
      width: 2.4,
      label: 'z₁',
    });
    plot.arrow([0, 0], [image.z2.re, image.z2.im], {
      color: 'var(--bm-chart-line)',
      width: 2.2,
      dash: '7 5',
      label: 'z₂',
    });

    // 底部的比例条：两段之和恒等于 ‖z‖² = 2
    const bars = barLayer;
    if (bars) {
      bars.replaceChildren();
      const x0 = 70;
      const w = 360;
      const y = 548;
      const h = 12;
      const split = (abs2(image.z1) / 2) * w;
      bars.append(
        el('rect', { x: x0, y, width: w, height: h, rx: 6, fill: 'var(--bm-brand-a08)' }),
        el('rect', {
          x: x0,
          y,
          width: Math.max(0, split),
          height: h,
          rx: 3,
          fill: 'var(--bm-accent)',
        }),
        el('rect', {
          x: x0 + split,
          y,
          width: Math.max(0, w - split),
          height: h,
          rx: 3,
          fill: 'var(--bm-chart-outline)',
          opacity: 0.9,
        }),
      );
      const label = (x: number, text: string, anchor: string): void => {
        const node = el('text', {
          x,
          y: y - 8,
          'text-anchor': anchor,
          class: 'kit-plot__text',
          'font-size': 11,
          fill: 'var(--bm-fg-muted)',
        });
        node.textContent = text;
        bars.append(node);
      };
      label(x0, '|z₁|²', 'start');
      label(x0 + w, '|z₂|²', 'end');
      const sum = el('text', {
        x: x0 + w + 14,
        y: y + 10,
        class: 'kit-plot__text',
        'font-size': 11,
        fill: 'var(--bm-fg-muted)',
      });
      sum.textContent = '和 = 2';
      bars.append(sum);
    }

    readsB?.z1.set(abs(image.z1).toFixed(3));
    readsB?.z2.set(abs(image.z2).toFixed(3));
    readsB?.total.set(total.toFixed(3));
  };

  // ── 第三节：小结图 ────────────────────────────────
  let plotC: Plot | null = null;

  const drawC = (t: number): void => {
    const plot = plotC;
    if (!plot) return;
    const { local } = phaseOf(t, C_T.ends);

    plot.clear();

    const fade = (p: number): number => smoothstep(0.02, 0.16, p);

    const box = (x: number, width: number, p: number, title: string, body: string): void => {
      const alpha = fade(p);
      if (alpha <= 0.01) return;
      plot.rect(x, -0.55, width, 1.5, {
        fill: 'var(--bm-chart-area)',
        opacity: alpha,
        rx: 20,
      });
      const g = plot.layer();
      g.setAttribute('opacity', String(alpha));
      const head = el('text', {
        x: plot.sx(x + width / 2),
        y: plot.sy(0.5),
        'text-anchor': 'middle',
        class: 'kit-plot__text',
        'font-size': 16,
        fill: 'var(--bm-fg-strong)',
      });
      head.textContent = title;
      const detail = el('text', {
        x: plot.sx(x + width / 2),
        y: plot.sy(-0.08),
        'text-anchor': 'middle',
        class: 'kit-plot__text',
        'font-size': 12,
        fill: 'var(--bm-fg-muted)',
      });
      detail.textContent = body;
      g.append(head, detail);
    };

    const arrow = (from: number, to: number, p: number): void => {
      const p0 = smoothstep(0, 0.16, p);
      if (p0 <= 0.01) return;
      plot.arrow([from, 0.2], [lerp(from, to, p0), 0.2], {
        color: 'var(--bm-accent)',
        width: 2,
        opacity: p0,
      });
    };

    box(-5.2, 3.0, local, '复内积 ⟨u,v⟩ = ūv', '第一个变量先取共轭');
    arrow(-2.05, -1.6, local - 0.3);
    box(-1.5, 3.0, local - 0.5, '共轭对称 → 正定', '⟨z,z⟩ = ‖z‖² ≥ 0，仅 z=0 取等');
    arrow(1.65, 2.1, local - 0.72);
    box(2.2, 3.0, local - 0.86, '酉变换 U*U = I', '‖Uz‖ = ‖z‖，内积也不变');
  };

  return lesson(
    {
      title: '一、复内积为什么要共轭',
      intro: '实数里 ⟨u,v⟩=u·v 是对称的；换成复数，先共轭再相乘才对得上长度。',
      seconds: A_SECONDS,
      captions: [
        '复内积 $\\langle u,v\\rangle=\\bar u\\,v$ 仍是一个复数。',
        '交换次序只换出共轭：两个积点关于实轴对称。',
        '实部是欧氏内积，虚部是两向量的有向面积。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 580,
          height: 580,
          xDomain: [-2.7, 2.7],
          yDomain: [-2.7, 2.7],
          equal: true,
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '一个复数，两个信息',
          body: '模长只由 $|u|$、$|v|$ 决定，辐角是两个向量的夹角。',
          formula: '\\langle u,v\\rangle=\\bar u\\,v=|u||v|e^{i\\Delta}',
        });
        readsA = {
          re: readout(host, { label: 'Re⟨u,v⟩' }),
          im: readout(host, { label: 'Im⟨u,v⟩' }),
          mod: readout(host, { label: '|⟨u,v⟩|' }),
          delta: readout(host, { label: '夹角 Δ' }),
        };
        slider(host, {
          label: 'v 的方向',
          min: 0,
          max: Math.PI * 2,
          step: 0.01,
          value: 2.35,
          format: (value) => `${deg(value).toFixed(0)}°`,
          onInput(value) {
            angleUser = value;
            drawA(lastA);
          },
        });
        hint(host, '共轭不是修饰：没有它，$\\langle v,v\\rangle$ 就不一定是实数。');
        drawA(lastA);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '二、酉变换只搬分量，不改长度',
      intro: '取 z=(1, i)：两个复分量各是一支箭头。乘上一个酉矩阵，它们互相搬。',
      seconds: B_SECONDS,
      captions: [
        '两个复分量各是一支箭头：$z=(z_1,z_2)$。',
        '$\\theta=45^\\circ$ 时 $z_1$ 被整个转到 $z_2$ 上。',
        '$|z_1|^2+|z_2|^2$ 一直是 2：长度没被改变。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 580,
          height: 580,
          xDomain: [-2.4, 2.4],
          yDomain: [-2.4, 2.4],
          equal: true,
        });
        barLayer = el('g', {});
        plotB.svg.append(barLayer);
        drawB(0);
      },
      mountPanel(host, ctx) {
        // ctx 用于把 φ 的变化反向驱动到进度上（见下面的滑杆）
        card(host, {
          title: '酉矩阵',
          body: '两列在复内积下标准正交，所以 $U^*U=I$。',
          formula: 'U=\\begin{pmatrix}\\cos\\theta & -e^{-i\\varphi}\\sin\\theta\\\\ e^{i\\varphi}\\sin\\theta & \\cos\\theta\\end{pmatrix}',
        });
        readsB = {
          z1: readout(host, { label: '|z₁|' }),
          z2: readout(host, { label: '|z₂|' }),
          total: readout(host, { label: '‖Uz‖²' }),
        };
        slider(host, {
          label: '相位 φ',
          min: 0,
          max: Math.PI * 2,
          step: 0.01,
          value: phiUser,
          format: (value) => `${deg(value).toFixed(0)}°`,
          onInput(value) {
            phiUser = value;
            // 第一幕 θ=0，U 还是单位阵：先把进度推到 φ 真正起作用的位置
            if (ctx.progress < B_ENDS[0] + 1e-6) ctx.setProgress(B_ENDS[0] + 0.02);
            drawB(lastB);
          },
        });
        hint(host, '$\\|Uz\\|^2=\\langle Uz,Uz\\rangle=\\langle z,U^*Uz\\rangle=\\|z\\|^2$。');
        drawB(lastB);
      },
      update(t) {
        drawB(t);
      },
    },
    {
      title: '三、一条链：共轭 → 正定 → 保长',
      intro: '酉变换凭什么保长？因为内积本身在它下面不变。',
      seconds: C_SECONDS,
      captions: ['共轭对称给出正定内积，酉变换就是保长的复线性变换。'],
      columns: 0,
      mountFigure(host) {
        plotC = new Plot(host, {
          width: 760,
          height: 420,
          xDomain: [-5.6, 5.6],
          yDomain: [-3.2, 3.2],
          padding: [12, 12, 12, 12],
        });
        drawC(0);
      },
      update(t) {
        drawC(t);
      },
    },
  );
}
