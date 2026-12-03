/**
 * 活动标架与结构方程
 *
 * 一句话：沿曲面走的时候，标架的转动被拆成三个 1-形式；把其中一个绕法向的
 * 累积起来绕一圈，得到的转角等于围出的面积 —— 这就是 $d\omega_{12}=-K\,\omega_1\wedge\omega_2$
 * 在球面上的样子（$K=1$）。
 *
 * 第一节给标架，第二节说明「平行移动」是什么意思，第三节绕完整圈：
 * 转角刚好是球冠面积。第二节改成纯二维的核对曲线：数值积分与面积公式重合。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { Scene3D, type V3 } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  add,
  capArea,
  cross,
  holonomy,
  latitudeTangent,
  parallelTransport,
  scale,
  spherePoint,
  unit,
} from './math';

const DEG = 180 / Math.PI;
/** 研究的那条纬线的余纬 */
const THETA = 0.62;
const TAU = Math.PI * 2;
/** 竖直方向的单位向量，只用来把标签抬高一点 */
const UP: V3 = [0, 0, 0.5];

function stageOf(
  host: HTMLElement,
  label: string,
  pitch: number,
): { scene: Scene3D; destroy: () => void } {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '440px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.66, pitch, padding: 0.18, label });
  // canvas 绝对定位：别让它把 4:3 的容器撑高
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

/** 球面的经纬线网 */
function wireframe(scene: Scene3D, alpha: number): void {
  for (let i = 1; i <= 8; i += 1) {
    const theta = (Math.PI * i) / 9;
    const ring: V3[] = [];
    for (let k = 0; k <= 40; k += 1) ring.push(spherePoint(theta, (TAU * k) / 40));
    scene.curve(ring, { color: PALETTE.muted, width: 1, opacity: alpha });
  }
  for (let j = 0; j < 8; j += 1) {
    const phi = (Math.PI * j) / 8;
    const meridian: V3[] = [];
    for (let k = 0; k <= 26; k += 1) meridian.push(spherePoint((Math.PI * k) / 27, phi));
    scene.curve(meridian, { color: PALETTE.muted, width: 1, opacity: alpha });
  }
}

export function createViz() {
  // ── 第一节：标架、平行移动、绕一圈 ───────────────────
  let sceneA: Scene3D | null = null;
  let lastPhaseA: Phase = { index: 0, local: 0 };
  let readsA: {
    angle: ReturnType<typeof readout>;
    area: ReturnType<typeof readout>;
  } | null = null;

  const circle = Array.from({ length: 121 }, (_, i) => spherePoint(THETA, (TAU * i) / 120));

  const drawA = (phase: Phase): void => {
    lastPhaseA = phase;
    if (!sceneA) return;
    const { index, local } = phase;

    const progress =
      index === 0 ? smoothstep(0.06, 0.92, local) : smoothstep(0.03, 0.97, local);
    const phi = TAU * progress;
    const transport = parallelTransport(THETA, phi, 360);
    const position = spherePoint(THETA, phi);
    const normal = position;

    sceneA.begin();
    wireframe(sceneA, 0.16);
    sceneA.curve(circle, { color: PALETTE.accentSoft, width: 2, opacity: 0.9 });

    if (index === 0) {
      // 一节一节摆出去的标架：三个向量都跟着曲线转
      const count = 16;
      for (let i = 0; i <= count; i += 1) {
        const t = (TAU * i) / count;
        const p = spherePoint(THETA, t);
        const e1 = latitudeTangent(t);
        const e2 = unit(cross(p, e1));
        const active = Math.abs(t - phi) < 0.05;
        const alpha = active ? 1 : 0.42;
        const len = active ? 0.42 : 0.28;
        sceneA.arrow(p, add(p, scale(e1, len)), {
          color: PALETTE.accent,
          width: active ? 2.6 : 1.4,
          opacity: alpha,
        });
        sceneA.arrow(p, add(p, scale(e2, len)), {
          color: PALETTE.line,
          width: active ? 2.2 : 1.2,
          opacity: alpha * 0.9,
        });
        sceneA.arrow(p, add(p, scale(p, len)), {
          color: PALETTE.strong,
          width: active ? 2 : 1.2,
          opacity: alpha * 0.8,
        });
      }
      sceneA.label(add(position, UP), 'e₁, e₂, n', { color: PALETTE.accent });
    } else {
      // 平行移动：e₁ 不跟曲线转，只被「贴着曲面推」过去
      const trace: V3[] = [];
      const samples = 24;
      for (let i = 0; i <= samples; i += 1) {
        const t = (phi * i) / samples;
        const local2 = parallelTransport(THETA, t, 200);
        trace.push(add(spherePoint(THETA, t), scale(local2.end, 0.42)));
      }
      if (trace.length > 1) {
        sceneA.curve(trace, { color: PALETTE.accent, width: 1.4, opacity: 0.55, dash: '4 4' });
      }
      sceneA.arrow(position, add(position, scale(transport.end, 0.46)), {
        color: PALETTE.accent,
        width: 3,
      });
      sceneA.arrow(position, add(position, scale(normal, 0.36)), {
        color: PALETTE.strong,
        width: 1.6,
        opacity: 0.7,
      });
      sceneA.label(add(position, scale(transport.end, 0.56)), 'e₁', { color: PALETTE.accent });

      if (index === 2) {
        // 起点处的原始方向 + 转过的那段角
        const base = spherePoint(THETA, 0);
        const e1 = transport.e1;
        const e2 = transport.e2;
        sceneA.arrow(base, add(base, scale(e1, 0.46)), {
          color: PALETTE.strong,
          width: 2.4,
          opacity: 0.85,
          dash: '5 5',
        });
        const arc: V3[] = [];
        const steps = 40;
        for (let i = 0; i <= steps; i += 1) {
          const psi = (transport.angle * i) / steps;
          const dir = add(scale(e1, Math.cos(psi)), scale(e2, Math.sin(psi)));
          arc.push(add(base, scale(dir, 0.5)));
        }
        sceneA.curve(arc, { color: PALETTE.accent, width: 2, opacity: 0.8 });
        if (progress > 0.9) {
          sceneA.arrow(base, add(base, scale(add(scale(e1, Math.cos(transport.angle)), scale(e2, Math.sin(transport.angle))), 0.46)), {
            color: PALETTE.accent,
            width: 2.4,
            opacity: 0.95,
          });
        }
      }
    }

    sceneA.point(position, { color: PALETTE.strong, radius: 3.8 });
    sceneA.end();

    readsA?.angle.set(`${transport.angle.toFixed(3)} rad（${(transport.angle * DEG).toFixed(1)}°）`);
    readsA?.area.set(`${capArea(THETA).toFixed(3)} rad²`);
  };

  // ── 第二节：数值转角与面积公式的重合 ─────────────────
  let plot: Plot | null = null;
  const params = { theta: 0.9 };
  let readsB: {
    angle: ReturnType<typeof readout>;
    area: ReturnType<typeof readout>;
    diff: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (): void => {
    if (!plot) return;
    const thetaMin = 0.2;
    const thetaMax = 1.6;
    const samples = 40;

    plot.clear();
    plot.axes({ grid: true, arrows: true });

    const numeric: Array<[number, number]> = [];
    const analytic: Array<[number, number]> = [];
    for (let i = 0; i <= samples; i += 1) {
      const theta = thetaMin + ((thetaMax - thetaMin) * i) / samples;
      numeric.push([theta, holonomy(theta)]);
      analytic.push([theta, capArea(theta)]);
    }

    // 面积那条画粗一点垫在下面：两条完全重合时，虚线会从实线两侧露出来
    plot.curve(analytic, {
      color: 'var(--bm-chart-outline)',
      width: 8,
      dash: '7 6',
      opacity: 0.55,
    });
    plot.curve(numeric, { color: 'var(--bm-chart-line)', width: 2.6 });

    const theta = params.theta;
    const angle = holonomy(theta);
    const area = capArea(theta);
    plot.segment([theta, -0.1], [theta, angle], {
      color: 'var(--bm-chart-fill)',
      width: 1.4,
      dash: '4 4',
    });
    plot.dot(theta, angle, { r: 5, fill: 'var(--bm-chart-dot)' });
    plot.text(theta + 0.03, angle + 0.34, '两条曲线重合', {
      anchor: 'start',
      size: 13,
      color: 'var(--bm-fg-muted)',
    });

    readsB?.angle.set(`${angle.toFixed(3)}（${(angle * DEG).toFixed(1)}°）`);
    readsB?.area.set(area.toFixed(3));
    readsB?.diff.set(Math.abs(angle - area).toExponential(1));
  };

  return lesson(
    {
      title: '沿曲面走，标架跟着转',
      intro: '曲面上每点都有一个正交标架。沿曲线走时它一直在转，而转法可以拆成三份。',
      seconds: [3.8, 4.6, 5.4],
      captions: [
        '每点一个正交标架：$e_1,e_2$ 切于曲面，$n$ 是法向量。',
        '平行移动：不让标架跟着曲线转，只把它贴着曲面推过去。',
        '绕一圈回来，$e_1$ 偏了 $2\\pi(1-\\cos\\theta)$ —— 正好是围出的面积。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '球面上的活动标架与平行移动', 0.5);
        sceneA = built.scene;
        sceneA.onChange = () => drawA(lastPhaseA);
        drawA(lastPhaseA);
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: '结构方程',
          body: '绕法向转的累积量，由 Gauss 曲率给：球面上 $K=1$，转角就是面积。',
          formula: '\\mathrm{d}\\omega_{12}=-K\\,\\omega_1\\wedge\\omega_2',
        });
        readsA = {
          angle: readout(host, { label: 'e₁ 转过的角度', value: '0.000 rad' }),
          area: readout(host, { label: '球冠面积', value: '1.169 rad²' }),
        };
        hint(host, '余纬 $\\theta=0.62$：球冠面积 $2\\pi(1-\\cos\\theta)=1.169$，换成角度是 $66.9^\\circ$。');
      },
      update(t, phase) {
        void t;
        drawA(phase);
      },
    },
    {
      title: '核一下：转角就是面积',
      intro: '横轴是余纬 θ，两条曲线分别是数值积分出的转角与面积公式。',
      captions: ['两条曲线在整个区间上重合 —— 这就是结构方程的积分形式。'],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 700,
          height: 470,
          xDomain: [0.15, 1.65],
          yDomain: [-0.2, 6.5],
          padding: [26, 34, 48, 56],
        });
        drawB();
      },
      mountPanel(host) {
        readsB = {
          angle: readout(host, { label: '数值转角（弧度）' }),
          area: readout(host, { label: '面积公式（弧度²）' }),
          diff: readout(host, { label: '两者之差' }),
        };
        slider(host, {
          label: '余纬 θ',
          min: 0.2,
          max: 1.6,
          step: 0.01,
          value: params.theta,
          format: (v) => v.toFixed(2),
          onInput(value) {
            params.theta = value;
            drawB();
          },
        });
        hint(host, '$\\theta$ 越小，围出的球冠越小，转角也越小 —— 两者始终相等。');
        drawB();
      },
      update() {
        /* 无时间轴：滑杆驱动 */
      },
    },
  );
}
