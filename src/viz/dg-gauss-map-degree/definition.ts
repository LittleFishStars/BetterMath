/**
 * Gauss 映射的度
 *
 * 一句话：把曲面每点的单位法向量搬到球心，端点在单位球上覆盖的次数就是 Gauss 映射
 * 的度，它等于 $\chi/2$。球面覆盖一次（度 1 = 2/2），环面正负各覆盖一次、互相抵消
 * （度 0 = 0/2）。
 *
 * 第一节在球面上撒法向量，把它们搬到单位球，看像覆盖整个球面一次；第二节在环面上
 * 做同样的事，外圈正向覆盖、内圈反向覆盖，总度归零。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout } from '../kit/panel';
import { Scene3D, type V3 } from '../kit/three';
import { PALETTE, shade } from '../kit/tokens';
import {
  sphereDegree,
  sphereNormal,
  spherePoint,
  torusDegree,
  torusNormal,
  torusPoint,
} from './math';

const R = 1.5;
const BALL: V3 = [3.4, 0, 0];
const NEG = shade(PALETTE.accent, -0.5);

function stageOf(host: HTMLElement, label: string, pitch: number): { scene: Scene3D; destroy: () => void } {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '440px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.6, pitch, padding: 0.22, label });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];

function wireframe(scene: Scene3D, center: V3, radius: number, alpha: number): void {
  for (let i = 1; i <= 7; i += 1) {
    const theta = (Math.PI * i) / 8;
    const ring: V3[] = [];
    for (let k = 0; k <= 32; k += 1) {
      ring.push(add(center, spherePoint(radius, theta, (2 * Math.PI * k) / 32)));
    }
    scene.curve(ring, { color: PALETTE.muted, width: 1, opacity: alpha });
  }
  for (let j = 0; j < 6; j += 1) {
    const phi = (Math.PI * j) / 6;
    const meridian: V3[] = [];
    for (let k = 0; k <= 16; k += 1) {
      const theta = (Math.PI * (k + 0.06)) / 17;
      meridian.push(add(center, spherePoint(radius, theta, phi)));
    }
    scene.curve(meridian, { color: PALETTE.muted, width: 1, opacity: alpha });
  }
}

export function createViz() {
  // ── 第一节：球面的 Gauss 映射 ────────────────────────
  let sceneA: Scene3D | null = null;
  let lastPhaseA: Phase = { index: 0, local: 0 };
  let readsA: {
    deg: ReturnType<typeof readout>;
  } | null = null;

  const drawA = (phase: Phase): void => {
    lastPhaseA = phase;
    if (!sceneA) return;
    const { index, local } = phase;

    const normalsAlpha = index === 0 ? smoothstep(0.05, 0.75, local) : 1;
    const linksAlpha = index === 0 ? 0 : index === 1 ? smoothstep(0.05, 0.6, local) : 1;

    sceneA.begin();
    wireframe(sceneA, [0, 0, 0], R, 0.16);
    wireframe(sceneA, BALL, 1, 0.2);

    // 球面
    sceneA.surface((theta, phi) => spherePoint(R * 1.004, theta, phi), {
      u: [0.15, Math.PI - 0.15],
      v: [0, Math.PI * 2],
      res: [22, 34],
      fill: PALETTE.accent,
      alpha: 0.34,
      seam: true,
    });

    // 法向量（撒在球面网格上）
    if (normalsAlpha > 0.02) {
      for (let i = 1; i <= 3; i += 1) {
        for (let j = 0; j < 6; j += 1) {
          const theta = (Math.PI * i) / 4;
          const phi = (Math.PI * 2 * j) / 6;
          const p = spherePoint(R, theta, phi);
          const n = sphereNormal(theta, phi);
          sceneA.arrow(p, add(p, scale(n, 0.34)), {
            color: PALETTE.strong,
            width: 1.8,
            opacity: normalsAlpha * 0.8,
          });
        }
      }
    }

    // Gauss 映射：把法向量搬到单位球
    if (linksAlpha > 0.02) {
      sceneA.surface((theta, phi) => add(BALL, sphereNormal(theta, phi)), {
        u: [0.12, Math.PI - 0.12],
        v: [0, Math.PI * 2],
        res: [22, 34],
        fill: PALETTE.accent,
        alpha: 0.5 * linksAlpha,
        seam: true,
        outline: PALETTE.accentSoft,
        outlineDash: '5 5',
      });
      for (let i = 1; i <= 2; i += 1) {
        for (let j = 0; j < 4; j += 1) {
          const theta = (Math.PI * i) / 3;
          const phi = (Math.PI * 2 * j) / 4;
          const p = spherePoint(R, theta, phi);
          const n = sphereNormal(theta, phi);
          sceneA.curve([add(p, scale(n, 0.04)), add(BALL, n)], {
            color: PALETTE.line,
            width: 1,
            dash: '3 4',
            opacity: linksAlpha * 0.45,
          });
        }
      }
    }

    sceneA.label([-R * 0.6, 0, 0], '球面', { color: PALETTE.muted });
    if (index >= 1) sceneA.label([BALL[0] + 1.15, 0, 0], '单位球', { color: PALETTE.muted });
    sceneA.end();

    readsA?.deg.set(`deg = ${sphereDegree()} = χ/2 = 1`);
  };

  // ── 第二节：环面的 Gauss 映射 ────────────────────────
  let sceneB: Scene3D | null = null;
  const R_T = 2;
  const r_T = 1;
  let readsB: {
    deg: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (): void => {
    if (!sceneB) return;

    sceneB.begin();
    wireframe(sceneB, BALL, 1, 0.2);

    // 环面
    sceneB.surface((u, v) => torusPoint(R_T, r_T, u, v), {
      u: [0, Math.PI * 2],
      v: [0, Math.PI * 2],
      res: [36, 26],
      fill: PALETTE.accent,
      alpha: 0.28,
      seam: true,
    });

    // 法向量映射：外圈（正向）蓝，内圈（反向）深蓝，映射到单位球
    for (let j = 0; j < 8; j += 1) {
      const v = -Math.PI / 2 + (Math.PI * j) / 8 + Math.PI / 16;
      const isOuter = Math.cos(v) > 0;
      const color = isOuter ? PALETTE.accent : NEG;
      const u = 1.2;
      const p = torusPoint(R_T, r_T, u, v);
      const n = torusNormal(u, v);
      sceneB.arrow(p, add(p, scale(n, 0.5)), { color, width: 2, opacity: 0.85 });
      sceneB.curve([add(p, scale(n, 0.5)), add(BALL, n)], {
        color,
        width: 1,
        dash: '3 4',
        opacity: 0.4,
      });
    }

    sceneB.label([R_T * 0.9, 0, 0], '环面', { color: PALETTE.muted });
    sceneB.label([BALL[0] + 1.15, 0, 0], '单位球', { color: PALETTE.muted });
    sceneB.end();

    readsB?.deg.set(`deg = ${torusDegree()} = χ/2 = 0`);
  };


  return lesson(
    {
      title: '球面：覆盖一次',
      intro: '球面上每点的法向量都指向外，把它们搬到球心。',
      seconds: [3.2, 4.4, 3.0],
      captions: [
        '球面的单位法向量 $N(p)=p/R$ 处处指向外。',
        '把法向量端点搬到单位球，它们铺满整个单位球。',
        '每个方向恰好出现一次：Gauss 映射的度是 1 = χ/2。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '球面的 Gauss 映射覆盖单位球一次', 0.5);
        sceneA = built.scene;
        sceneA.onChange = () => drawA(lastPhaseA);
        drawA(lastPhaseA);
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: 'Gauss 映射的度',
          body: '法向量覆盖单位球的次数（带定向）就是度。',
          formula: '\\deg N = \\frac{\\chi(M)}{2}',
        });
        readsA = { deg: readout(host, { label: '球面的度' }) };
        hint(host, '球面 $\chi=2$，度 = 1：法向量把单位球覆盖了恰好一次。');
        drawA(lastPhaseA);
      },
      update(_t, phase) {
        drawA(phase);
      },
    },
    {
      title: '环面：正负抵消',
      intro: '环面的法向量，外圈朝外、内圈朝里，映射到单位球会怎样？',
      captions: ['外圈（蓝）正向覆盖一次、内圈（深蓝）反向覆盖一次，度 = 0。'],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '环面的 Gauss 映射正负抵消', 0.46);
        sceneB = built.scene;
        sceneB.onChange = drawB;
        drawB();
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: '度为 0',
          body: '外圈法向量覆盖一遍、内圈反向覆盖一遍，互相抵消。',
          formula: '\\deg N(T^{2})=0=\\frac{\\chi(T^{2})}{2}',
        });
        readsB = { deg: readout(host, { label: '环面的度' }) };
        hint(host, '环面 $\chi=0$，度 = 0：正向与反向覆盖各一次，恰好抵消。');
        drawB();
      },
      update() {
        /* 无时间轴：旋转驱动 */
      },
    },
  );
}
