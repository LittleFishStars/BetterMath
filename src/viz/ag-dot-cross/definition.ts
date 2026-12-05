/**
 * 内积、外积与混合积
 *
 * 一句话：一个向量「乘」另一个向量，结果到底该是什么？
 *   ① 点积 $\\vec a\\cdot\\vec b=|\\vec a||\\vec b|\\cos\\theta$：
 *      是「投影长度 × 长度」，拖 $\\vec b$ 的头，垂足就是读数本身；
 *   ② 叉积的模 $|\\vec a\\times\\vec b|$ 就是两向量张成的平行四边形面积，
 *      拖短手柄就能看出面积随夹角变化；
 *   ③ 混合积 $(\\vec a\\times\\vec b)\\cdot\\vec c$ 是平行六面体的体积，
 *      把底面积乘上 $\\vec c$ 的竖直分量。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import { cross3, dot, norm, projPoint, scale2, type V2, type V3 } from './math';

const TIMER_A = timing([3.4, 4.6, 4.2]);
const TIMER_B = timing([3.6, 4.6, 3.8]);

const fmt = (v: number, d = 2): string => (Math.abs(v) < 5e-4 ? '0.00' : v.toFixed(d));
/** cosθ = a·b/(|a||b|)，夹在 [-1,1] 防止浮点越界 */
const cosTheta = (a: V2, b: V2): number => {
  const den = norm(a) * norm(b);
  if (den < 1e-9) return 0;
  return Math.max(-1, Math.min(1, dot(a, b) / den));
};

export function createViz() {
  // ── 第一节：点积的几何意义 ──────────────────────────────
  let plotA: Plot | null = null;
  let lastA = 0;
  let aTheta = 0.9;
  let bLen = 2.6;
  let bAngle = -0.7;
  let readDot: ReturnType<typeof readout> | null = null;
  let readProj: ReturnType<typeof readout> | null = null;
  let readCos: ReturnType<typeof readout> | null = null;

  const aLen = 2.2;
  const A = (): V2 => [aLen * Math.cos(aTheta), aLen * Math.sin(aTheta)];
  const B = (): V2 => [bLen * Math.cos(bAngle), bLen * Math.sin(bAngle)];

  const drawA = (t: number): void => {
    lastA = t;
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);
    const a = A();
    const b = B();
    const proj = projPoint(a, b);
    const dotVal = dot(a, b);
    const cl = cosTheta(a, b);

    plot.clear();
    plot.axes({ grid: false, arrows: true, xTicks: 4, yTicks: 4, labels: false });

    // 第二幕起：投影线（从 b 的头垂到 a 所在直线）+ 垂足
    if (index >= 1) {
      const fade = index === 1 ? smoothstep(0.1, 0.85, local) : 1;
      // 垂线（暖色：b 的头还没落在 a 上就是「还差」）
      plot.segment(b, proj, {
        color:
          dotVal >= 0 && Math.abs(cl) < 0.999
            ? 'var(--bm-chart-divider)'
            : 'var(--bm-chart-gap)',
        width: 1.6,
        dash: '4 4',
        opacity: fade,
      });
      // 投影向量（a 方向上的那一段）
      plot.arrow([0, 0], proj, {
        color: 'var(--bm-chart-line)',
        width: 3,
        opacity: fade,
      });
      plot.dot(proj[0], proj[1], { r: 4, fill: 'var(--bm-chart-dot)', opacity: fade });
      plot.text(proj[0] * 0.42, proj[1] * 0.42 + 0.18, '投影', {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 第三幕：a 所在直线 + 读数偏转
    if (index >= 2) {
      const fade = smoothstep(0.1, 0.7, local);
      const u = scale2(a, 1 / (aLen || 1));
      plot.segment(scale2(u, -3.2), scale2(u, 3.2), {
        color: 'var(--bm-fg-a22)',
        width: 1.2,
        dash: '3 6',
        opacity: fade,
      });
    }

    // 两个向量
    plot.arrow([0, 0], a, { color: 'var(--bm-accent)', width: 2.8 });
    plot.text(a[0] * 0.9, a[1] * 0.9 + 0.18, 'a', { anchor: 'end', size: 14, color: 'var(--bm-accent)' });
    plot.arrow([0, 0], b, { color: 'var(--bm-chart-line)', width: 2.6 });
    plot.text(b[0] * 0.88 - 0.08, b[1] * 0.88 + 0.18, 'b', {
      anchor: 'end',
      size: 14,
      color: 'var(--bm-chart-line)',
    });

    // 夹角弧（第一幕起就开始标 θ）
    if (index >= 0) {
      const m = Math.abs(cl);
      if (m < 0.999) {
        const r = 0.42;
        const arc: V2[] = [];
        const steps = 24;
        const from = Math.atan2(a[1], a[0]);
        const to = Math.atan2(b[1], b[0]);
        let delta = to - from;
        while (delta > Math.PI) delta -= 2 * Math.PI;
        while (delta < -Math.PI) delta += 2 * Math.PI;
        for (let i = 0; i <= steps; i += 1) {
          const th = from + (delta * i) / steps;
          arc.push([Math.cos(th) * r, Math.sin(th) * r]);
        }
        plot.curve(arc, {
          color: 'var(--bm-fg-muted)',
          width: 1.5,
          dash: '2 3',
          opacity: index === 0 ? 0.6 : 1,
        });
        const mid = from + delta / 2;
        plot.text(Math.cos(mid) * (r + 0.28), Math.sin(mid) * (r + 0.28) + 0.04, 'θ', {
          anchor: 'middle',
          size: 13,
          color: 'var(--bm-fg-muted)',
          italic: true,
        });
      }
    }

    readDot?.set(fmt(dotVal));
    readProj?.set(fmt(norm(proj)));
    readCos?.set(fmt(cl, 3));
  };

  // 第一节拖拽：拖 b 的头
  let dragA = false;
  const onMove = (event: PointerEvent): void => {
    if (!plotA) return;
    const box = plotA.svg.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * plotA.width;
    const py = ((event.clientY - box.top) / box.height) * plotA.height;
    const [x0, x1] = plotA.xRange;
    const [y0, y1] = plotA.yRange;
    const left = 56;
    const right = plotA.width - 40;
    const top = 34;
    const bottom = plotA.height - 40;
    const x = x0 + ((px - left) / (right - left || 1)) * (x1 - x0);
    const y = y0 + ((bottom - py) / (bottom - top || 1)) * (y1 - y0);
    bLen = Math.max(0.3, Math.min(3.2, Math.hypot(x, y)));
    bAngle = Math.atan2(y, x);
    drawA(lastA);
  };

  // ── 第二节：叉积=面积、混合积=体积（三维，可拖） ────────
  let sceneB: Scene3D | null = null;
  let lastB = 0;
  let sd = 0.55; // 角度 α（a 与 b 的夹角）滑杆
  let sc = 1.6; // c 的竖直长度

  // 三个向量：a 沿 x，b 在 xy 面与 a 夹 sd 角，c 从那根对角线叉积方向伸出
  const a3: V3 = [2.1, 0, 0];
  const b3At = (alpha: number): V3 => [1.9 * Math.cos(alpha), 1.9 * Math.sin(alpha), 0];
  let readVol: ReturnType<typeof readout> | null = null;
  let readArea: ReturnType<typeof readout> | null = null;

  const drawB = (t: number): void => {
    lastB = t;
    const view = sceneB;
    if (!view) return;
    const { index, local } = phaseOf(t, TIMER_B.ends);

    // 夹角在幕 0→1 逐步展开，给人「面积在张大」的时间感
    const alpha = index === 0 ? lerp(0.25, sd, smoothstep(0.1, 0.95, local)) : sd;
    const alpha2 =
      index === 1 && sd < 1.4 && local < 0.99 ? lerp(sd, Math.min(1.4, sd + 0.5), smoothstep(0.1, 0.9, local)) : sd;
    const used = index === 0 ? alpha : alpha2;

    const b3 = b3At(used);
    const normV = cross3(a3, b3);
    const nlen = Math.hypot(normV[0], normV[1], normV[2]);
    const n: V3 = nlen > 1e-9 ? [normV[0] / nlen, normV[1] / nlen, normV[2] / nlen] : [0, 0, 1];
    const c3: V3 = [n[0] * sc, n[1] * sc, n[2] * sc];
    const area = nlen;
    const vol = (index >= 2 ? sc : lerp(0, sc, smoothstep(0.1, 0.9, local))) * nlen;

    view.begin();

    // 三个基向量
    view.arrow([0, 0, 0], a3, { color: PALETTE.accent, width: 2.8 });
    view.arrow([0, 0, 0], b3, { color: PALETTE.line, width: 2.6 });
    view.label([a3[0] * 0.95, a3[1], a3[2] + 0.1], 'a', { size: 13, color: PALETTE.accent });
    view.label([b3[0] * 0.9, b3[1] * 0.9, b3[2] + 0.15], 'b', { size: 13, color: PALETTE.line });

    // 第一幕：a、b 张成的平行四边形 = 面积
    if (index >= 1) {
      const fade = index === 1 ? smoothstep(0.1, 0.9, local) : 1;
      const scaleFade = index >= 2 ? smoothstep(0.05, 0.6, local) : 1;
      const e = 0.02;
      view.polygon(
        [
          [0, 0, e],
          [a3[0], a3[1], e],
          [a3[0] + b3[0], a3[1] + b3[1], e],
          [b3[0], b3[1], e],
        ],
        { fill: PALETTE.accent, alpha: 0.24 * fade * scaleFade, outline: PALETTE.accent, outlineAlpha: 0.7, outlineDash: '4 4' },
      );
      view.label(
        [a3[0] / 2 + b3[0] / 2, a3[1] / 2 + b3[1] / 2, 0.3],
        '面积',
        { size: 12, color: PALETTE.muted },
      );
    }

    // 第二幕：叉积方向（同时是第三幕的滑杆方向）
    if (index >= 2) {
      view.arrow([0, 0, 0], n, { color: PALETTE.accentSoft, width: 2.2, dash: '3 3' });
    }

    // 第三幕：c 与平行六面体 = 体积
    if (index >= 2) {
      const fade = smoothstep(0.1, 0.9, local);
      view.arrow([0, 0, 0], c3, { color: PALETTE.strong, width: 3, opacity: fade });
      view.label([c3[0] * 0.7, c3[1] * 0.7, c3[2] * 0.7 + 0.2], 'c', { size: 13, color: PALETTE.strong });
      // 平行六面体：底面是平行四边形，顶面是底面 + c
      const base: V3[] = [
        [0, 0, 0],
        a3 as V3,
        [a3[0] + b3[0], a3[1] + b3[1], 0],
        b3 as V3,
      ];
      const top = base.map((p): V3 => [p[0] + c3[0], p[1] + c3[1], p[2] + c3[2]]);
      const fill = PALETTE.accent;
      // 底面、顶面
      view.polygon(base, { fill, alpha: 0.08 * fade, outline: PALETTE.muted, outlineDash: '4 4', outlineAlpha: 0.5 });
      view.polygon(top, { fill, alpha: 0.1 * fade, outline: PALETTE.muted, outlineDash: '4 4', outlineAlpha: 0.5 });
      // 四根竖棱
      for (let i = 0; i < 4; i += 1) {
        view.curve([base[i], top[i]], { color: PALETTE.accentSoft, width: 1.3, opacity: 0.6 * fade });
      }
      // 四条侧边
      view.curve([base[0], base[1], base[2], base[3], base[0]], {
        color: PALETTE.muted,
        width: 1.1,
        opacity: 0.4,
        dash: '3 4',
      });
    }

    view.end();
    readArea?.set(fmt(area, 2));
    readVol?.set(fmt(vol, 2));
  };

  return lesson(
    {
      title: '点积 = 投影',
      intro: '$\\vec a\\cdot\\vec b=|\\vec a||\\vec b|\\cos\\theta$ —— 只关心「$\vec b$ 往 $\vec a$ 方向投了多少」。',
      seconds: [3.4, 4.6, 4.2],
      captions: [
        '点积读长度：$|\\vec a||\\vec b|\\cos\\theta$，夹角是唯一变量。',
        '拖 $\\vec b$ 的头：垂足就是 $\\vec b$ 在 $\\vec a$ 方向的投影。',
        '同向为正、反向为负、垂直为 $0$ —— 公式从几何里直接读出来。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 760,
          height: 470,
          xDomain: [-3.6, 3.6],
          yDomain: [-3.3, 3.3],
          padding: [34, 40, 40, 56],
        });
        const svg = plotA.svg;
        svg.style.cursor = 'grab';
        svg.style.touchAction = 'none';
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', '点积的几何意义：b 在 a 方向上的投影');
        const down = (event: PointerEvent): void => {
          dragA = true;
          svg.setPointerCapture(event.pointerId);
          onMove(event);
        };
        const move = (event: PointerEvent): void => {
          if (dragA) onMove(event);
        };
        const up = (event: PointerEvent): void => {
          dragA = false;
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
          label: 'a 的方向',
          min: -Math.PI,
          max: Math.PI,
          step: 0.01,
          value: aTheta,
          format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            aTheta = value;
            drawA(lastA);
          },
        });
        slider(host, {
          label: 'b 的夹角',
          min: -Math.PI,
          max: Math.PI,
          step: 0.01,
          value: bAngle,
          format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            bAngle = value;
            drawA(lastA);
          },
        });
        readDot = readout(host, { label: 'a·b' });
        readProj = readout(host, { label: '|投影|' });
        readCos = readout(host, { label: 'cosθ' });
        hint(host, '投影可以拖 $\\vec b$ 的头：垂足落点就是 $|\\vec b|\\cos\\theta$，与 $\\vec a$ 的方向无关。');
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '叉积 = 面积，混合积 = 体积',
      intro: '两个向量张成一个平行四边形，三个向量张成一个平行六面体。',
      seconds: [3.6, 4.6, 3.8],
      captions: [
        '$a$ 与 $b$ 夹出这块平行四边形，面积就是 $|a\\times b|$。',
        '拖夹角 $\\alpha$：$|a\\times b|=|a||b|\\sin\\alpha$，垂直时面积最大。',
        '(a×b)·c：底面积乘上 c 在这个方向的「高度」，就是六面体体积。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        const box = document.createElement('div');
        box.style.width = '100%';
        box.style.aspectRatio = '16 / 11';
        host.append(box);
        sceneB = new Scene3D(box, {
          yaw: -0.55,
          pitch: 0.4,
          padding: 0.18,
          label: '叉积张成的平行四边形与混合积张成的平行六面体',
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
          label: '夹角 α',
          min: 0.2,
          max: 1.45,
          step: 0.01,
          value: sd,
          format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            sd = value;
            drawB(lastB);
          },
        });
        slider(host, {
          label: 'c 的长度',
          min: 0,
          max: 2.6,
          step: 0.01,
          value: sc,
          format: (v) => v.toFixed(2),
          onInput(value) {
            sc = value;
            drawB(lastB);
          },
        });
        readArea = readout(host, { label: '|a×b| 面积' });
        readVol = readout(host, { label: '混合积体积' });
        hint(host, '面积只由 $a,b$ 与夹角决定；再乘上 $c$ 的「总高度」就是体积。');
      },
      update(t) {
        drawB(t);
      },
    },
  );
}