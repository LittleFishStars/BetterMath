/**
 * 可定向流形与带边区域
 *
 * 一句话：定向是「每点挑一个正面，并且沿任何一圈都能接得上」；
 * 莫比乌斯带走到接缝，正面变成了反面 —— 所以它不可定向。
 * 而带边区域的定向会顺着边界传下去：$(n, \tau)$ 定出边界的切向。
 *
 * 第一节（动，4 幕）：卷起矩形 → 圆柱面上法向走一圈回原位 →
 *   莫比乌斯带上法向翻成反向 → 同一处出现两个相反的正面。
 * 第二节（互）：边界诱导定向。拖顶点、切正反向、看边界积分与面积是否同号。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, legend, readout, slider, toggle } from '../kit/panel';
import { Plot } from '../kit/plot';
import { Scene3D } from '../kit/three';
import { el } from '../svg';
import { PALETTE } from '../kit/tokens';
import {
  BAND_R,
  BAND_W,
  add,
  bandPoint,
  boundaryFrame,
  boundaryIntegral,
  centerPoint,
  degOf,
  dot,
  fmt1,
  fmt2,
  glueMap,
  loopSign,
  normalAt,
  polygonArea,
  reverseLoop,
  scaleV,
  unit,
  type BandKind,
  type P2,
  type V3,
} from './math';

const TIMER = timing([2.8, 4.2, 4.6, 3.8]);

/** 法向箭头的长度 */
const NORMAL_LEN = 0.42;
/** 带子上网格的密度：96 段够看出扭转，又不至于把窄带织成一块布 */
const GRID_U = 96;
const GRID_V = 6;
/** 走满一圈的位置：莫比乌斯带的接缝就落在这里 */
const U_STOP = 2 * Math.PI;

const fmtSign = (v: number): string => (v > 0.5 ? '+1（朝向一致）' : v < -0.5 ? '−1（正好反向）' : fmt2(v));

/** 把三维向量长度拉伸到 len（零向量返回零） */
const stretch = (v: V3, len: number): V3 => scaleV(unit(v), len);

/**
 * 带子上某一点沿 u 方向切入的一小段（用来画「两个正面」的示意）
 * 返回贴在带子上的一个小方块的四角。
 */
function patch(kind: BandKind, u: number, v: number, du = 0.22, dv = 0.18): V3[] {
  return [
    bandPoint(kind, u - du, v - dv),
    bandPoint(kind, u + du, v - dv),
    bandPoint(kind, u + du, v + dv),
    bandPoint(kind, u - du, v + dv),
  ];
}

/**
 * 沿 v 方向的「扭转角」：莫比乌斯带走到一圈时转了 $\pi$，圆柱面永远是 0。
 * 乘上扭转系数 k，就能从「平的不扭」连续卷成真实形状 ——
 * 两端都是合法位置，中间态也连续（AGENTS 第 4 节：每一帧都必须是合法状态）。
 */
const halfTurnOf = (kind: BandKind, u: number, k: number): number =>
  kind === 'mobius' ? (u / 2) * k : 0;

/** 带子在扭转系数 k 下的参数化：k = 0 退化成平面矩形 */
function bandAt(kind: BandKind, u: number, v: number, k: number): V3 {
  const half = halfTurnOf(kind, u, k);
  const r = BAND_R + v * Math.cos(half);
  return [r * Math.cos(u), r * Math.sin(u), v * Math.sin(half)];
}

export function createOrientationViz() {
  // ── 第一节：参数化带子 ────────────────────────────────────
  let scene: Scene3D | null = null;
  let kind: BandKind = 'mobius';
  let lastT = 0;
  let readTurn: ReturnType<typeof readout> | null = null;
  let readSign: ReturnType<typeof readout> | null = null;
  let readGlue: ReturnType<typeof readout> | null = null;
  let readLoop: ReturnType<typeof readout> | null = null;
  const glued = { value: false };

  /** 第一幕：矩形从平铺卷成圈，之后各幕保持卷好的状态 */
  const rollAt = (t: number): number => {
    const { index, local } = phaseOf(t, TIMER.ends);
    if (index > 0) return 1;
    return smoothstep(0.05, 0.92, local);
  };

  const drawBand = (t: number): void => {
    lastT = t;
    const view = scene;
    if (!view) return;
    const { index, local } = phaseOf(t, TIMER.ends);
    const roll = rollAt(t);

    // 中线走到哪个 u：第一幕停在起点，第二幕走半圈，第三幕走到接缝，第四幕停在接缝
    const sweep =
      index === 0
        ? 0
        : index === 1
          ? Math.PI * smoothstep(0.06, 0.94, local)
          : index === 2
            ? lerp(Math.PI, U_STOP, smoothstep(0.1, 0.9, local))
            : U_STOP;

    // 接缝：第二幕起可以「粘上」—— 因为莫比乌斯带一圈走下来两侧要错位
    const seamFade = index >= 1 || glued.value ? 1 : 0.4;
    const n0 = normalAt(kind, 0, 0);

    view.begin();

    // ① 带子本体：横条纹把 v 方向标出来，粘缝一错位就看得到
    const surface = (u: number, v: number): V3 => bandAt(kind, u, v, roll);
    view.surface(surface, {
      u: [0, 2 * Math.PI],
      v: [-BAND_W, BAND_W],
      res: [GRID_U, GRID_V],
      fill: PALETTE.accentSoft,
      alpha: 0.34,
      seam: true,
    });

    // ② 几条纵纹：让「扭转」与「错位」在视觉上成立
    for (let k = 0; k <= 8; k += 1) {
      const u = (2 * Math.PI * k) / 8;
      const pts: V3[] = [];
      for (let j = 0; j <= 12; j += 1) {
        const v = -BAND_W + (2 * BAND_W * j) / 12;
        pts.push(surface(u, v));
      }
      view.curve(pts, { color: PALETTE.accent, width: 1, opacity: 0.28 });
    }

    // ③ 中线与方向箭头
    const mid: V3[] = [];
    const steps = 160;
    for (let i = 0; i <= steps; i += 1) {
      mid.push(surface((2 * Math.PI * i) / steps, 0));
    }
    view.curve(mid, { color: PALETTE.strong, width: 1.6, opacity: 0.55, dash: '6 5' });

    // ④ 接缝：起点一侧与终点一侧的两段小横线
    const seamAlpha = 0.9 * seamFade;
    for (const u of [0, 2 * Math.PI - 0.004]) {
      const a = surface(u, -BAND_W);
      const b = surface(u, BAND_W);
      view.curve([a, b], { color: PALETTE.strong, width: 2.4, opacity: seamAlpha });
    }

    // ⑤ 法向：起点法向「保持不动」（三维里不转），与当前点的真实法向同屏对比
    {
      const p = centerPoint(kind, sweep);
      const actual = normalAt(kind, sweep, 0);
      // 第一幕只画这一支：它就是起点自己的法向，两支重合没有意义
      if (index > 0) {
        view.arrow(add(p, scaleV(n0, 0.02)), add(p, stretch(n0, NORMAL_LEN)), {
          color: PALETTE.muted,
          width: 2,
          opacity: 0.85,
        });
      }
      view.arrow(add(p, scaleV(actual, 0.02)), add(p, stretch(actual, NORMAL_LEN)), {
        color: PALETTE.accent,
        width: 2.6,
      });
      view.point(p, { color: PALETTE.strong, radius: 3.2 });
      view.label(add(p, stretch(actual, NORMAL_LEN)), 'n', { color: PALETTE.accent, size: 13 });
    }

    // ⑥ 第三幕：同一处两个相反的正面
    if (index >= 2) {
      const show = index === 2 ? smoothstep(0.55, 0.95, local) : 1;
      if (show > 0.01) {
        const n0here = normalAt(kind, U_STOP, 0);
        // 贴在带子上的一片：这是「这一点的正面」
        view.polygon(patch(kind, U_STOP - 0.06, 0), { fill: PALETTE.accent, alpha: 0.42 * show });
        // 沿法向抬起来的一片：同一个点若按起点那套定向去认，会得到相反的正面。
        // 辅助面不填充、只描虚线（AGENTS 10.15），免得糊成一块灰
        view.polygon(
          patch(kind, U_STOP - 0.06, 0).map((q) => add(q, scaleV(n0here, 0.12))),
          {
            alpha: 0,
            outline: PALETTE.strong,
            outlineDash: '4 4',
            outlineAlpha: 0.85 * show,
          },
        );
        view.label(add(centerPoint(kind, U_STOP), scaleV(n0here, 0.3)), '同一处 · 两个正面', {
          color: PALETTE.strong,
          size: 12,
        });
      }
    }

    // ⑦ 第四幕：端点处两侧点的落位，讲「粘贴时 v 取反」
    if (index === 3) {
      const show = smoothstep(0.1, 0.7, local);
      for (const v of [-BAND_W, BAND_W]) {
        const from = bandPoint(kind, 2 * Math.PI - 0.001, v);
        const to = bandPoint(kind, 0, glueMap(kind, v));
        const same = Math.abs(v - glueMap(kind, v)) < 1e-9;
        view.curve([from, to], {
          color: same ? PALETTE.accent : PALETTE.strong,
          width: 1.6,
          dash: '3 4',
          opacity: 0.85 * show,
        });
        view.point(to, { color: same ? PALETTE.accent : PALETTE.strong, radius: 3 });
      }
    }

    view.end();

    // 读数：与画面同源
    const looped = transportedAngle(kind, index > 0 ? sweep : 0);
    readTurn?.set(`${degOf(looped.angle).toFixed(0)}°`);
    readSign?.set(fmtSign(looped.sign));
    readGlue?.set(`${fmt2(glueMap(kind, -BAND_W))} / ${fmt2(glueMap(kind, BAND_W))}`);
    readLoop?.set(fmtSign(loopSign(kind)));
  };

  /** 当前 sweep 处的法向与起点法向的关系 */
  const transportedAngle = (k: BandKind, u: number): { angle: number; sign: number } => {
    const a = normalAt(k, 0, 0);
    const b = normalAt(k, u, 0);
    return { angle: Math.acos(Math.max(-1, Math.min(1, dot(a, b)))), sign: dot(a, b) };
  };

  // ── 第二节：边界诱导定向 ──────────────────────────────────
  let plotB: Plot | null = null;
  /** 单位正方形四个角，用户可拖 */
  const corners: Array<{ x: number; y: number }> = [
    { x: -1, y: -1 },
    { x: 1.1, y: -0.9 },
    { x: 0.9, y: 1.2 },
    { x: -1.1, y: 0.85 },
  ];
  const flipped = { value: false };
  let readAreaB: ReturnType<typeof readout> | null = null;
  let readBoundaryB: ReturnType<typeof readout> | null = null;
  let readOriB: ReturnType<typeof readout> | null = null;
  let cornerSlider: ReturnType<typeof slider> | null = null;

  const loopPoints = (): P2[] => {
    const raw = corners.map((c) => [c.x, c.y] as P2);
    return flipped.value ? reverseLoop(raw) : raw;
  };

  const drawBoundary = (): void => {
    const plot = plotB;
    if (!plot) return;
    const pts = loopPoints();
    const area = polygonArea(pts);
    const boundary = boundaryIntegral(pts);
    const positive = area >= 0;

    plot.clear();

    // 区域填充：取向与 $(n,\tau)$ 相容时用主色底纹，反过来时更浅
    plot.layer().append(
      el('polygon', {
        points: pts.map(([x, y]) => `${plot.sx(x).toFixed(2)},${plot.sy(y).toFixed(2)}`).join(' '),
        fill: positive ? 'var(--bm-chart-area)' : 'var(--bm-brand-a05)',
        opacity: 0.95,
      }),
    );

    plot.axes({ xLabel: 'x', yLabel: 'y', grid: true, xTicks: 4, yTicks: 4 });

    // 每一条边：切向（定向箭头）与外法向，次序即 $(n, \tau)$
    const frames = boundaryFrame(pts);
    for (const frame of frames) {
      const mid: P2 = [
        (frame.from[0] + frame.to[0]) / 2,
        (frame.from[1] + frame.to[1]) / 2,
      ];
      const tanLen = 0.42;
      plot.arrow(mid, [mid[0] + frame.tangent[0] * tanLen, mid[1] + frame.tangent[1] * tanLen], {
        color: 'var(--bm-chart-line)',
        width: 2,
        head: 8,
      });
      plot.arrow(mid, [mid[0] + frame.outward[0] * 0.36, mid[1] + frame.outward[1] * 0.36], {
        color: 'var(--bm-accent)',
        width: 1.6,
        head: 7,
        dash: '4 3',
      });
    }

    // 闭环轮廓最后描一遍，压住箭头根部
    plot.curve([...pts, pts[0]], { color: 'var(--bm-chart-line)', width: 2.4 });

    // 顶点可拖的提示点
    for (const c of corners) {
      plot.dot(c.x, c.y, { r: 5, fill: 'var(--bm-chart-dot)' });
    }

    readAreaB?.set(fmt2(area));
    readBoundaryB?.set(fmt2(boundary));
    readOriB?.set(positive ? '逆时针（正）' : '顺时针（负）');
  };

  /** 拖顶点，返回解绑函数 */
  const bindDrag = (): (() => void) => {
    const svg = plotB?.svg;
    if (!svg) return () => undefined;
    let dragging = -1;

    /** 屏幕像素 → 世界坐标：直接用 Plot 自己的映射反解，不猜 padding */
    const worldOf = (event: PointerEvent): { x: number; y: number } | null => {
      const plot = plotB;
      if (!plot) return null;
      const rect = svg.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      const px = ((event.clientX - rect.left) / rect.width) * plot.width;
      const py = ((event.clientY - rect.top) / rect.height) * plot.height;
      const [x0, x1] = plot.xRange;
      const [y0, y1] = plot.yRange;
      const sx0 = plot.sx(x0);
      const sy0 = plot.sy(y0);
      const kx = (plot.sx(x1) - sx0) / (x1 - x0 || 1);
      const ky = (plot.sy(y1) - sy0) / (y1 - y0 || 1);
      if (Math.abs(kx) < 1e-9 || Math.abs(ky) < 1e-9) return null;
      return { x: x0 + (px - sx0) / kx, y: y0 + (py - sy0) / ky };
    };

    const down = (event: PointerEvent): void => {
      const w = worldOf(event);
      if (!w) return;
      let best = -1;
      let bestDist = 0.32;
      corners.forEach((c, i) => {
        const d = Math.hypot(c.x - w.x, c.y - w.y);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      if (best < 0) return;
      dragging = best;
      svg.setPointerCapture(event.pointerId);
      event.preventDefault();
      svg.style.cursor = 'grabbing';
    };

    const move = (event: PointerEvent): void => {
      if (dragging < 0) return;
      const w = worldOf(event);
      if (!w) return;
      corners[dragging] = {
        x: Math.max(-2.2, Math.min(2.2, w.x)),
        y: Math.max(-2.2, Math.min(2.2, w.y)),
      };
      if (dragging === 0) cornerSlider?.set(corners[0].y);
      drawBoundary();
    };

    const up = (event: PointerEvent): void => {
      if (dragging < 0) return;
      dragging = -1;
      if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
      svg.style.cursor = 'grab';
    };

    svg.style.cursor = 'grab';
    svg.addEventListener('pointerdown', down);
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
    return () => {
      svg.removeEventListener('pointerdown', down);
      svg.removeEventListener('pointermove', move);
      svg.removeEventListener('pointerup', up);
      svg.removeEventListener('pointercancel', up);
    };
  };

  return lesson(
    {
      title: '莫比乌斯带：法向走一圈就翻个面',
      intro:
        '条纹矩形卷成圈，接缝怎么粘有两种做法。记住带子的「正面」在哪 —— 下面就看它能不能一路认下去。',
      seconds: [2.8, 4.2, 4.6, 3.8],
      captions: [
        '矩形卷成圈；接缝两侧的「上」要不要对齐，决定卷出的是圆柱面还是莫比乌斯带。',
        '沿中线走半圈：真实法向与「搬过来的」开始分开，读数从 $0^\\circ$ 长起来。',
        '走到接缝，两支法向正好相反 —— 同一个点上有两个互斥的正面，所以它不可定向。',
        '接缝把 $v$ 取反：两侧的点不是按原样重合，而是上下对调后再粘。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        const view = new Scene3D(host, {
          yaw: -0.72,
          pitch: 0.62,
          padding: 0.22,
          label: '莫比乌斯带的参数化曲面：沿中线走一圈，法向翻转，可拖动旋转',
        });
        scene = view;
        view.onChange = () => drawBand(lastT);
        drawBand(0);
        return () => view.destroy();
      },
      mountPanel(host) {
        toggle(host, {
          label: '换成圆柱面',
          value: false,
          onChange(value) {
            kind = value ? 'cylinder' : 'mobius';
            drawBand(lastT);
          },
        });
        toggle(host, {
          label: '强调接缝',
          value: false,
          onChange(value) {
            glued.value = value;
            drawBand(lastT);
          },
        });
        readTurn = readout(host, { label: '法向转过的角', value: '0°' });
        readSign = readout(host, { label: '起终法向的点积', value: '+1（朝向一致）' });
        readGlue = readout(host, {
          label: '接缝处 v 的落点',
          value: `${fmt2(glueMap(kind, -BAND_W))} / ${fmt2(glueMap(kind, BAND_W))}`,
        });
        readLoop = readout(host, { label: '走一圈后法向', value: '+1（朝向一致）' });
        legend(host, [
          { color: PALETTE.accent, label: '真实法向 ∂u×∂v' },
          { color: PALETTE.muted, label: '起始法向（保持不动）' },
        ]);
        card(host, {
          title: '不可定向',
          body: '一个定向就是每点挑一个正面。沿一圈搬一圈回到起点，两个正面必须一致；莫比乌斯带上它们正好相反。',
          formula: 'n(2\\pi)=-n(0)',
        });
        hint(
          host,
          '拖动画布转视角（双击复位）。切换到圆柱面，同样走一圈，法向会回到原位 —— 这就是可定向。',
        );
      },
      update(t) {
        drawBand(t);
      },
    },
    {
      title: '边界诱导定向',
      intro:
        '带边区域的定向传边界：先取外法向 $n$，再取正切 $\\tau$，次序定出边界的方向。',
      captions: ['拖顶点改形状；翻转边界方向，$\\oint$ 与面积会同时变号。'],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 720,
          height: 500,
          xDomain: [-2.6, 2.6],
          yDomain: [-2.6, 2.6],
          equal: true,
        });
        drawBoundary();
        const unbind = bindDrag();
        return () => unbind();
      },
      mountPanel(host) {
        readAreaB = readout(host, { label: '区域面积' });
        readBoundaryB = readout(host, { label: '$\\frac12\\oint(x\\,dy-y\\,dx)$' });
        readOriB = readout(host, { label: '边界取向' });
        toggle(host, {
          label: '反转边界方向',
          value: false,
          onChange(value) {
            flipped.value = value;
            drawBoundary();
          },
        });
        cornerSlider = slider(host, {
          label: '顶点 1 的 y',
          min: -2.2,
          max: 2.2,
          step: 0.02,
          value: corners[0].y,
          format: (v) => fmt1(v),
          onInput(value) {
            corners[0] = { x: corners[0].x, y: value };
            drawBoundary();
          },
        });
        legend(host, [
          { color: PALETTE.accent, label: '外法向 n' },
          { color: PALETTE.line, label: '边界切向 τ' },
        ]);
        card(host, {
          title: '诱导定向',
          body: '边界定向由 $(n,\\tau)$ 的次序决定。$(n,\\tau)$ 与区域的定向相容时，边界积分与面积同号。',
          formula: '\\tfrac12\\oint_\\Gamma (x\\,dy-y\\,dx)=\\iint_D dx\\wedge dy',
        });
        hint(host, '拖动四个顶点改变形状；翻转方向，两个读数会同时变号，绝对值不变。');
      },
      update() {
        // 本节由拖拽与开关驱动
      },
    },
  );
}
