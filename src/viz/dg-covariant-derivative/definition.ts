/**
 * 协变微分
 *
 * 一句话：曲面上的导数必须把「垂直曲面」的那一半扔掉，留下的切向部分才是
 * 曲面自己的导数；而它决定了平行移动绕一圈会不会转角。
 *
 * 第一节：切向量沿纬线走，普通导数 dT/ds 分成法向与切向两半，切向那半的
 *         模长正是测地曲率 cotθ。
 * 第二节：把一支箭头沿纬线平行移动一整圈，回来时与出发方向差 2π(1−cosθ) ——
 *         恰好等于这条纬线围住的球冠面积。
 */
import { smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Scene3D, type V3 } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  NORMAL_CURVATURE,
  capArea,
  ePhi,
  eTheta,
  geodesicCurvature,
  holonomy,
  parallelArc,
  parallelRadius,
  spherePoint,
  tangentDerivative,
  transportedVector,
  unit3,
} from './math';

const TAU = Math.PI * 2;
const DEG = 180 / Math.PI;
const RAD = Math.PI / 180;

const TIMER_A = timing([4.6, 4.4, 3.8]);
const TIMER_B = timing([6.2, 3.6, 4.2]);

/** 极角范围：太靠近极点时 cotθ 爆掉，太靠近赤道时转角又接近 0 */
const THETA_MIN = 20;
const THETA_MAX = 75;

function stage(host: HTMLElement, label: string, pitch: number): { scene: Scene3D; destroy: () => void } {
  const box = document.createElement('div');
  box.style.width = '100%';
  box.style.aspectRatio = '4 / 3';
  box.style.maxHeight = '440px';
  box.style.position = 'relative';
  host.append(box);
  const scene = new Scene3D(box, { yaw: -0.7, pitch, padding: 0.16, label });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

/** 从 at 出发、沿 dir 走 length 的箭头 */
function arrowTo(scene: Scene3D, at: V3, dir: V3, length: number, color: string, width = 2.4, opacity = 1): void {
  const u = unit3(dir, length);
  scene.arrow(at, [at[0] + u[0], at[1] + u[1], at[2] + u[2]], { color, width, opacity });
}

/** 球面本身（含经纬网），给所有画面一个共同的参照系 */
function sphere(scene: Scene3D, alpha = 0.1): void {
  scene.surface((theta, phi) => spherePoint(theta, phi), {
    u: [0.02, Math.PI - 0.02],
    v: [0, TAU],
    res: [18, 36],
    fill: PALETTE.accent,
    alpha,
    wire: PALETTE.accentSoft,
    wireAlpha: 0.16,
  });
}

export function createViz() {
  // ── 第一节：导数的两半 ────────────────────────────────
  let sceneA: Scene3D | null = null;
  let stateA = { index: 0, local: 0 };
  const paramsA = { theta: 35 };
  let readsA: {
    kg: ReturnType<typeof readout>;
    kn: ReturnType<typeof readout>;
    total: ReturnType<typeof readout>;
  } | null = null;

  const drawA = (index: number, local: number): void => {
    stateA = { index, local };
    if (!sceneA) return;

    const theta = paramsA.theta * RAD;
    const phiEnd = TAU * 0.55;
    // 第一幕：点沿纬线走；之后停在终点
    const phi = index === 0 ? smoothstep(0.04, 0.92, local) * phiEnd : phiEnd;
    const p = spherePoint(theta, phi);
    const split = index >= 1 ? smoothstep(0.05, 0.5, local) : 0;
    const kg = geodesicCurvature(theta);

    sceneA.begin();
    sphere(sceneA);

    // 走过的纬线：加粗表示路径
    sceneA.curve(parallelArc(theta, 0, phi), { color: PALETTE.accent, width: 3 });
    // 还没走的部分：虚线
    if (phi < phiEnd - 0.01) {
      sceneA.curve(parallelArc(theta, phi, phiEnd), {
        color: PALETTE.accentSoft,
        width: 1.6,
        dash: '5 5',
        opacity: 0.7,
      });
    }

    // 切向量 T 与它的导数分解
    const t = ePhi(theta, phi);
    arrowTo(sceneA, p, t, 0.46, PALETTE.strong, 2.6);

    if (split > 0.01) {
      const d = tangentDerivative(theta, phi);
      const scale = 0.26 * split;
      arrowTo(sceneA, p, d, scale * Math.hypot(d[0], d[1], d[2]), PALETTE.muted, 1.8, 0.9);
      // 法向分量 −p（指向球心）
      arrowTo(sceneA, p, [-p[0], -p[1], -p[2]], scale * NORMAL_CURVATURE, PALETTE.accent, 2.4);
      // 切向分量 −cotθ e_θ（指向北方）
      const et = eTheta(theta, phi);
      const tangential: V3 = [-et[0] * kg, -et[1] * kg, -et[2] * kg];
      arrowTo(sceneA, p, tangential, scale * Math.abs(kg), PALETTE.line, 2.4, 0.95);
    }

    sceneA.point(p, { color: PALETTE.strong, radius: 4 });
    sceneA.label([p[0] * 1.12, p[1] * 1.12, p[2] * 1.12 + 0.06], 'P', { color: PALETTE.strong });
    sceneA.end();

    readsA?.kg.set(kg.toFixed(2));
    readsA?.kn.set(NORMAL_CURVATURE.toFixed(2));
    readsA?.total.set((1 / Math.sin(theta)).toFixed(2));
  };

  // ── 第二节：平行移动绕一圈 ────────────────────────────
  let sceneB: Scene3D | null = null;
  let stateB = { index: 0, local: 0 };
  const paramsB = { theta: 35 };
  let readsB: {
    turn: ReturnType<typeof readout>;
    area: ReturnType<typeof readout>;
    radius: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (index: number, local: number): void => {
    stateB = { index, local };
    if (!sceneB) return;

    const theta = paramsB.theta * RAD;
    const phi = index === 0 ? smoothstep(0.05, 0.95, local) * TAU : TAU;
    const gapAlpha = index >= 1 ? smoothstep(0.15, 0.6, local) : 0;
    const capAlpha = index >= 2 ? smoothstep(0.15, 0.6, local) * 0.1 : 0;
    const start = spherePoint(theta, 0);

    sceneB.begin();
    sphere(sceneB);

    // 围住的球冠：第二幕亮起来，让「转角 = 面积」看得见
    if (capAlpha > 0.005) {
      sceneB.surface((tt, pp) => spherePoint(tt, pp), {
        u: [0.02, theta],
        v: [0, TAU],
        res: [10, 30],
        fill: PALETTE.accent,
        alpha: capAlpha,
      });
    }

    // 纬线路径
    sceneB.curve(parallelArc(theta, 0, phi), { color: PALETTE.accent, width: 2.6 });

    // 一路留下的箭头：每一步都是平行移动后的 V
    const steps = 24;
    const done = Math.floor((phi / TAU) * steps);
    for (let i = 0; i <= done; i += 1) {
      const at = (i / steps) * phi;
      const q = spherePoint(theta, at);
      const v = transportedVector(theta, at);
      const last = i === done;
      arrowTo(sceneB, q, v, 0.3, last ? PALETTE.strong : PALETTE.line, last ? 3 : 1.8, last ? 1 : 0.55);
    }

    // 出发时的箭头（虚线）：回来时和它比
    arrowTo(sceneB, start, transportedVector(theta, 0), 0.42, PALETTE.strong, 2.2, 0.5);
    sceneB.point(start, { color: PALETTE.strong, radius: 3.4 });

    // 少掉的那段角：从 V(2π) 扫回 V(0)，长度正好是 2π(1−cosθ)
    if (gapAlpha > 0.01) {
      const aEnd = TAU * Math.cos(theta);
      const e0 = ePhi(theta, 0);
      const e1 = eTheta(theta, 0);
      const arc: V3[] = [];
      const n = 60;
      for (let i = 0; i <= n; i += 1) {
        const a = aEnd + ((TAU - aEnd) * i) / n;
        const c = Math.cos(a);
        const s = Math.sin(a);
        arc.push([
          start[0] + (e0[0] * c + e1[0] * s) * 0.34,
          start[1] + (e0[1] * c + e1[1] * s) * 0.34,
          start[2] + (e0[2] * c + e1[2] * s) * 0.34,
        ]);
      }
      sceneB.curve(arc, {
        color: PALETTE.muted,
        width: 2.4,
        dash: '5 4',
        opacity: gapAlpha,
      });
      const mid = arc[Math.floor(n / 2)];
      sceneB.label([mid[0] * 1.12, mid[1] * 1.12, mid[2] * 1.12], `${(holonomy(theta) * DEG).toFixed(1)}°`, {
        color: PALETTE.muted,
        size: 12,
      });
    }

    sceneB.end();

    readsB?.turn.set(`${(holonomy(theta) * DEG).toFixed(1)}°`);
    readsB?.area.set(capArea(theta).toFixed(3));
    readsB?.radius.set(parallelRadius(theta).toFixed(2));
  };

  return lesson(
    {
      title: '导数得留在切平面里',
      intro: '在曲面上给一个向量场求导，先要看它往哪儿跑 —— 普通导数会跑出曲面。',
      seconds: [4.6, 4.4, 3.8],
      captions: [
        '沿纬线走一段：切向量 $T$ 一直在转，$\\mathrm{d}T/\\mathrm{d}s$ 指进了球里。',
        '拆成两半：法向那半是曲面自己的弯曲，切向那半才留在切平面里。',
        '切向分量长 $\\cot\\theta$，就是测地曲率 —— 这是曲面量得到的量。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stage(host, '球面上切向量的导数分解为法向与切向两部分', 0.42);
        sceneA = built.scene;
        sceneA.onChange = () => drawA(stateA.index, stateA.local);
        drawA(stateA.index, stateA.local);
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: '协变导数',
          body: '把普通导数投回切平面，剩下的就是曲面自己的导数。',
          formula: '\\frac{DV}{\\mathrm{d}s}=\\frac{\\mathrm{d}V}{\\mathrm{d}s}-\\left(\\frac{\\mathrm{d}V}{\\mathrm{d}s}\\cdot n\\right)n',
        });
        readsA = {
          kg: readout(host, { label: '测地曲率 κ_g = cotθ', value: '1.43' }),
          kn: readout(host, { label: '法曲率 κ_n', value: '1.00' }),
          total: readout(host, { label: '|dT/ds| = 1/sinθ', value: '1.74' }),
        };
        slider(host, {
          label: '极角 θ（从北极量起）',
          min: THETA_MIN,
          max: THETA_MAX,
          step: 1,
          value: paramsA.theta,
          format: (v) => `${v.toFixed(0)}°`,
          onInput(value) {
            paramsA.theta = value;
            drawA(stateA.index, stateA.local);
          },
        });
        hint(host, 'θ = 90° 时纬线是赤道（大圆），$\\cot\\theta=0$：切向量一点都不「拐」，这就是测地线。');
        drawA(stateA.index, stateA.local);
      },
      update(t) {
        const ends = TIMER_A.ends;
        let index = ends.length - 1;
        let local = 1;
        for (let i = 0; i < ends.length; i += 1) {
          if (t <= ends[i] + 1e-9) {
            index = i;
            const from = i === 0 ? 0 : ends[i - 1];
            local = (t - from) / (ends[i] - from || 1);
            break;
          }
        }
        drawA(index, local);
      },
    },
    {
      title: '平移一圈，箭头转了',
      intro: '这次让箭头自己走：沿纬线平移一整圈，回来时还朝着原来的方向吗？',
      seconds: [6.2, 3.6, 4.2],
      captions: [
        '每一步都只做切向投影，箭头「不转」—— 可它相对经线越走越偏。',
        '绕回起点：与出发方向差了 $2\\pi(1-\\cos\\theta)$。',
        '这段转角正好等于围住的球冠面积 —— 平移绕着曲率走了一圈。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stage(host, '向量沿球面纬线平行移动一整圈后的转角', 0.4);
        sceneB = built.scene;
        sceneB.onChange = () => drawB(stateB.index, stateB.local);
        drawB(stateB.index, stateB.local);
        return built.destroy;
      },
      mountPanel(host) {
        readsB = {
          turn: readout(host, { label: '转角 2π(1−cosθ)', value: '65.1°' }),
          area: readout(host, { label: '围住的面积（球冠）', value: '1.137' }),
          radius: readout(host, { label: '纬线半径 sinθ', value: '0.57' }),
        };
        slider(host, {
          label: '极角 θ（从北极量起）',
          min: THETA_MIN,
          max: THETA_MAX,
          step: 1,
          value: paramsB.theta,
          format: (v) => `${v.toFixed(0)}°`,
          onInput(value) {
            paramsB.theta = value;
            drawB(stateB.index, stateB.local);
          },
        });
        hint(host, '球面半径取 1，于是「转角」与「面积」是同一个数：$2\\pi(1-\\cos\\theta)$。');
        drawB(stateB.index, stateB.local);
      },
      update(t) {
        const ends = TIMER_B.ends;
        let index = ends.length - 1;
        let local = 1;
        for (let i = 0; i < ends.length; i += 1) {
          if (t <= ends[i] + 1e-9) {
            index = i;
            const from = i === 0 ? 0 : ends[i - 1];
            local = (t - from) / (ends[i] - from || 1);
            break;
          }
        }
        drawB(index, local);
      },
    },
  );
}
