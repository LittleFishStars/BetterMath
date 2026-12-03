/**
 * 主曲率、Gauss 曲率与平均曲率
 *
 * 一句话：法曲率随方向连续变化，但只在一个区间里 —— 两端就是主曲率 $k_1,k_2$，
 * 于是任何方向都落在欧拉公式 $k_n=k_1\cos^2\theta+k_2\sin^2\theta$ 上。
 *
 * 第一节在曲面的一般点把「每个方向的 $k_n$」画成切平面上的一张玫瑰图，
 * 标出两条主方向；第二节把它搬到平面极坐标里，让读者自己拖 $k_1$、$k_2$，
 * 看 $K$ 变号时玫瑰从一团闭曲线断成四瓣。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  add,
  eulerKn,
  point,
  principalFrame,
  roseCurve,
  scale,
  tangentAt,
  type Parab,
} from './math';

const SURF: Parab = { a: 1.6, b: 0.5 };
const P_U = -0.55;
const P_V = 0.72;

const DEG = 180 / Math.PI;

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
  const scene = new Scene3D(stage, { yaw: -0.66, pitch, padding: 0.2, label });
  // canvas 绝对定位：别让它把 4:3 的容器撑高
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

export function createViz() {
  // ── 第一节：切平面上的法曲率玫瑰 ──────────────────────
  let sceneA: Scene3D | null = null;
  let lastPhaseA: Phase = { index: 0, local: 0 };
  let readsA: {
    k1: ReturnType<typeof readout>;
    k2: ReturnType<typeof readout>;
    K: ReturnType<typeof readout>;
    H: ReturnType<typeof readout>;
  } | null = null;

  const drawA = (phase: Phase): void => {
    lastPhaseA = phase;
    if (!sceneA) return;
    const { index, local } = phase;

    const { points, frame } = roseCurve(SURF, P_U, P_V, 160);
    const base = point(SURF, P_U, P_V);

    // 玫瑰在第一幕一点点长出来，之后保持完整
    const reveal = index === 0 ? smoothstep(0.08, 0.9, local) : 1;
    const shown = Math.max(2, Math.round(points.length * reveal));
    const principalAlpha = index === 0 ? 0 : index === 1 ? smoothstep(0.05, 0.45, local) : 1;
    // 第三幕：一条射线扫一圈
    const sweep = index === 2 ? 2 * Math.PI * smoothstep(0.05, 0.95, local) : 0;
    const rayAlpha = index === 2 ? smoothstep(0.02, 0.2, local) : 0;

    const toRose = 0.82 / Math.max(Math.abs(frame.k1), Math.abs(frame.k2), 1e-3);

    sceneA.begin();
    sceneA.surface((u, v) => point(SURF, u, v), {
      u: [-1.2, 1.2],
      v: [-1.1, 1.1],
      res: [26, 24],
      fill: PALETTE.accent,
      alpha: 0.13,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.2,
    });

    // 切平面：辅助面只描虚线
    sceneA.plane(
      add(base, scale(frame.e1, -0.9)),
      scale(frame.e1, 1.8),
      scale(frame.e2, 1.8),
      {
        fill: PALETTE.accent,
        alpha: 0,
        outline: PALETTE.muted,
        outlineDash: '4 4',
        outlineAlpha: 0.5,
      },
    );

    sceneA.curve(points.slice(0, shown), {
      color: PALETTE.accent,
      width: 2.6,
      opacity: 0.95,
    });

    if (principalAlpha > 0.02) {
      const dirs = [frame.theta, frame.theta + Math.PI / 2];
      const values = [frame.k1, frame.k2];
      const names = ['k₁', 'k₂'];
      for (let i = 0; i < 2; i += 1) {
        const dir = tangentAt(frame, dirs[i]);
        const length = values[i] * toRose;
        const tip = add(base, scale(dir, length));
        sceneA.arrow(base, tip, {
          color: i === 0 ? PALETTE.strong : PALETTE.line,
          width: 2.8,
          opacity: principalAlpha,
        });
        sceneA.label(add(tip, scale(dir, 0.12)), names[i], {
          color: i === 0 ? PALETTE.strong : PALETTE.line,
        });
      }
    }

    if (rayAlpha > 0.02) {
      const kn = eulerKn(frame.k1, frame.k2, frame.theta, sweep);
      const dir = tangentAt(frame, sweep);
      const tip = add(base, scale(dir, kn * toRose));
      sceneA.curve([base, tip], {
        color: PALETTE.line,
        width: 1.6,
        dash: '5 5',
        opacity: rayAlpha,
      });
      sceneA.point(tip, { color: PALETTE.strong, radius: 3.6 });
    }

    sceneA.point(base, { color: PALETTE.strong, radius: 4 });
    sceneA.end();

    if (index === 2) {
      const kn = eulerKn(frame.k1, frame.k2, frame.theta, sweep);
      readsA?.K.set(`${frame.K.toFixed(2)}｜当前 $k_n$=${kn.toFixed(2)}`);
    } else {
      readsA?.K.set(frame.K.toFixed(2));
    }
  };

  // ── 第二节：平面极坐标里的玫瑰 ───────────────────────
  let plot: Plot | null = null;
  const params = { k1: 1.6, k2: 0.5, theta: 0.9 };
  let readsB: {
    K: ReturnType<typeof readout>;
    H: ReturnType<typeof readout>;
    kn: ReturnType<typeof readout>;
    kind: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (): void => {
    if (!plot) return;
    const { k1, k2, theta } = params;
    const kn = eulerKn(k1, k2, 0, theta);
    const K = k1 * k2;
    const H = (k1 + k2) / 2;

    plot.clear();
    plot.axes({ grid: true, arrows: true });

    // 玫瑰：r(θ)=k_n(θ)，负值自然落到反方向，鞍点处会穿过原点
    const steps = 200;
    const curve: Array<[number, number]> = [];
    for (let i = 0; i <= steps; i += 1) {
      const t = (2 * Math.PI * i) / steps;
      const r = eulerKn(k1, k2, 0, t);
      curve.push([r * Math.cos(t), r * Math.sin(t)]);
    }
    plot.curve(curve, { color: 'var(--bm-chart-line)', width: 2.6 });

    // 当前方向
    plot.segment([0, 0], [kn * Math.cos(theta), kn * Math.sin(theta)], {
      color: 'var(--bm-chart-outline)',
      width: 1.6,
      dash: '5 5',
    });
    plot.dot(kn * Math.cos(theta), kn * Math.sin(theta), {
      r: 5,
      fill: 'var(--bm-chart-dot)',
    });

    // 两条主方向：玫瑰在坐标轴上的四个端点
    plot.dot(k1, 0, { r: 4, fill: 'var(--bm-chart-line)' });
    plot.dot(0, k2, { r: 4, fill: 'var(--bm-chart-line)' });
    plot.text(k1 + 0.16, 0.16, 'k₁', { anchor: 'start', size: 14, color: 'var(--bm-fg-strong)' });
    plot.text(-0.16, k2 + 0.18, 'k₂', { anchor: 'end', size: 14, color: 'var(--bm-fg-strong)' });

    readsB?.kn.set(kn.toFixed(2));
    readsB?.K.set(K.toFixed(2));
    readsB?.H.set(H.toFixed(2));
    readsB?.kind.set(
      Math.abs(k1 - k2) < 1e-6
        ? '球点：各个方向一样弯'
        : K > 1e-6
          ? '椭圆点：两个方向同号'
          : K < -1e-6
            ? '双曲点：两个方向异号'
            : '抛物点：有一个方向是直的',
    );
  };

  return lesson(
    {
      title: '每个方向都量一遍',
      intro: '法曲率是「这个方向弯多少」。把每个方向的答案都量出来，画在切平面上，就是这张图。',
      seconds: [4.0, 4.2, 4.8],
      captions: [
        '每个方向量一条射线，长度就是该方向的 $k_n$。',
        '最长与最短的那两条，就是主方向，读数 $k_1$、$k_2$。',
        '任取一个方向：$k_n=k_1\\cos^2\\theta+k_2\\sin^2\\theta$，永远夹在两者之间。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '切平面上的法曲率玫瑰与两条主方向', 0.52);
        sceneA = built.scene;
        sceneA.onChange = () => drawA(lastPhaseA);
        drawA(lastPhaseA);
        return built.destroy;
      },
      mountPanel(host) {
        const frame = principalFrame(SURF, P_U, P_V);
        card(host, {
          title: '欧拉公式',
          body: '两个数就把所有方向说完：主曲率是法曲率的全部可能取值。',
          formula: 'k_n=k_1\\cos^{2}\\theta+k_2\\sin^{2}\\theta',
        });
        readsA = {
          k1: readout(host, { label: 'k₁（最大）', value: frame.k1.toFixed(2) }),
          k2: readout(host, { label: 'k₂（最小）', value: frame.k2.toFixed(2) }),
          K: readout(host, { label: 'K = k₁k₂', value: frame.K.toFixed(2) }),
          H: readout(host, { label: 'H = (k₁+k₂)/2', value: frame.H.toFixed(2) }),
        };
        hint(
          host,
          `主方向相对 $r_u$ 转了 $${(frame.theta * DEG).toFixed(0)}^\\circ$ —— 参数线不是主方向，因为它们不垂直。`,
        );
      },
      update(t, phase) {
        void t;
        drawA(phase);
      },
    },
    {
      title: '拖一拖：K 什么时候变号',
      intro: '把 $k_1$、$k_2$ 直接当作两个滑杆：玫瑰的形状、$K$ 的符号都由它们决定。',
      captions: ['$K>0$ 时玫瑰是一团闭曲线；$K<0$ 时它穿过原点，断成四瓣。'],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 640,
          height: 560,
          xDomain: [-2.8, 2.8],
          yDomain: [-2.8, 2.8],
          equal: true,
          padding: [26, 30, 40, 46],
        });
        drawB();
      },
      mountPanel(host) {
        readsB = {
          kn: readout(host, { label: 'k_n（当前方向）' }),
          K: readout(host, { label: 'K = k₁k₂' }),
          H: readout(host, { label: 'H = (k₁+k₂)/2' }),
          kind: readout(host, { label: '这一点的类型' }),
        };
        slider(host, {
          label: '$k_1$',
          min: 0.2,
          max: 2.4,
          step: 0.01,
          value: params.k1,
          onInput(value) {
            params.k1 = value;
            drawB();
          },
        });
        slider(host, {
          label: '$k_2$',
          min: -2.4,
          max: 2.4,
          step: 0.01,
          value: params.k2,
          onInput(value) {
            params.k2 = value;
            drawB();
          },
        });
        slider(host, {
          label: '方向 θ',
          min: 0,
          max: Math.PI * 2,
          step: 0.01,
          value: params.theta,
          format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            params.theta = value;
            drawB();
          },
        });
        hint(host, '$K$ 是玫瑰在原点处的「胖瘦」：它是两个方向弯曲的乘积，不是平均。');
        drawB();
      },
      update() {
        /* 无时间轴：滑杆驱动 */
      },
    },
  );
}
