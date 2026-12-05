/**
 * 坐标与坐标变换
 *
 * 一句话：同一个点有两套坐标。把局部坐标系先**平移**到 $\\vec o$、
 * 再**旋转** $\\theta$，就得到世界坐标 $\\vec r=R_\\theta\\vec r_0+\\vec o$；
 * 反过来就是 $\\vec r_0=R_{-\\theta}(\\vec r-\\vec o)$。
 *
 * 第一节（平面、可拖）：一个小 L 形参照物钉在局部坐标系里，
 * 平移原点、转动角度，读数始终显示同一个点的两套坐标。
 * 第二节（三维、可转）：绕 $z$ 轴旋转，看旋转矩阵把整张网格转过去。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import { fmt, lShape, rotation, toLocal, toWorld, tuple, type V2 } from './math';

const TIMER_A = timing([3.4, 4.6, 4.6, 4.0]);
const TIMER_B = timing([3.6, 4.8]);

/** 屏幕像素 → 世界坐标：Plot 只公开正向映射，这里按同一套线性映射反推 */
function worldAt(plot: Plot, px: number, py: number): V2 {
  const [x0, x1] = plot.xRange;
  const [y0, y1] = plot.yRange;
  const left = 56;
  const right = plot.width - 40;
  const top = 34;
  const bottom = plot.height - 40;
  return [
    x0 + ((px - left) / (right - left || 1)) * (x1 - x0),
    y0 + ((bottom - py) / (bottom - top || 1)) * (y1 - y0),
  ];
}

export function createViz() {
  // ── 第一节：平面上的平移 + 旋转 ─────────────────────────
  let plotA: Plot | null = null;
  let lastA = 0;
  let ox = 1.1;
  let oy = 0.6;
  let theta = 0.7;
  let readWorld: ReturnType<typeof readout> | null = null;
  let readLocal: ReturnType<typeof readout> | null = null;

  /** 局部坐标里那个被追踪的点（固定不动，变的是坐标系） */
  const P: V2 = [1.4, 0.9];

  const drawA = (t: number): void => {
    lastA = t;
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);

    // 分段进入：第 0 幕只有平移、1 幕平移生效、2 幕旋转加入、3 幕反变换
    const shiftOn = index === 0 ? 0 : smoothstep(0.05, 0.85, local);
    const rotateOn = index <= 1 ? 0 : smoothstep(0.05, 0.85, local);
    const o: V2 = [ox * shiftOn, oy * shiftOn];
    const th = theta * rotateOn;
    const r = rotation(th);
    const ex: V2 = [r.a, r.b];
    const ey: V2 = [r.c, r.d];
    const worldP = toWorld(P, th, o);
    const back = toLocal(worldP, th, o);

    plot.clear();
    plot.axes({ grid: false, arrows: true, xTicks: 5, yTicks: 5, labels: false });

    // 世界坐标系里的固定网格点：让「P 的世界坐标」有个参照
    if (index >= 3) {
      for (let gx = -4; gx <= 4; gx += 1) {
        for (let gy = -3; gy <= 3; gy += 1) {
          plot.dot(gx, gy, { r: 1, fill: 'var(--bm-fg-a12)', opacity: 0.5 });
        }
      }
    }

    // 局部坐标系的 L 形参照物（局部坐标固定 → 世界坐标随变换而动）
    const shape = lShape().map((p) => toWorld(p as V2, th, o));
    plot.curve(shape, {
      color: 'var(--bm-chart-outline)',
      width: 2,
      dash: '5 4',
      opacity: 0.85,
    });

    // 局部坐标轴 x'、y'（方向随 θ 旋转，起点随 o 平移）
    plot.arrow(o, [o[0] + 1.6 * ex[0], o[1] + 1.6 * ex[1]], {
      color: 'var(--bm-accent)',
      width: 2.2,
      label: "x'",
    });
    plot.arrow(o, [o[0] + 1.2 * ey[0], o[1] + 1.2 * ey[1]], {
      color: 'var(--bm-chart-line)',
      width: 2,
      label: "y'",
    });
    plot.dot(o[0], o[1], { r: 4.5, fill: 'var(--bm-fg-strong)', label: 'o' });

    // 从原点出发的两条分量：先平移到 o，再沿旋转后的局部轴走 P
    if (index >= 1) {
      plot.segment([0, 0], o, { color: 'var(--bm-fg-muted)', width: 1.3, dash: '4 4' });
      const step1: V2 = [o[0] + P[0] * ex[0], o[1] + P[0] * ex[1]];
      plot.segment(o, step1, {
        color: 'var(--bm-accentSoft)',
        width: 1.4,
        dash: '3 4',
      });
      plot.segment(step1, worldP, {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '3 4',
      });
    }

    // 追踪点 P：世界位置和局部位置分别标出来
    plot.dot(worldP[0], worldP[1], { r: 5.5, fill: 'var(--bm-accent)' });
    plot.text(worldP[0] + 0.16, worldP[1] + 0.24, 'P', {
      anchor: 'start',
      size: 14,
      color: 'var(--bm-accent)',
    });
    if (index === 3) {
      plot.segment([worldP[0], worldP[1]], [P[0], P[1]], {
        color: 'var(--bm-chart-divider)',
        width: 1.6,
        dash: '4 4',
      });
      plot.text((worldP[0] + P[0]) / 2, (worldP[1] + P[1]) / 2 + 0.18, '回到原处', {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }

    readWorld?.set(tuple(worldP));
    readLocal?.set(tuple(back));
  };

  // 第一节拖拽：改平移 o
  let dragOrigin = false;
  const onMove = (event: PointerEvent): void => {
    if (!plotA) return;
    const box = plotA.svg.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * plotA.width;
    const py = ((event.clientY - box.top) / box.height) * plotA.height;
    const [nx, ny] = worldAt(plotA, px, py);
    ox = Math.max(-2.5, Math.min(2.5, nx));
    oy = Math.max(-2, Math.min(2, ny));
    drawA(lastA);
  };

  // ── 第二节：绕 z 轴旋转（三维、可转） ───────────────────
  let sceneB: Scene3D | null = null;
  let lastB = 0;
  let spin = 0.85;

  const drawB = (t: number): void => {
    lastB = t;
    const view = sceneB;
    if (!view) return;
    const { index, local } = phaseOf(t, TIMER_B.ends);
    const th = index === 0 ? lerp(0, spin, smoothstep(0.1, 0.9, local)) : spin;

    view.begin();

    // 世界坐标轴
    view.arrow([0, 0, 0], [2.8, 0, 0], { color: PALETTE.muted, width: 1.6 });
    view.arrow([0, 0, 0], [0, 2.8, 0], { color: PALETTE.muted, width: 1.6 });
    view.arrow([0, 0, 0], [0, 0, 2], { color: PALETTE.muted, width: 1.6 });

    // 网格点（旋转后的样子）
    const grid: [number, number, number][] = [];
    for (let i = -2; i <= 2; i += 1) {
      for (let j = -2; j <= 2; j += 1) {
        grid.push([
          i * Math.cos(th) - j * Math.sin(th),
          i * Math.sin(th) + j * Math.cos(th),
          0,
        ]);
      }
    }
    for (const p of grid) view.point(p, { color: PALETTE.accentSoft, radius: 2 });

    // 一个小方块参照物：局部坐标固定，随旋转矩阵一起转
    const localShape = [
      [0, 0, 0],
      [1.8, 0, 0],
      [1.8, 1.1, 0],
      [0, 1.1, 0],
    ] as const;
    const rot = (p: readonly [number, number, number]): [number, number, number] => [
      p[0] * Math.cos(th) - p[1] * Math.sin(th),
      p[0] * Math.sin(th) + p[1] * Math.cos(th),
      p[2],
    ];
    const world = localShape.map(rot);
    view.polygon(world, {
      fill: PALETTE.accent,
      alpha: 0.18,
      outline: PALETTE.accent,
      outlineAlpha: 0.9,
    });
    view.arrow([0, 0, 0], rot([1.8, 0, 0]), { color: PALETTE.accent, width: 2.8 });
    view.label(rot([1.55, 0, 0.15]), "x'", { size: 13, color: PALETTE.accent });
    view.arrow([0, 0, 0], rot([0, 1.1, 0]), { color: PALETTE.line, width: 2.3 });
    view.label(rot([0, 0.9, 0.15]), "y'", { size: 13, color: PALETTE.line });

    // 第二幕：标注旋转角 θ
    if (index >= 1) {
      const arc: [number, number, number][] = [];
      for (let i = 0; i <= 20; i += 1) {
        const a = (th * i) / 20;
        arc.push([0.5 * Math.cos(a), 0.5 * Math.sin(a), 0.05]);
      }
      view.curve(arc, { color: PALETTE.strong, width: 1.6 });
      view.label([0.7 * Math.cos(th / 2), 0.7 * Math.sin(th / 2), 0.1], 'θ', {
        size: 13,
        color: PALETTE.strong,
      });
    }

    view.end();
  };

  return lesson(
    {
      title: '平移与旋转',
      intro: '把局部坐标系挪一挪、转一转，同一个点的坐标就换了一套写法。',
      seconds: [3.4, 4.6, 4.6, 4.0],
      captions: [
        '一开始两套坐标系重合：$P$ 的局部坐标就是 $(1.40, 0.90)$。',
        '平移原点 $\\vec o$：世界坐标变成 $\\vec r_0+\\vec o$。',
        '再旋转 $\\theta$：$\\vec r=R_\\theta\\vec r_0+\\vec o$，两个轴一起转。',
        '反变换 $\\vec r_0=R_{-\\theta}(\\vec r-\\vec o)$：换回局部坐标，点回到原处。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 760,
          height: 470,
          xDomain: [-4.5, 4.5],
          yDomain: [-3.4, 3.4],
          padding: [34, 40, 40, 56],
        });
        const svg = plotA.svg;
        svg.style.cursor = 'grab';
        svg.style.touchAction = 'none';
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', '平移与旋转：同一个点在局部与世界坐标系下的坐标');
        const down = (event: PointerEvent): void => {
          dragOrigin = true;
          svg.setPointerCapture(event.pointerId);
          onMove(event);
        };
        const move = (event: PointerEvent): void => {
          if (dragOrigin) onMove(event);
        };
        const up = (event: PointerEvent): void => {
          dragOrigin = false;
          if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
        };
        svg.addEventListener('pointerdown', down);
        svg.addEventListener('pointermove', move);
        svg.addEventListener('pointerup', up);
        svg.addEventListener('pointercancel', up);
        drawA(0);
      },
      mountPanel(host) {
        slider(host, {
          label: '平移 x',
          min: -2.5,
          max: 2.5,
          step: 0.05,
          value: ox,
          format: (v) => v.toFixed(2),
          onInput(value) {
            ox = value;
            drawA(lastA);
          },
        });
        slider(host, {
          label: '平移 y',
          min: -2,
          max: 2,
          step: 0.05,
          value: oy,
          format: (v) => v.toFixed(2),
          onInput(value) {
            oy = value;
            drawA(lastA);
          },
        });
        slider(host, {
          label: '旋转角 θ',
          min: -Math.PI,
          max: Math.PI,
          step: 0.01,
          value: theta,
          format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            theta = value;
            drawA(lastA);
          },
        });
        readWorld = readout(host, { label: '世界坐标 r' });
        readLocal = readout(host, { label: '局部坐标 r₀', hint: '始终回到 (1.40, 0.90)' });
        hint(host, '拖图改平移量 $\\vec o$。两套坐标描述的是同一个点 $P$。');
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '三维里的旋转矩阵',
      intro: '把绕 $z$ 轴的旋转放到三维：$R_\\theta$ 把整张网格、每个点都转过去。',
      seconds: [3.6, 4.8],
      captions: [
        '绕 $z$ 轴转 $\\theta$：$x^{\\prime}=x\\cos\\theta-y\\sin\\theta$，$y^{\\prime}=x\\sin\\theta+y\\cos\\theta$。',
        '拖画面转视角、双击复位；滑杆改 $\\theta$，参照物跟着转。',
      ],
      columns: 1,
      mountFigure(host) {
        const box = document.createElement('div');
        box.style.width = '100%';
        box.style.aspectRatio = '16 / 11';
        host.append(box);
        sceneB = new Scene3D(box, {
          yaw: -0.6,
          pitch: 0.5,
          padding: 0.16,
          label: '绕 z 轴旋转：旋转矩阵作用在网格与参照物上',
        });
        sceneB.onChange = () => drawB(lastB);
        drawB(0);
        return () => {
          sceneB?.destroy();
          sceneB = null;
        };
      },
      mountPanel(host) {
        slider(host, {
          label: '旋转角 θ',
          min: -Math.PI,
          max: Math.PI,
          step: 0.01,
          value: spin,
          format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            spin = value;
            drawB(lastB);
          },
        });
        hint(host, '$z$ 坐标不变；这一整张网格都在做同一个线性变换。');
        void fmt;
      },
      update(t) {
        drawB(t);
      },
    },
  );
}