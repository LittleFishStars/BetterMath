/**
 * 测地坐标与局部 Gauss–Bonnet
 *
 * 一句话：以一点为原点、以沿曲面量的距离为半径，画出来的「圆」周长不再是 2πr ——
 * 短掉（或多出）的那一块就是曲率；而测地三角形多出来的角，正好等于它的面积。
 *
 * 第一节：从北极发射测地线，看测地圆随半径长大，周长始终比 2πr 短。
 * 第二节：把三个顶点摆成等边三角形，测量内角和与面积 —— 两个数相等。
 */
import { smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  DEG,
  RAD,
  TAU,
  angleExcess,
  circleLength,
  estimatedK,
  flatLength,
  geodesicArc,
  geodesicCircle,
  meridian,
  polarPoint,
  sphericalTriangleArea,
  triangleAngle,
  triangleFan,
  triangleVertices,
} from './math';

const TIMER = timing([3.2, 4.8, 4.2]);
const R_END = 0.95;

function stage(host: HTMLElement, label: string, pitch: number): { scene: Scene3D; destroy: () => void } {
  const box = document.createElement('div');
  box.style.width = '100%';
  box.style.aspectRatio = '4 / 3';
  box.style.maxHeight = '440px';
  box.style.position = 'relative';
  host.append(box);
  const scene = new Scene3D(box, { yaw: -0.7, pitch, padding: 0.14, label });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

function sphere(scene: Scene3D, alpha = 0.09): void {
  scene.surface((theta, phi) => polarPoint(theta, phi), {
    u: [0.02, Math.PI - 0.02],
    v: [0, TAU],
    res: [18, 36],
    fill: PALETTE.accent,
    alpha,
    wire: PALETTE.accentSoft,
    wireAlpha: 0.12,
  });
}

export function createViz() {
  // ── 第一节：测地极坐标与测地圆 ─────────────────────────
  let sceneA: Scene3D | null = null;
  let stateA = { index: 0, local: 0 };
  let readsA: {
    r: ReturnType<typeof readout>;
    circle: ReturnType<typeof readout>;
    flat: ReturnType<typeof readout>;
    k: ReturnType<typeof readout>;
  } | null = null;

  const radiusAt = (index: number, local: number): number => {
    if (index <= 0) return 0.04 + 0.36 * smoothstep(0.05, 0.95, local);
    if (index === 1) return 0.4 + (R_END - 0.4) * smoothstep(0.05, 0.9, local);
    return R_END;
  };

  const drawA = (index: number, local: number): void => {
    stateA = { index, local };
    if (!sceneA) return;

    const r = radiusAt(index, local);
    const beams = 12;

    sceneA.begin();
    sphere(sceneA);

    // 从 p 放射的测地线：每一条都是大圆的一段
    for (let k = 0; k < beams; k += 1) {
      const theta = (TAU * k) / beams;
      sceneA.curve(meridian(theta, r), {
        color: PALETTE.accentSoft,
        width: 1.5,
        opacity: 0.75,
      });
    }

    // 半径 r 的测地圆
    if (r > 0.06) {
      sceneA.curve(geodesicCircle(r), { color: PALETTE.strong, width: 3 });
    }

    // 原点
    sceneA.point([0, 0, 1], { color: PALETTE.strong, radius: 4.2 });
    sceneA.label([0, 0, 1.1], 'p', { color: PALETTE.strong });
    sceneA.end();

    readsA?.r.set(r.toFixed(2));
    readsA?.circle.set(circleLength(r).toFixed(3));
    readsA?.flat.set(flatLength(r).toFixed(3));
    readsA?.k.set(estimatedK(r).toFixed(2));
  };

  // ── 第二节：测地三角形的角盈（交互，无时间轴）──────────
  const params = { rDeg: 40 };
  let sceneB: Scene3D | null = null;
  let readsB: {
    angle: ReturnType<typeof readout>;
    sum: ReturnType<typeof readout>;
    excess: ReturnType<typeof readout>;
    area: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (): void => {
    if (!sceneB) return;
    const r = params.rDeg * RAD;
    const [a, b, c] = triangleVertices(r);
    const ang = triangleAngle(r);
    const excess = angleExcess(r);
    const area = sphericalTriangleArea(a, b, c);

    sceneB.begin();
    sphere(sceneB);

    // 内部：用重心把三条边连成三角扇，铺满
    for (const cell of triangleFan(r, 18)) {
      sceneB.polygon(cell, { fill: PALETTE.accent, alpha: 0.16 });
    }

    // 三条测地边
    for (const [p, q] of [
      [a, b],
      [b, c],
      [c, a],
    ] as const) {
      sceneB.curve(geodesicArc(p, q, 64), { color: PALETTE.strong, width: 3 });
    }

    // 三个顶点与内角
    for (const v of [a, b, c] as const) {
      sceneB.point(v, { color: PALETTE.strong, radius: 4 });
      sceneB.label([v[0] * 1.1, v[1] * 1.1, v[2] * 1.1], `${(ang * DEG).toFixed(0)}°`, {
        color: PALETTE.default,
        size: 12,
      });
    }
    sceneB.end();

    readsB?.angle.set(`${(ang * DEG).toFixed(1)}°`);
    readsB?.sum.set(`${(3 * ang * DEG).toFixed(1)}°`);
    readsB?.excess.set(`${(excess * DEG).toFixed(1)}°`);
    readsB?.area.set(area.toFixed(3));
  };

  return lesson(
    {
      title: '以 p 为原点的极坐标',
      intro: '把半径画在曲面上：r 是沿曲面走的距离，不是空间里的直线。',
      seconds: [3.2, 4.8, 4.2],
      captions: [
        '从 $p$ 向各个方向沿测地线走同样的 $r$，端点就落成一条测地圆。',
        '半径越长，圆越大 —— 可它的周长跟平面的 $2\\pi r$ 对不上。',
        '$r=0.95$ 时周长 5.11，平面是 5.97：短掉的部分就是 $K$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stage(host, '球面上的测地极坐标：放射的测地线与测地圆', 0.62);
        sceneA = built.scene;
        sceneA.onChange = () => drawA(stateA.index, stateA.local);
        drawA(stateA.index, stateA.local);
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: '测地极坐标',
          body: '以 $p$ 为原点，径向线都是测地线，$r$ 是弧长；第一基本形式只剩一个函数。',
          formula: '\\mathrm{d}s^2=\\mathrm{d}r^2+\\sin^2 r\\;\\mathrm{d}\\theta^2',
        });
        readsA = {
          r: readout(host, { label: '半径 r' }),
          circle: readout(host, { label: '测地圆周长 C(r)', value: '5.111' }),
          flat: readout(host, { label: '平面的 2πr', value: '5.969' }),
          k: readout(host, { label: '由周长差反推 K', value: '0.96' }),
        };
        hint(host, '$C(r)=2\\pi r\\left(1-\\frac{K r^2}{6}+\\cdots\\right)$，所以 $K\\approx 6(2\\pi r-C)/(2\\pi r^3)$；$r$ 越小越准。');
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
      title: '角盈就是面积',
      intro: '在球面上画测地三角形：三个角加起来总是比 π 大一点。',
      captions: ['多出来的那一块角，正好等于三角形围住的面积 —— 这就是局部 Gauss–Bonnet。'],
      columns: 1,
      mountFigure(host) {
        const built = stage(host, '球面上的测地三角形：内角和与面积', 0.52);
        sceneB = built.scene;
        sceneB.onChange = drawB;
        drawB();
        return built.destroy;
      },
      mountPanel(host) {
        readsB = {
          angle: readout(host, { label: '每个内角（对称）' }),
          sum: readout(host, { label: '内角和' }),
          excess: readout(host, { label: '内角和 − π', hint: '角盈' }),
          area: readout(host, { label: '面积（立体角公式）' }),
        };
        slider(host, {
          label: '顶点离极点的距离 r',
          min: 8,
          max: 80,
          step: 1,
          value: params.rDeg,
          format: (v) => `${v.toFixed(0)}°`,
          onInput(value) {
            params.rDeg = value;
            drawB();
          },
        });
        hint(host, '两条读数来自完全不同的算法：一条是三角求和，一条是立体角 —— 它们必须相等。');
        drawB();
      },
    },
  );
}
