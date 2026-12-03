/**
 * 测地线
 *
 * 一句话：测地线是曲面上「最直」的线 —— 在球面上就是大圆，它是两点之间最短的路。
 *
 * 第一节：两点定在 70° 纬线上，沿纬线走明显更远；把这条弧往内压到大圆，长度掉到最小值。
 * 第二节：换个角度确认「直」：从一点向各个方向发射测地线，走 π 之后全部在对径点重逢。
 */
import { smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Scene3D, type V3 } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  NORTH,
  SITE,
  SOUTH,
  TAU,
  alphaOfParallel,
  angularDistance,
  familyArc,
  parallelArc,
  pointAt,
  polarGeodesic,
} from './math';

const TIMER = timing([4.4, 5.0, 4.2]);

const A = pointAt(SITE.lat, -SITE.lon);
const B = pointAt(SITE.lat, SITE.lon);
const PARALLEL_ALPHA = alphaOfParallel(A, B);
const SIGMA = angularDistance(A, B);
const PARALLEL_LEN = familyArc(A, B, PARALLEL_ALPHA).length;

function stage(host: HTMLElement, label: string, pitch: number): { scene: Scene3D; destroy: () => void } {
  const box = document.createElement('div');
  box.style.width = '100%';
  box.style.aspectRatio = '4 / 3';
  box.style.maxHeight = '440px';
  box.style.position = 'relative';
  host.append(box);
  const scene = new Scene3D(box, { yaw: -0.72, pitch, padding: 0.14, label });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

function sphere(scene: Scene3D, alpha = 0.09): void {
  scene.surface((theta, phi) => [Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)], {
    u: [0.02, Math.PI - 0.02],
    v: [0, TAU],
    res: [18, 36],
    fill: PALETTE.accent,
    alpha,
    wire: PALETTE.accentSoft,
    wireAlpha: 0.14,
  });
}

export function createViz() {
  // ── 第一节：沿纬线走，还是沿大圆走 ─────────────────────
  let sceneA: Scene3D | null = null;
  let stateA = { index: 0, local: 0 };
  let readsA: {
    path: ReturnType<typeof readout>;
    great: ReturnType<typeof readout>;
    parallel: ReturnType<typeof readout>;
  } | null = null;

  const drawA = (index: number, local: number): void => {
    stateA = { index, local };
    if (!sceneA) return;

    // p = 1 是纬线，p = 0 是大圆
    const p = index === 0 ? 1 : index === 1 ? 1 - smoothstep(0.06, 0.92, local) : 0;
    const arc = familyArc(A, B, p * PARALLEL_ALPHA);
    const mid = arc.points[Math.floor(arc.points.length / 2)];

    sceneA.begin();
    sphere(sceneA);

    // 固定的参照：同纬度的那条纬线（虚线）
    sceneA.curve(parallelArc(SITE.lat, -SITE.lon, SITE.lon), {
      color: PALETTE.accentSoft,
      width: 1.6,
      dash: '5 5',
      opacity: 0.75,
    });

    // 当前这条弧
    sceneA.curve(arc.points, { color: PALETTE.strong, width: 3.2 });

    sceneA.point(A, { color: PALETTE.strong, radius: 4.2 });
    sceneA.point(B, { color: PALETTE.strong, radius: 4.2 });
    sceneA.label([A[0] * 1.1, A[1] * 1.1, A[2] * 1.1 + 0.05], 'A', { color: PALETTE.strong });
    sceneA.label([B[0] * 1.1, B[1] * 1.1, B[2] * 1.1 + 0.05], 'B', { color: PALETTE.strong });
    sceneA.label([mid[0] * 1.12, mid[1] * 1.12, mid[2] * 1.12], arc.length.toFixed(3), {
      color: PALETTE.default,
      size: 12,
    });
    sceneA.end();

    readsA?.path.set(arc.length.toFixed(3));
    readsA?.great.set(SIGMA.toFixed(3));
    readsA?.parallel.set(PARALLEL_LEN.toFixed(3));
  };

  // ── 第二节：从一点发出的测地线（交互，无时间轴）────────
  const params = { s: 0.9 };
  let sceneB: Scene3D | null = null;
  let readsB: {
    walked: ReturnType<typeof readout>;
    full: ReturnType<typeof readout>;
    meet: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (): void => {
    if (!sceneB) return;
    const s = params.s;
    const beams = 12;

    sceneB.begin();
    sphere(sceneB);

    for (let k = 0; k < beams; k += 1) {
      const beta = (TAU * k) / beams;
      const pts: V3[] = Array.from({ length: 61 }, (_, i) => polarGeodesic(beta, (s * i) / 60));
      sceneB.curve(pts, {
        color: PALETTE.accentSoft,
        width: 1.8,
        opacity: 0.8,
      });
      const tip = polarGeodesic(beta, s);
      sceneB.point(tip, { color: PALETTE.accent, radius: 2.6 });
    }

    // 起点与对径点
    sceneB.point(NORTH, { color: PALETTE.strong, radius: 4.2 });
    if (s > Math.PI) sceneB.point(SOUTH, { color: PALETTE.strong, radius: 4.2 });
    sceneB.label([0, 0, 1.12], 'P', { color: PALETTE.strong });
    if (s > Math.PI) sceneB.label([0, 0, -1.14], '对径点', { color: PALETTE.strong, size: 12 });
    sceneB.end();

    readsB?.walked.set(s.toFixed(2));
    readsB?.full.set(TAU.toFixed(2));
    readsB?.meet.set(`${((Math.min(s, Math.PI) / Math.PI) * 100).toFixed(0)}%`);
  };

  return lesson(
    {
      title: '两点之间，走哪条最短',
      intro: '两个城市都在 70° 纬线上。直觉是沿着纬线飞，可最短的航线并不这么走。',
      seconds: [4.4, 5.0, 4.2],
      captions: [
        '沿纬线走要 0.836 —— 这条线绕开了两点之间最短的方向。',
        '把弧往内压：鼓出来的那一段，正是多走的路。',
        '压成大圆：长度 0.654，正好等于两点的球心角 —— 再压也不会更短。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stage(host, '球面上两点之间的圆弧族：从纬线压向大圆', 0.38);
        sceneA = built.scene;
        sceneA.onChange = () => drawA(stateA.index, stateA.local);
        drawA(stateA.index, stateA.local);
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: '为什么是大圆',
          body: '大圆所在的平面过球心，弧长就等于两点的球心角；别的圆都更「鼓」。',
          formula: '\\cos\\sigma=\\sin\\varphi_1\\sin\\varphi_2+\\cos\\varphi_1\\cos\\varphi_2\\cos(\\Delta\\lambda)',
        });
        readsA = {
          path: readout(host, { label: '当前路径长度', value: '0.836' }),
          great: readout(host, { label: '大圆弧长 = 球心角', value: SIGMA.toFixed(3) }),
          parallel: readout(host, { label: '沿纬线 70°N', value: PARALLEL_LEN.toFixed(3) }),
        };
        hint(host, '把 $\\cos\\sigma$ 代进两点（同纬度 $\\varphi$、经度差 $140^\\circ$）：$\\sigma=0.654$，比纬线的 0.836 短 22%。');
        drawA(stateA.index, stateA.local);
      },
      update(t) {
        const ends = TIMER.ends;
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
      title: '「直」的另一种说法',
      intro: '从一点向各个方向走测地线，它们本该越走越远 —— 在球面上却会重逢。',
      captions: ['走 π 之后，所有测地线都在对径点重逢：球面在往内收，这正是 $K>0$ 的效果。'],
      columns: 1,
      mountFigure(host) {
        const built = stage(host, '从北极向各方向发射的测地线，在球面上重新汇聚', 0.34);
        sceneB = built.scene;
        sceneB.onChange = drawB;
        drawB();
        return built.destroy;
      },
      mountPanel(host) {
        readsB = {
          walked: readout(host, { label: '已走的弧长 s' }),
          full: readout(host, { label: '绕一整圈 2π' }),
          meet: readout(host, { label: '走到对径点的进度' }),
        };
        slider(host, {
          label: '走多远 s',
          min: 0,
          max: TAU,
          step: 0.01,
          value: params.s,
          format: (v) => v.toFixed(2),
          onInput(value) {
            params.s = value;
            drawB();
          },
        });
        hint(host, '平面上从一点发出的直线越走越散；球面上 $K>0$，它们走 $\\pi$ 就聚回一点。');
        drawB();
      },
    },
  );
}
