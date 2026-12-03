/**
 * 微分流形与坐标卡
 *
 * 一句话：弯曲的空间没法用一张平整的地图盖住，但可以用几张，且它们在重叠处要能换算。
 *
 * 第一节：球面 S² 用两张球极投影盖住。北卡的像是球面去掉北极 ——
 * 点越靠近北极，坐标越大，最后跑掉；第二张卡（从南极投）正好接住那里。
 * 第二节：p 处挂一块切平面，它随 p 一起移动；两条转动向量场的「正方形」
 * 回不到起点，缺口就是括号 [X, Y]。
 * 第三节：两张卡上的两个函数和为 1，各自支集落在自己的卡里 —— 单位分解。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  addV,
  commutatorLoop,
  fieldX,
  fieldY,
  len,
  northChart,
  partition,
  projection,
  scaleV,
  southChart,
  spherePoint,
  tangentBasis,
  transition,
  unit,
  type V3,
} from './math';

const TIMER_A = timing([3.6, 3.8, 4.2]);
const TIMER_B = timing([3.2, 3.6, 4.4]);
const TIMER_C = timing([3.4, 3.6, 3.8]);

const PLANE_TOP = 1.55;
const PLANE_BOTTOM = -1.55;
/** 像点飞得比这个还远，就按「发散」处理 */
const FAR = 3.1;

const fmt = (v: number): string => (Number.isFinite(v) && Math.abs(v) < 1e3 ? v.toFixed(2) : '∞');

export function createViz() {
  // ── 第一节：两张坐标卡 ──────────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastA = 0;
  const readNorth = { node: null as ReturnType<typeof readout> | null };
  const readSouth = { node: null as ReturnType<typeof readout> | null };
  const readTrans = { node: null as ReturnType<typeof readout> | null };

  const pointAt = (t: number): { psi: number; phi: number } => {
    const { index, local } = phaseOf(t, TIMER_A.ends);
    const psi =
      index === 0
        ? lerp(-0.7, 0.7, smoothstep(0, 1, local))
        : index === 1
          ? lerp(0.7, 1.47, smoothstep(0, 1, local))
          : lerp(1.47, 1.24, smoothstep(0, 1, local));
    return { psi, phi: 0.5 + 1.5 * t };
  };

  const drawA3 = (t: number): void => {
    lastA = t;
    const view = sceneA;
    if (!view) return;
    const { index } = phaseOf(t, TIMER_A.ends);
    const { psi, phi } = pointAt(t);
    const p = spherePoint(psi, phi);

    view.begin();
    view.surface((u, v) => spherePoint(u, v), {
      u: [-Math.PI / 2, Math.PI / 2],
      v: [0, Math.PI * 2],
      res: [18, 34],
      fill: PALETTE.accent,
      alpha: 0.2,
      seam: true,
    });

    // 两个极点
    view.point([0, 0, 1], { color: PALETTE.strong, radius: 4.6 });
    view.point([0, 0, -1], { color: PALETTE.strong, radius: 4.6 });
    view.label([0, 0, 1.34], 'N');
    view.label([0, 0, -1.34], 'S');

    // 北卡：下方平面 + 从 N 穿过的射线
    view.plane([0, 0, PLANE_BOTTOM], [2.0, 0, 0], [0, 2.0, 0], {
      fill: PALETTE.accent,
      alpha: 0,
      outline: PALETTE.muted,
      outlineDash: '4 5',
      outlineAlpha: 0.75,
    });

    const imgNorth = projection(p, PLANE_BOTTOM);
    const far = imgNorth ? Math.hypot(imgNorth[0], imgNorth[1]) > FAR : true;
    const capped: V3 | null =
      imgNorth && !far
        ? imgNorth
        : imgNorth
          ? [
              (imgNorth[0] / Math.hypot(imgNorth[0], imgNorth[1])) * FAR,
              (imgNorth[1] / Math.hypot(imgNorth[0], imgNorth[1])) * FAR,
              PLANE_BOTTOM,
            ]
          : null;

    // 射线 N → p → 平面
    view.curve([[0, 0, 1], p], {
      color: PALETTE.accentSoft,
      width: 1.2,
      dash: '4 5',
      opacity: 0.85,
    });
    if (capped) {
      view.curve([p, capped], {
        color: PALETTE.accentSoft,
        width: 1.2,
        dash: '4 5',
        opacity: 0.85,
      });
      view.point(capped, { color: PALETTE.strong, radius: 4.4 });
      if (!far) {
        view.label([capped[0], capped[1], PLANE_BOTTOM - 0.16], 'P₁');
      } else {
        view.label([capped[0], capped[1], PLANE_BOTTOM - 0.34], 'P₁ → ∞');
      }
      // 平面上从原点到像点的一条半径，帮助看清「离原点多远」
      view.curve(
        [
          [0, 0, PLANE_BOTTOM],
          [capped[0], capped[1], PLANE_BOTTOM],
        ],
        { color: PALETTE.accent, width: 1.4, opacity: 0.5 },
      );
    }

    // 南卡：只在第三幕出现
    const showSouth = index >= 2 ? smoothstep(0, 0.35, (t - TIMER_A.ends[1]) / Math.max(1e-6, TIMER_A.ends[2] - TIMER_A.ends[1])) : 0;
    if (showSouth > 0.02) {
      view.plane([0, 0, PLANE_TOP], [2.0, 0, 0], [0, 2.0, 0], {
        fill: PALETTE.accent,
        alpha: 0,
        outline: PALETTE.muted,
        outlineDash: '4 5',
        outlineAlpha: 0.75 * showSouth,
      });
      const imgSouth = projection(p, PLANE_TOP);
      if (imgSouth && Math.hypot(imgSouth[0], imgSouth[1]) <= FAR) {
        view.curve([[0, 0, -1], p], {
          color: PALETTE.accentSoft,
          width: 1.2,
          dash: '4 5',
          opacity: 0.85 * showSouth,
        });
        view.curve([p, imgSouth], {
          color: PALETTE.accentSoft,
          width: 1.2,
          dash: '4 5',
          opacity: 0.85 * showSouth,
        });
        view.point(imgSouth, { color: PALETTE.strong, radius: 4.4 });
        view.label([imgSouth[0], imgSouth[1], PLANE_TOP + 0.2], 'P₂');
        view.curve(
          [
            [0, 0, PLANE_TOP],
            [imgSouth[0], imgSouth[1], PLANE_TOP],
          ],
          { color: PALETTE.accent, width: 1.4, opacity: 0.5 * showSouth },
        );
      }
    }

    // p 本身
    view.point(p, { color: PALETTE.strong, radius: 5.4 });
    if (Math.abs(p[2]) < 0.93) view.label([p[0], p[1], p[2] + 0.22], 'p');
    view.end();

    const c1 = northChart(p);
    const c2 = southChart(p);
    const w = transition(c1.u, c1.v);
    readNorth.node?.set(`(u, v) = (${fmt(c1.u)}, ${fmt(c1.v)})`);
    readSouth.node?.set(`(u′, v′) = (${fmt(c2.u)}, ${fmt(c2.v)})`);
    readTrans.node?.set(
      showSouth > 0.3 ? `反演给出 (${fmt(w.u)}, ${fmt(w.v)})` : '第二张卡还没出场',
    );
  };

  // ── 第二节：切平面与向量场 ──────────────────────────────
  let sceneB: Scene3D | null = null;
  let lastB = 0;
  let psiBase = 0.42;
  let phiBase = 1.1;
  const readNormal = { node: null as ReturnType<typeof readout> | null };
  const readBracket = { node: null as ReturnType<typeof readout> | null };

  const pointB = (t: number): { psi: number; phi: number; p: V3 } => {
    // 播放时点沿纬线缓慢移动：切平面跟着一起转
    const phi = phiBase + 0.9 * (t - 0.5);
    const psi = psiBase;
    return { psi, phi, p: spherePoint(psi, phi) };
  };

  const drawB3 = (t: number): void => {
    lastB = t;
    const view = sceneB;
    if (!view) return;
    const { index, local } = phaseOf(t, TIMER_B.ends);
    const { psi, phi, p } = pointB(t);
    const { dPsi, dPhi } = tangentBasis(psi, phi);

    view.begin();
    view.surface((u, v) => spherePoint(u, v), {
      u: [-Math.PI / 2, Math.PI / 2],
      v: [0, Math.PI * 2],
      res: [16, 30],
      fill: PALETTE.accent,
      alpha: index === 0 ? 0.22 : 0.14,
      seam: true,
    });

    // 切平面：由 ∂/∂ψ 与 ∂/∂φ 张成
    view.plane(p, scaleV(dPsi, 0.62), scaleV(dPhi, 0.62), {
      fill: PALETTE.accent,
      alpha: 0.16,
      outline: PALETTE.muted,
      outlineDash: '4 4',
      outlineAlpha: 0.8,
    });
    view.arrow([0, 0, 0], scaleV(p, 1.42), {
      color: PALETTE.muted,
      width: 1.2,
      dash: '5 5',
      opacity: 0.7,
    });
    view.arrow(p, scaleV(p, 1.35), { color: PALETTE.strong, width: 1.8 });
    view.arrow(p, addV(p, scaleV(dPsi, 0.62)), { color: PALETTE.accent, width: 2 });
    view.arrow(p, addV(p, scaleV(dPhi, 0.62)), { color: PALETTE.accentSoft, width: 2 });
    view.label(addV(p, scaleV(dPsi, 0.72)), '∂ψ', { size: 12 });
    view.label(addV(p, scaleV(dPhi, 0.72)), '∂φ', { size: 12 });
    view.point(p, { color: PALETTE.strong, radius: 5 });

    // 向量场
    const showFields = index >= 1 ? smoothstep(0, 0.4, local) : 0;
    if (showFields > 0.02) {
      const L = 0.15;
      for (let i = 1; i < 6; i += 1) {
        const psiG = -Math.PI / 2 + (Math.PI * i) / 6;
        for (let j = 0; j < 10; j += 1) {
          const phiG = (Math.PI * 2 * j) / 10 + 0.12;
          const q = spherePoint(psiG, phiG);
          for (const [field, color] of [
            [fieldX, PALETTE.accent],
            [fieldY, PALETTE.accentSoft],
          ] as const) {
            const v = field(q);
            const l = len(v);
            if (l < 0.08) continue;
            view.arrow(q, addV(q, scaleV(unit(v), L)), {
              color,
              width: 1.2,
              opacity: 0.62 * showFields,
            });
          }
        }
      }
    }

    // 括号：四步回路
    const showLoop = index >= 2 ? smoothstep(0.02, 0.3, local) : 0;
    if (showLoop > 0.02) {
      const eps = 0.075 + 0.2 * smoothstep(0, 0.9, local);
      const loop = commutatorLoop(p, eps);
      view.curve(loop.path, { color: PALETTE.strong, width: 2.4, opacity: showLoop });
      for (const q of loop.path) {
        view.point(q, { color: PALETTE.strong, radius: 3.2 });
      }
      const gapLen = len(loop.gap);
      if (gapLen > 1e-9) {
        // 缺口按 1/ε² 放大，否则在球面上根本看不见
        const boosted = unit(loop.gap);
        view.arrow(loop.path[4], addV(loop.path[4], scaleV(boosted, 0.34)), {
          color: PALETTE.warm,
          width: 2.6,
          opacity: showLoop,
        });
        view.label(addV(loop.path[4], scaleV(boosted, 0.44)), '[X, Y]', { size: 12 });
      }
      readBracket.node?.set(
        `ε = ${eps.toFixed(2)}，缺口 |·| = ${gapLen.toFixed(4)}（≈ ε²·|[X,Y]|）`,
      );
    } else {
      readBracket.node?.set('沿 X、Y、−X、−Y 走一圈，回不到起点');
    }

    view.end();
    readNormal.node?.set(`(x, y, z) = (${p[0].toFixed(2)}, ${p[1].toFixed(2)}, ${p[2].toFixed(2)})`);
  };

  // ── 第三节：单位分解 ────────────────────────────────────
  let plotC: Plot | null = null;
  let lastC = 0;
  let probeZ = 0.3;
  const readPartition = { node: null as ReturnType<typeof readout> | null };

  const drawC = (t: number): void => {
    lastC = t;
    const plot = plotC;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_C.ends);
    plot.clear();
    plot.axes({ grid: false, labels: true, xLabel: 'z（南极 → 北极）', yLabel: '值', xTicks: 4, yTicks: 4 });

    const fadeA = 0.35 + 0.65 * smoothstep(0, 0.35, local);
    const fadeSupport = index >= 1 ? smoothstep(0, 0.4, local) : 0;
    const fadeSum = index >= 2 ? smoothstep(0, 0.4, local) : 0;

    // 支集边界：从 ±0.5 处切开
    if (fadeSupport > 0.02) {
      for (const z of [-0.5, 0.5]) {
        plot.segment([z, -0.1], [z, 1.12], {
          color: 'var(--bm-chart-divider)',
          width: 1.1,
          dash: '3 5',
          opacity: fadeSupport * 0.9,
        });
      }
      plot.text(-0.96, 1.06, '支集 ψ_N（不含北极）', {
        anchor: 'start',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
      plot.text(0.96, 1.06, '支集 ψ_S（不含南极）', {
        anchor: 'end',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }

    const north: Array<[number, number]> = [];
    const south: Array<[number, number]> = [];
    for (let i = 0; i <= 120; i += 1) {
      const z = -1 + (2 * i) / 120;
      const { psiNorth, psiSouth } = partition(z);
      north.push([z, psiNorth]);
      south.push([z, psiSouth]);
    }
    plot.curve(north, { color: 'var(--bm-chart-line)', width: 3, opacity: fadeA });
    plot.curve(south, {
      color: 'var(--bm-chart-outline)',
      width: 3,
      dash: '7 6',
      opacity: fadeA,
    });

    if (fadeSum > 0.02) {
      plot.segment([-1, 1], [1, 1], {
        color: 'var(--bm-chart-divider)',
        width: 1.4,
        dash: '2 5',
        opacity: fadeSum,
      });
      plot.text(0.06, 1.05, 'ψ_N + ψ_S ≡ 1', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
    }

    // 探针：任意一点，两个函数至少一个非零
    const here = partition(probeZ);
    plot.segment([probeZ, -0.1], [probeZ, 1.05], {
      color: 'var(--bm-chart-outline)',
      width: 1,
      dash: '2 4',
      opacity: 0.85,
    });
    plot.dot(probeZ, here.psiNorth, { r: 5, fill: 'var(--bm-chart-dot)' });
    plot.dot(probeZ, here.psiSouth, { r: 5, fill: 'var(--bm-chart-line)' });
    readPartition.node?.set(
      `ψ_N = ${here.psiNorth.toFixed(2)}，ψ_S = ${here.psiSouth.toFixed(2)}，和 = 1`,
    );

    void fadeSum;
  };

  return lesson(
    {
      title: '两张卡盖住球面',
      intro: '球面不是平的。球极投影能把它大部分压平，但总有一个点跑掉。',
      seconds: [3.6, 3.8, 4.2],
      captions: [
        '从北极发出射线，穿过 $p$ 落到平面上 —— 这就是北卡的坐标。',
        '$p$ 越靠近北极，坐标越大：北卡少了北极这一个点。',
        '换南极再投一张卡，北极就有坐标了；重叠处靠反演换算。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        const box = document.createElement('div');
        box.style.width = '100%';
        box.style.aspectRatio = '16 / 11';
        host.append(box);
        sceneA = new Scene3D(box, {
          yaw: -0.55,
          pitch: 0.32,
          padding: 0.18,
          label: '球面、两个极点与两张球极投影的平面',
        });
        sceneA.onChange = () => drawA3(lastA);
        drawA3(0);
        return () => {
          sceneA?.destroy();
          sceneA = null;
        };
      },
      mountPanel(host) {
        readNorth.node = readout(host, { label: '北卡坐标 (u, v)' });
        readSouth.node = readout(host, { label: '南卡坐标 (u′, v′)' });
        readTrans.node = readout(host, { label: '把北卡坐标反演一下' });
        hint(host, '重叠处 $u^{\\prime}=\\dfrac{u}{u^2+v^2}$，$v^{\\prime}=\\dfrac{v}{u^2+v^2}$ —— 光滑地换算。');
        card(host, {
          title: '一个 $n$ 维流形',
          body: '每点落在某张卡里，卡把那一块变成 $\\mathbb{R}^n$；卡与卡之间的换标是光滑的。',
          formula: '\\varphi_\\beta\\circ\\varphi_\\alpha^{-1}',
        });
      },
      update(t) {
        drawA3(t);
      },
    },
    {
      title: '切平面与向量场',
      intro: '流形上没有「方向」可言，但每点都挂着一块平坦的切空间。',
      seconds: [3.2, 3.6, 4.4],
      captions: [
        '切平面由 $\\partial_\\psi$、$\\partial_\\phi$ 张成，p 一动它就跟着转。',
        '两条转动向量场处处切于球面 —— 但它们各自都有零点。',
        '沿 $X, Y, -X, -Y$ 走一圈回不到起点：缺口就是括号 $[X,Y]$。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        const box = document.createElement('div');
        box.style.width = '100%';
        box.style.aspectRatio = '16 / 11';
        host.append(box);
        sceneB = new Scene3D(box, {
          yaw: -0.5,
          pitch: 0.42,
          padding: 0.16,
          label: '球面上的切平面、两条向量场与括号回路',
        });
        sceneB.onChange = () => drawB3(lastB);
        drawB3(0);
        return () => {
          sceneB?.destroy();
          sceneB = null;
        };
      },
      mountPanel(host) {
        slider(host, {
          label: '纬度 ψ',
          min: -1.15,
          max: 1.15,
          step: 0.01,
          value: psiBase,
          format: (value) => `${((value * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            psiBase = value;
            drawB3(lastB);
          },
        });
        slider(host, {
          label: '经度起点 φ',
          min: 0,
          max: 6.28,
          step: 0.01,
          value: phiBase,
          format: (value) => `${((value * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            phiBase = value;
            drawB3(lastB);
          },
        });
        readNormal.node = readout(host, { label: '切点 p' });
        readBracket.node = readout(host, { label: '回路缺口' });
        hint(host, '播放时 p 沿纬线缓慢移动，切平面跟着转；滑杆改的是起点。');
        card(host, {
          title: '切空间',
          body: '切向量场对括号封闭：两条切向场的括号仍是切向场。',
          formula: '[X,Y]=XY-YX',
        });
      },
      update(t) {
        drawB3(t);
      },
    },
    {
      title: '单位分解',
      intro: '把局部做出来的东西拼成整体，靠的是一组和为 1 的函数。',
      seconds: [3.4, 3.6, 3.8],
      captions: [
        '靠近南极时 $\\psi_N=1$，靠近北极时 $\\psi_N=0$：它只在自己那张卡里出力。',
        '$\\psi_N$ 的支集不含北极，$\\psi_S$ 的支集不含南极 —— 正好各归一卡。',
        '两者加起来恒等于 1：每一点至少有一个函数非零，可以放心拼接。',
      ],
      pauseAtSegments: [0, 2],
      columns: 1,
      mountFigure(host) {
        plotC = new Plot(host, {
          width: 660,
          height: 440,
          xDomain: [-1.08, 1.08],
          yDomain: [-0.14, 1.16],
          padding: [24, 30, 48, 62],
        });
        drawC(0);
      },
      mountPanel(host) {
        slider(host, {
          label: '取一点 z',
          min: -1,
          max: 1,
          step: 0.01,
          value: probeZ,
          onInput(value) {
            probeZ = value;
            drawC(lastC);
          },
        });
        readPartition.node = readout(host, { label: '这一点的两个权重' });
        hint(host, '支集要落在卡里：靠近北极处 $\\psi_N$ 必须已经是 0。');
        card(host, {
          title: '单位分解',
          body: '一族非负光滑函数，和为 1，各自支集落在对应的坐标卡里。',
          formula: '\\sum_i\\psi_i=1',
        });
      },
      update(t) {
        drawC(t);
      },
    },
  );
}