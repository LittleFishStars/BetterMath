/**
 * 协变微分与 Christoffel 符号
 *
 * 一句话：曲面上没有「天生平行」，只有「协变导数为零」。把一个向量沿纬线
 * 平移一圈，回到起点时它转了 $2\pi(1-\cos\theta)$ —— 这个角正好等于它绕过的
 * 球冠面积。赤道是零（测地线），越靠近极点转得越多。
 *
 * 第一节（球面）：解 $dV^k/d\varphi=-\Gamma^k_{ij}V^i\dot\gamma^j$，
 * 与「三维里保持不动再投影」的笨办法同屏对比；转角用球冠面积核对。
 * 第二节（平面极坐标）：$\Gamma$ 不为零，但绕一圈转角为 0 ——
 * 非零的 Christoffel 只说明「基在转」，曲率看的是净转角。
 */
import { deg, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  addV,
  capArea,
  crossV,
  eTheta,
  mulV,
  naiveProjection,
  polarChristoffel,
  polarComponents,
  reduceAngle,
  signedAngle,
  spherePoint,
  toVector,
  transportSamples,
  unitV,
  type V3,
} from './math';

const TIMER_A = timing([3.8, 5.4, 4.6]);
const TIMER_B = timing([3.6, 4.2, 4.2]);

/** 采样条数：整圈的梳子 */
const SAMPLES = 48;
const COMB_EVERY = 4;
const COMB_LEN = 0.42;

const fmt2 = (v: number): string => v.toFixed(2);
const fmt3 = (v: number): string => (Math.abs(v) < 5e-4 ? '0.000' : v.toFixed(3));
const pushOut = (p: V3, k: number): V3 => [p[0] * (1 + k), p[1] * (1 + k), p[2] * (1 + k)];

export function createViz() {
  // ── 第一节：沿纬线平移一圈 ──────────────────────────────
  let sceneA: Scene3D | null = null;
  let lastA = 0;
  let thetaA = 0.85;
  let readThetaA: ReturnType<typeof readout> | null = null;
  let readTurn: ReturnType<typeof readout> | null = null;
  let readCap: ReturnType<typeof readout> | null = null;

  /** 已经走到 φ 的哪里：第一幕停在起点，第二幕走满一圈，第三幕保持满圈 */
  const sweepAt = (t: number): number => {
    const { index, local } = phaseOf(t, TIMER_A.ends);
    if (index === 0) return 0;
    if (index === 1) return 2 * Math.PI * smoothstep(0.02, 0.96, local);
    return 2 * Math.PI;
  };

  const drawA = (t: number): void => {
    lastA = t;
    const view = sceneA;
    if (!view) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    const theta = thetaA;
    const phiNow = sweepAt(t);
    const samples = transportSamples(theta, 0, 2 * Math.PI, SAMPLES);

    // 起点处的初始向量（三维常向量的参照）
    const p0 = spherePoint(theta, 0);
    const v0 = eTheta(theta, 0);
    const normalP = spherePoint(theta, 0);

    view.begin();

    view.surface(spherePoint, {
      u: [-Math.PI / 2, Math.PI / 2],
      v: [0, Math.PI * 2],
      res: [16, 34],
      fill: PALETTE.accent,
      alpha: 0.12,
      seam: true,
    });

    // 第三幕：把绕过的球冠填上 —— 面积就是转角
    if (index >= 2) {
      const fade = smoothstep(0.05, 0.45, local);
      view.surface(spherePoint, {
        u: [0, theta],
        v: [0, Math.PI * 2],
        res: [7, 34],
        fill: PALETTE.accent,
        alpha: 0.18 * fade,
        seam: false,
      });
    }

    // 纬线（轨迹）
    const ring: V3[] = [];
    for (let i = 0; i <= 84; i += 1) ring.push(spherePoint(theta, (2 * Math.PI * i) / 84));
    view.curve(ring, { color: PALETTE.muted, width: 1.2, dash: '4 5', opacity: 0.6 });

    // 两条梳子：真平行移动（蓝）与「三维保持不动再投影」（暖色 = 错的那个）
    const visible = samples.filter((s) => s.phi <= phiNow + 1e-9);
    visible.forEach((sample, j) => {
      const isHead = j === visible.length - 1;
      if (j % COMB_EVERY !== 0 && !isHead) return;
      const q = spherePoint(theta, sample.phi);
      const tangent = toVector(theta, sample.phi, sample.a, sample.b);
      const naive = naiveProjection(v0, q);

      if (naive) {
        view.arrow(q, addV(q, mulV(naive, COMB_LEN)), {
          color: PALETTE.warm,
          width: 1.4,
          opacity: 0.55,
        });
      }
      view.arrow(q, addV(q, mulV(tangent, COMB_LEN)), {
        color: PALETTE.accent,
        width: 1.6,
        opacity: 0.9,
      });
    });

    // 起点与初始向量
    view.curve([p0, addV(p0, mulV(v0, 0.55))], { color: PALETTE.strong, width: 2.6 });
    view.point(p0, { color: PALETTE.strong, radius: 5 });
    view.label(pushOut(p0, 0.1), 'P', { size: 12 });

    // 第三幕：在 P 的切平面里画出「转过的角」
    if (index >= 2) {
      const fade = smoothstep(0.1, 0.5, local);
      const last = samples[samples.length - 1];
      const v1 = unitV(toVector(theta, 0, last.a, last.b));
      const psi = signedAngle(v0, v1, normalP);
      const w = unitV(crossV(normalP, v0));
      const arc: V3[] = [];
      for (let i = 0; i <= 40; i += 1) {
        const s = psi * (i / 40);
        arc.push(addV(p0, mulV(addV(mulV(v0, Math.cos(s)), mulV(w, Math.sin(s))), 0.34)));
      }
      view.curve(arc, { color: PALETTE.accent, width: 2.2, opacity: fade });
      view.curve([p0, addV(p0, mulV(v1, 0.42))], {
        color: PALETTE.accent,
        width: 2.2,
        dash: '5 4',
        opacity: fade,
      });
      view.label(
        addV(p0, mulV(addV(mulV(v0, Math.cos(psi / 2)), mulV(w, Math.sin(psi / 2))), 0.46)),
        `ψ = ${deg(Math.abs(reduceAngle(psi))).toFixed(0)}°`,
        { size: 12 },
      );
    }

    view.end();

    const last = samples[samples.length - 1];
    const v1 = unitV(toVector(theta, 0, last.a, last.b));
    const psi = reduceAngle(signedAngle(v0, v1, normalP));
    readThetaA?.set(`${deg(theta).toFixed(0)}°`);
    readTurn?.set(index === 0 ? '还没出发' : `${deg(psi).toFixed(1)}°（走满一圈）`);
    readCap?.set(
      `${fmt2(capArea(theta))} sr → ${deg(reduceAngle(capArea(theta))).toFixed(1)}°`,
    );
  };

  // ── 第二节：平面极坐标里的 Christoffel ──────────────────
  let plotB: Plot | null = null;
  let lastB = 0;
  let radiusB = 1.2;
  let readRadial: ReturnType<typeof readout> | null = null;
  let readAngular: ReturnType<typeof readout> | null = null;
  let readGamma: ReturnType<typeof readout> | null = null;
  let readTurnB: ReturnType<typeof readout> | null = null;

  const drawB = (t: number): void => {
    lastB = t;
    const plot = plotB;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_B.ends);
    const phi = 2 * Math.PI * local;
    const r0 = radiusB;

    const qx = r0 * Math.cos(phi);
    const qy = r0 * Math.sin(phi);
    const er: [number, number] = [Math.cos(phi), Math.sin(phi)];
    const ephi: [number, number] = [-Math.sin(phi), Math.cos(phi)];
    const { vr, vphi } = polarComponents(phi, r0);

    plot.clear();
    plot.axes({ grid: false, labels: true, xTicks: 4, yTicks: 4, xLabel: 'x', yLabel: 'y' });

    // 极坐标网格
    for (const r of [0.4, 0.8, 1.2, 1.6, 2.0]) {
      const pts: Array<[number, number]> = [];
      for (let i = 0; i <= 90; i += 1) {
        const a = (2 * Math.PI * i) / 90;
        pts.push([r * Math.cos(a), r * Math.sin(a)]);
      }
      plot.curve(pts, { color: 'var(--bm-chart-outline)', width: 1, opacity: 0.28 });
    }
    for (let k = 0; k < 12; k += 1) {
      const a = (2 * Math.PI * k) / 12;
      plot.segment([0, 0], [2.05 * Math.cos(a), 2.05 * Math.sin(a)], {
        color: 'var(--bm-chart-outline)',
        width: 1,
        opacity: 0.28,
      });
    }

    // 常向量 V = (1, 0)：它绕过一圈，方向始终没变
    plot.arrow([qx, qy], [qx + 1, qy], {
      color: 'var(--bm-chart-line)',
      width: 2.8,
      label: 'V',
    });

    // 第二幕：拆成 ê_r、ê_φ 两个分量
    if (index >= 1) {
      const fade = smoothstep(0.05, 0.45, local);
      const tipR: [number, number] = [qx + vr * er[0], qy + vr * er[1]];
      plot.arrow([qx, qy], tipR, {
        color: 'var(--bm-accent)',
        width: 2.2,
        dash: '6 4',
        opacity: fade,
        label: 'Vʳ',
      });
      plot.arrow(tipR, [qx + 1, qy], {
        color: 'var(--bm-chart-outline)',
        width: 1.6,
        dash: '3 4',
        opacity: fade,
      });
      // 基向量方向
      plot.arrow([qx, qy], [qx + 0.5 * er[0], qy + 0.5 * er[1]], {
        color: 'var(--bm-fg-a22)',
        width: 1.2,
        opacity: fade,
      });
      plot.arrow([qx, qy], [qx + 0.5 * ephi[0], qy + 0.5 * ephi[1]], {
        color: 'var(--bm-fg-a22)',
        width: 1.2,
        opacity: fade,
      });
    }

    plot.dot(qx, qy, { r: 4.4, fill: 'var(--bm-chart-dot)' });

    // 第三幕：走满一圈的标记
    if (index >= 2) {
      const fade = smoothstep(0.1, 0.5, local);
      plot.textAt(16, 26, '分量绕了一圈回到原值，几何方向一步没动', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
      plot.dot(r0, 0, { r: 4, fill: 'var(--bm-accent)', opacity: fade });
      plot.text(r0 + 0.1, -0.24, '起点', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
    }

    readRadial?.set(fmt3(vr));
    readAngular?.set(fmt3(vphi));
    readGamma?.set(fmt3(polarChristoffel(r0).phiRP));
    readTurnB?.set('0.0°（任何 r）');
  };

  return lesson(
    {
      title: '沿纬线平移一个向量',
      intro: '在球面上把一支箭头「平行地」挪一圈，它回到起点时不会是原来的方向。',
      seconds: [3.8, 5.4, 4.6],
      captions: [
        '起点 $P$ 处取一个切向量，沿纬线走。关键是每一步都不许「转」—— 可这句话在曲面上没定义。',
        '暖色是「三维里保持不动再投影」，蓝色是 $\\nabla_{\\dot\\gamma}V=0$：它越走越歪。',
        '走满一圈，向量转了 $2\\pi(1-\\cos\\theta)$ —— 正好是它绕过的球冠面积。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const box = document.createElement('div');
        box.style.width = '100%';
        box.style.aspectRatio = '16 / 11';
        host.append(box);
        sceneA = new Scene3D(box, {
          yaw: -0.58,
          pitch: 0.3,
          padding: 0.16,
          label: '球面上沿纬线平移向量的一圈结果与转角',
        });
        sceneA.onChange = () => drawA(lastA);
        drawA(0);
        return () => {
          sceneA?.destroy();
          sceneA = null;
        };
      },
      mountPanel(host) {
        slider(host, {
          label: '纬度 θ（余纬）',
          min: 0.35,
          max: 1.5,
          step: 0.01,
          value: thetaA,
          format: (v) => `${deg(v).toFixed(0)}°`,
          onInput(value) {
            thetaA = value;
            drawA(lastA);
          },
        });
        readThetaA = readout(host, { label: '所在纬线' });
        readTurn = readout(host, { label: '转角 ψ' });
        readCap = readout(host, { label: '球冠面积 2π(1−cosθ)' });
        hint(
          host,
          '解的是 $\\dfrac{dV^k}{d\\varphi}=-\\Gamma^k_{ij}V^i\\dot{\\gamma}^j$；球面上 $\\Gamma^\\theta_{\\varphi\\varphi}=-\\sin\\theta\\cos\\theta$。',
        );
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: 'Christoffel 符号不为零，曲率却是零',
      intro: '把平面画成极坐标网格：基向量在转，于是分量也在转。',
      seconds: [3.6, 4.2, 4.2],
      captions: [
        '平面上取一个常向量：沿圆挪一圈，它一步都没转过。',
        '可极坐标的分量在变：$V^r=\\cos\\varphi$，$V^\\varphi=-\\sin\\varphi/r$。',
        '分量绕回原值、转角是 0：非零的 $\\Gamma$ 只说明基在转，不代表弯曲。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 640,
          height: 500,
          xDomain: [-2.2, 2.2],
          yDomain: [-2.2, 2.2],
          equal: true,
        });
        drawB(0);
      },
      mountPanel(host) {
        slider(host, {
          label: '圆周半径 r',
          min: 0.6,
          max: 1.9,
          step: 0.01,
          value: radiusB,
          format: (v) => v.toFixed(2),
          onInput(value) {
            radiusB = value;
            drawB(lastB);
          },
        });
        readRadial = readout(host, { label: 'V 的径向分量 Vʳ = cosφ' });
        readAngular = readout(host, { label: 'V 的角向分量 V^φ = −sinφ / r' });
        readGamma = readout(host, { label: 'Γ^φ_rφ = 1/r' });
        readTurnB = readout(host, { label: '几何转角' });
        hint(host, '分量会变、几何没变 —— 这正是协变导数要把 $\\Gamma$ 那一项减掉的原因。');
        card(host, {
          title: '协变导数',
          body: '减掉「基在转」的贡献，剩下的才是向量自身的变化。',
          formula: '\\nabla_{\\dot\\gamma}V^k=\\dot V^k+\\Gamma^k_{ij}V^i\\dot\\gamma^j',
        });
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
