/**
 * 边缘分布
 *
 * 三幕，一条因果链：
 *   ① 联合密度是一座曲面 —— 在 y 上等距切几刀，高亮出几片截面
 *   ② 每一片的面积就是 $f_Y(y_i)$：把截面曲线「拉直」成一条等长的线，
 *      立到 x < 0 那个平行于 yOz 的平面上（面上一排线，长度正比于面积）
 *   ③ 把这些线的顶点连起来，得到边缘密度 $f_Y(y)$ 的曲线
 *
 * 三维用 Canvas 2D 手写正交投影，和「条件分布」同一套路：
 * 曲面是 26×26 的网格，每帧重绘几百个四边形，Canvas 绰绰有余；
 * 引 Three.js 只会给主包多背 300 KB。
 *
 * 视角可以拖（指针）或按方向键转：取景是**每帧按当前视角的包围盒**算的，
 * 所以转到任何角度，画面都居中铺满，不会跑出画布。
 * 切几刀由右栏的滑块决定（3~9），切片数据、面板读数、动画错峰都跟着重算。
 */
import { h, smoothstep } from '../svg';
import { preloadMath, renderMathText } from '../math-text';
import type { VizContext, VizPart } from '../types';
import type { VizSegment } from '../timeline';
import {
  JOINT_MAX,
  MARGINAL_MAX,
  SLICE_HIGH,
  SPAN,
  jointDensity,
  marginalY,
  sliceArea,
} from './math';

/* ══ 时间轴：只写秒数，t 边界按比例自动推 ══════════════════════ */

const SEGMENT_SECONDS = [2.8, 6.6, 4.2] as const;

const SEGMENTS: readonly VizSegment[] = (() => {
  const total = SEGMENT_SECONDS.reduce((sum, s) => sum + s, 0);
  let acc = 0;
  return SEGMENT_SECONDS.map((seconds) => {
    const tFrom = acc / total;
    acc += seconds;
    return { tFrom, tTo: acc / total, seconds };
  });
})();

/** 段边界 + 首尾 */
const KEYFRAMES: readonly number[] = [0, ...SEGMENTS.map((s) => s.tTo)];

/** 每一幕的结尾（= 段边界），幕内动画的起止全部从它推 */
const SEG_END = SEGMENTS.map((s) => s.tTo);
const T_S1 = SEG_END[0] as number;
const T_S2 = SEG_END[1] as number;

/** 幕内插值：p = 0 落在幕首、1 落在幕尾 */
const inSeg = (from: number, to: number, p: number): number => from + (to - from) * p;

// ── 幕 0：曲面立起来，切片一刀一刀切出来 ──
const T_SURFACE_IN_END = inSeg(0, T_S1, 0.42);
const T_SLICE_IN_START = inSeg(0, T_S1, 0.34);
const T_SLICE_IN_END = inSeg(0, T_S1, 0.98);

// ── 幕 1：立面板先出现，截面曲线随后被拉直、落到面上 ──
const T_FACE_IN_START = inSeg(T_S1, T_S2, 0.02);
const T_FACE_IN_END = inSeg(T_S1, T_S2, 0.26);
const T_LIFT_START = inSeg(T_S1, T_S2, 0.12);
const T_LIFT_END = inSeg(T_S1, T_S2, 0.94);

// ── 幕 2：曲线直接从第一个顶点长到最后一个 ──
const T_CURVE_START = inSeg(T_S2, 1, 0.06);
const T_CURVE_END = inSeg(T_S2, 1, 0.94);

/* ══ 几何与视觉常量 ══════════════════════════════════════════ */

/** 曲面网格数（每边格数，顶点数是 N+1） */
const GRID_N = 26;
const STEP = (2 * SPAN) / GRID_N;

/** 高度方向的夸张系数：把 0..1 的归一化密度拉到有立体感的高度 */
const Z_SCALE = 4;

/** 面上线的最长长度（对应面积最大的那一片，即 y = 0） */
const LINE_MAX_Z = 3.2;

/** 面积 → 世界高度的标尺。线长、曲线高度都用它，保证两者是同一个数 */
const K_AREA = LINE_MAX_Z / MARGINAL_MAX;

/** 立面板所在的 x（负半轴），与曲面留出空隙 */
const X_FACE = -5.2;

/** 立面板与底面轴线的 y 范围（比曲面略宽，留出边框） */
const Y_WALL = SPAN * 1.16;

/** 立面板的上边缘 */
const FACE_TOP = LINE_MAX_Z * 1.12;

/** 视角初值与可转范围 */
const YAW0 = -0.85;
const PITCH0 = 0.62;
const PITCH_MIN = 0.16;
const PITCH_MAX = 1.35;

/** 切片数的可选范围 */
const SLICE_MIN = 3;
const SLICE_MAX = 9;
const SLICE_DEFAULT = 5;

/**
 * 取景用的参考点：曲面四角、峰顶、立面板四角。
 *
 * 每帧把这些点按当前视角投影、求包围盒，再按包围盒居中铺满 ——
 * 转动视角时构图才不会跑偏，也不用为每个角度手写一套视野参数。
 */
const FRAME_POINTS: ReadonlyArray<readonly [number, number, number]> = [
  [-SPAN, -SPAN, 0],
  [SPAN, -SPAN, 0],
  [SPAN, SPAN, 0],
  [-SPAN, SPAN, 0],
  [0, 0, Z_SCALE],
  [X_FACE, -Y_WALL, 0],
  [X_FACE, Y_WALL, 0],
  [X_FACE, -Y_WALL, FACE_TOP],
  [X_FACE, Y_WALL, FACE_TOP],
];

/** 曲面的高度场（归一化到 0..1），只在加载时算一次 */
const HEIGHTS: readonly number[] = (() => {
  const out: number[] = [];
  for (let i = 0; i <= GRID_N; i += 1) {
    for (let j = 0; j <= GRID_N; j += 1) {
      out.push(jointDensity(-SPAN + i * STEP, -SPAN + j * STEP) / JOINT_MAX);
    }
  }
  return out;
})();

const heightAt = (i: number, j: number): number => HEIGHTS[i * (GRID_N + 1) + j] as number;

const INTRO =
  '联合密度 $f_{X,Y}(x,y)$ 讲的是 $x$ 与 $y$ 一起怎么分布。' +
  '可很多问题只关心其中一个 —— 把另一个「积掉」，剩下的那条曲线就是边缘分布。';

/* ══ 实现 ══════════════════════════════════════════════════════ */

type Pt = [number, number];

interface Face {
  pts: Pt[];
  /** 越大越靠近相机；绘制按它升序，远的先画 */
  near: number;
  alpha: number;
  /** 高亮程度（曲面上的切片带）：> 0 时描边更实 */
  glow: number;
  dashed: boolean;
}

export function createMarginalViz(): VizPart {
  let canvas: HTMLCanvasElement | null = null;
  let panelEl: HTMLElement | null = null;
  let listEl: HTMLElement | null = null;
  let rows: HTMLElement[] = [];
  let resizeObs: ResizeObserver | null = null;
  let lastT = 0;

  /** 视角：可拖、可按键转 */
  let yaw = YAW0;
  let pitch = PITCH0;

  // ── 切片数据：切几刀由滑块决定，面积/线长/峰高都跟着重算 ──
  let sliceYs: number[] = [];
  let sliceAreas: number[] = [];
  let sliceLineZ: number[] = [];
  let slicePeakZ: number[] = [];

  const rebuildSlices = (n: number): void => {
    const ys: number[] = [];
    for (let i = 0; i < n; i += 1) {
      const p = n > 1 ? i / (n - 1) : 0.5;
      ys.push(-SLICE_HIGH + 2 * SLICE_HIGH * p);
    }
    sliceYs = ys;
    sliceAreas = ys.map((y) => sliceArea(y));
    sliceLineZ = sliceAreas.map((a) => a * K_AREA);
    slicePeakZ = ys.map((y) => Math.exp(-(y * y) / 2) * Z_SCALE);
  };
  rebuildSlices(SLICE_DEFAULT);

  /** 第 i 刀「切出来」的进度（幕 0，按刀次错峰） */
  const sliceInOf = (i: number, t: number): number => {
    const n = sliceYs.length;
    const win = T_SLICE_IN_END - T_SLICE_IN_START;
    const fade = n > 1 ? win * 0.34 : win;
    const stagger = n > 1 ? (win - fade) / (n - 1) : 0;
    return smoothstep(T_SLICE_IN_START + i * stagger, T_SLICE_IN_START + i * stagger + fade, t);
  };

  /** 第 i 条线「被搬到面上」的进度（幕 1，按刀次错峰） */
  const liftOf = (i: number, t: number): number => {
    const n = sliceYs.length;
    const win = T_LIFT_END - T_LIFT_START;
    const span = n > 1 ? win * 0.42 : win;
    const stagger = n > 1 ? (win - span) / (n - 1) : 0;
    return smoothstep(T_LIFT_START + i * stagger, T_LIFT_START + i * stagger + span, t);
  };

  const render = (t: number): void => {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const box = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(box.width));
    const hgt = Math.max(1, Math.round(box.height));
    if (w < 8 || hgt < 8) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(hgt * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(hgt * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, hgt);

    const accent =
      getComputedStyle(canvas).getPropertyValue('--bm-accent').trim() || '#1c6fc4';

    // ── 投影 ──
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);

    const project = (x: number, y: number, z: number): { sx: number; sy: number; near: number } => {
      const rx = x * cy - y * sy;
      const ry = x * sy + y * cy;
      return { sx: rx, sy: ry * sp - z * cp, near: -ry * cp + z * sp };
    };

    // 自动取景：按当前视角下的包围盒居中铺满
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const corner of FRAME_POINTS) {
      const p = project(corner[0], corner[1], corner[2]);
      if (p.sx < minX) minX = p.sx;
      if (p.sx > maxX) maxX = p.sx;
      if (p.sy < minY) minY = p.sy;
      if (p.sy > maxY) maxY = p.sy;
    }
    const PAD = 0.34;
    const k = Math.min(w / (maxX - minX + PAD * 2), hgt / (maxY - minY + PAD * 2));
    const ox = w / 2 - ((minX + maxX) / 2) * k;
    const oy = hgt / 2 - ((minY + maxY) / 2) * k;

    const px = (x: number, y: number, z: number): Pt => {
      const p = project(x, y, z);
      return [p.sx * k + ox, p.sy * k + oy];
    };

    const faceOf = (
      corners: ReadonlyArray<readonly [number, number, number]>,
      alpha: number,
      glow = 0,
      dashed = false,
    ): Face => {
      const pts: Pt[] = [];
      let nearSum = 0;
      for (const corner of corners) {
        pts.push(px(corner[0], corner[1], corner[2]));
        nearSum += project(corner[0], corner[1], corner[2]).near;
      }
      return { pts, near: nearSum / corners.length, alpha, glow, dashed };
    };

    // ── 阶段量（每帧算一次，循环里直接查表）──
    const surfaceIn = 0.22 + 0.78 * smoothstep(0, T_SURFACE_IN_END, t);
    const faceIn = smoothstep(T_FACE_IN_START, T_FACE_IN_END, t);
    const focusCurve = smoothstep(T_S2, T_S2 + 0.09, t);
    const curveP = smoothstep(T_CURVE_START, T_CURVE_END, t);
    const dotP = smoothstep(T_LIFT_END, T_LIFT_END + 0.02, t);

    const n = sliceYs.length;
    const sliceInVals: number[] = [];
    const liftVals: number[] = [];
    for (let s = 0; s < n; s += 1) {
      sliceInVals.push(sliceInOf(s, t));
      liftVals.push(liftOf(s, t));
    }

    // ── 面片：曲面 + 切片平面 + 立面板，统一按深度排序 ──
    const faces: Face[] = [];

    if (surfaceIn > 0.004) {
      for (let i = 0; i < GRID_N; i += 1) {
        for (let j = 0; j < GRID_N; j += 1) {
          const x0 = -SPAN + i * STEP;
          const x1 = x0 + STEP;
          const y0 = -SPAN + j * STEP;
          const y1 = y0 + STEP;
          const z00 = heightAt(i, j) * Z_SCALE;
          const z10 = heightAt(i + 1, j) * Z_SCALE;
          const z11 = heightAt(i + 1, j + 1) * Z_SCALE;
          const z01 = heightAt(i, j + 1) * Z_SCALE;

          // 切过的地方把曲面染深：这条带子就是「这一刀切在哪儿」
          const ym = (y0 + y1) / 2;
          let glow = 0;
          for (let s = 0; s < n; s += 1) {
            const vis = sliceInVals[s] as number;
            if (vis < 0.02) continue;
            const d = ym - (sliceYs[s] as number);
            const g = vis * Math.exp(-(d * d) / (2 * 0.055 * 0.055));
            if (g > glow) glow = g;
          }

          const hAvg = (z00 + z10 + z11 + z01) / (4 * Z_SCALE);
          const alpha =
            Math.min(0.92, (0.055 + 0.4 * hAvg) * surfaceIn * (1 + glow * 1.7)) *
            (1 - 0.3 * focusCurve);
          faces.push(
            faceOf(
              [
                [x0, y0, z00],
                [x1, y0, z10],
                [x1, y1, z11],
                [x0, y1, z01],
              ],
              alpha,
              glow,
            ),
          );
        }
      }
    }

    // 切片平面 y = y_i：曲线被拉走之后就淡出
    for (let s = 0; s < n; s += 1) {
      const y = sliceYs[s] as number;
      const vis = (sliceInVals[s] as number) * (1 - smoothstep(0, 0.55, liftVals[s] as number));
      if (vis < 0.01) continue;
      const top = (slicePeakZ[s] as number) * 1.06 + 0.08;
      faces.push(
        faceOf(
          [
            [-SPAN, y, 0],
            [SPAN, y, 0],
            [SPAN, y, top],
            [-SPAN, y, top],
          ],
          0,
          Math.min(1, 5 / n) * vis,
          true,
        ),
      );
    }

    // 立面板：平行于 yOz，在 x 轴负半轴
    if (faceIn > 0.004) {
      faces.push(
        faceOf(
          [
            [X_FACE, -Y_WALL, 0],
            [X_FACE, Y_WALL, 0],
            [X_FACE, Y_WALL, FACE_TOP],
            [X_FACE, -Y_WALL, FACE_TOP],
          ],
          0.05 * faceIn,
          0,
          true,
        ),
      );
    }

    faces.sort((a, b) => a.near - b.near);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const face of faces) {
      const first = face.pts[0] as Pt;
      ctx.beginPath();
      ctx.moveTo(first[0], first[1]);
      for (let m = 1; m < face.pts.length; m += 1) {
        const pt = face.pts[m] as Pt;
        ctx.lineTo(pt[0], pt[1]);
      }
      ctx.closePath();
      ctx.globalAlpha = Math.min(1, face.alpha);
      ctx.fillStyle = accent;
      ctx.fill();
      // 同色描边只用来消掉相邻四边形之间的抗锯齿白缝：
      // 压到填充的三成，否则 26×26 的网格会织成一块布
      // 虚线面（切片平面、立面板）单独给一档：填充很淡，轮廓才读得出来
      ctx.globalAlpha = face.dashed
        ? Math.min(1, face.glow > 0 ? 0.46 * face.glow : face.alpha * 4)
        : Math.min(1, face.alpha * 0.28);
      ctx.strokeStyle = accent;
      ctx.lineWidth = face.dashed ? 1 : 0.6;
      if (face.dashed) ctx.setLineDash([4, 4]);
      ctx.stroke();
      if (face.dashed) ctx.setLineDash([]);
    }
    ctx.globalAlpha = 1;

    // ── 坐标轴：原点钉在前方的角，三条轴都从这儿出发 ──
    const axisAlpha = 0.5 * surfaceIn;
    if (axisAlpha > 0.005) {
      const ax = -SPAN * 1.04;
      const ay = Y_WALL + 0.04;
      const origin = px(ax, ay, 0);
      const axes: Array<[Pt, string]> = [
        [px(SPAN * 1.12, ay, 0), 'x'],
        [px(ax, -Y_WALL, 0), 'y'],
        [px(ax, ay, Z_SCALE * 1.1), 'f'],
      ];
      ctx.globalAlpha = axisAlpha;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.1;
      for (const [to] of axes) {
        ctx.beginPath();
        ctx.moveTo(origin[0], origin[1]);
        ctx.lineTo(to[0], to[1]);
        ctx.stroke();
      }
      // 标签压在曲面上也要读得出来：先描一圈白，再填深色
      ctx.globalAlpha = 1;
      ctx.font = '600 12px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fillStyle = accent;
      for (const [to, label] of axes) {
        const dx = label === 'x' ? 11 : -11;
        ctx.strokeText(label, to[0] + dx, to[1] + 2);
        ctx.fillText(label, to[0] + dx, to[1] + 2);
      }
    }

    // ── 立面板的基线（z = 0 沿 y）──
    if (faceIn > 0.004) {
      const a = px(X_FACE, -Y_WALL, 0);
      const b = px(X_FACE, Y_WALL, 0);
      ctx.globalAlpha = 0.45 * faceIn;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }

    // ── 截面曲线 → 面上的线 ──
    const CURVE_N = 40;
    for (let s = 0; s < n; s += 1) {
      const appear = sliceInVals[s] as number;
      if (appear < 0.005) continue;
      const e = liftVals[s] as number;
      const y0 = sliceYs[s] as number;
      const lineTop = sliceLineZ[s] as number;
      // 抽取途中把曲线抬起来：从曲面上「揭」下来，而不是穿过去
      const bulge = Math.sin(Math.PI * e) * 1.15;

      // 曲线下的面积（只在还没被拉走时可见）
      const areaAlpha = appear * (1 - smoothstep(0, 0.3, e)) * 0.17;
      if (areaAlpha > 0.004) {
        const base0 = px(-SPAN, y0, 0);
        ctx.beginPath();
        ctx.moveTo(base0[0], base0[1]);
        for (let m = 0; m <= CURVE_N; m += 1) {
          const x = -SPAN + (2 * SPAN * m) / CURVE_N;
          const z = (jointDensity(x, y0) / JOINT_MAX) * Z_SCALE;
          const pt = px(x, y0, z);
          ctx.lineTo(pt[0], pt[1]);
        }
        const base1 = px(SPAN, y0, 0);
        ctx.lineTo(base1[0], base1[1]);
        ctx.closePath();
        ctx.globalAlpha = areaAlpha;
        ctx.fillStyle = accent;
        ctx.fill();
      }

      // 曲线 → 线段：每个点从曲面上的位置插值到面上的等距竖线
      ctx.beginPath();
      for (let m = 0; m <= CURVE_N; m += 1) {
        const p = m / CURVE_N;
        const x = -SPAN + 2 * SPAN * p;
        const z = (jointDensity(x, y0) / JOINT_MAX) * Z_SCALE;
        const cx = x + (X_FACE - x) * e;
        const cz = z + (lineTop * p - z) * e + bulge * Math.sin(Math.PI * p);
        const pt = px(cx, y0, cz);
        if (m === 0) ctx.moveTo(pt[0], pt[1]);
        else ctx.lineTo(pt[0], pt[1]);
      }
      // 第三幕把线让出去：这一屏要看的是曲线本身
      ctx.globalAlpha = appear * (1 - 0.55 * curveP);
      ctx.strokeStyle = accent;
      ctx.lineWidth = (n <= 5 ? 2 : 1.6) + 0.5 * e;
      ctx.stroke();
    }

    // ── 线的顶点：曲线就是从这些点中间穿过去的 ──
    if (dotP > 0.004) {
      ctx.globalAlpha = dotP * (1 - 0.35 * curveP);
      ctx.fillStyle = accent;
      for (let s = 0; s < n; s += 1) {
        const pt = px(X_FACE, sliceYs[s] as number, sliceLineZ[s] as number);
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ── 第三幕：曲线直接从第一个顶点长到最后一个（不画折线）──
    if (curveP > 0.002) {
      const yEnd = -Y_WALL + 2 * Y_WALL * curveP;
      const steps = Math.max(2, Math.round(150 * Math.max(0.03, curveP)));

      const base0 = px(X_FACE, -Y_WALL, 0);
      ctx.beginPath();
      ctx.moveTo(base0[0], base0[1]);
      for (let m = 0; m <= steps; m += 1) {
        const y = -Y_WALL + ((yEnd + Y_WALL) * m) / steps;
        const pt = px(X_FACE, y, marginalY(y) * K_AREA);
        ctx.lineTo(pt[0], pt[1]);
      }
      const base1 = px(X_FACE, yEnd, 0);
      ctx.lineTo(base1[0], base1[1]);
      ctx.closePath();
      ctx.globalAlpha = 0.13 * curveP;
      ctx.fillStyle = accent;
      ctx.fill();

      ctx.beginPath();
      for (let m = 0; m <= steps; m += 1) {
        const y = -Y_WALL + ((yEnd + Y_WALL) * m) / steps;
        const pt = px(X_FACE, y, marginalY(y) * K_AREA);
        if (m === 0) ctx.moveTo(pt[0], pt[1]);
        else ctx.lineTo(pt[0], pt[1]);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
  };

  /** 面板读数行：数值与线长同源（都是 sliceArea），改刀数时整排重建 */
  const buildRows = (): void => {
    const list = listEl;
    if (!list) {
      rows = [];
      return;
    }
    list.replaceChildren();
    rows = sliceYs.map((y, i) => {
      const row = h('div', { class: 'marg__row' });
      const head = h('div', { class: 'marg__row-head' });
      const key = h('span', { class: 'marg__row-y' });
      key.textContent = `y = ${y.toFixed(2).replace('-', '−')}`;
      const value = h('span', { class: 'marg__row-v' });
      value.textContent = (sliceAreas[i] as number).toFixed(3);
      head.append(key, value);

      const bar = h('div', { class: 'marg__bar' });
      const fill = h('i');
      const ratio = (sliceAreas[i] as number) / MARGINAL_MAX;
      fill.style.width = `${(ratio * 100).toFixed(1)}%`;
      bar.append(fill);

      row.append(head, bar);
      list.append(row);
      return row;
    });
  };

  const captionFor = (t: number): string => {
    if (t <= T_S1 + 1e-9) {
      return '联合密度是一座曲面。在 $y$ 上等距切几刀，取下几片截面 —— 每片的面积都不一样。';
    }
    if (t <= T_S2 + 1e-9) {
      return '每片的面积是 $\\int f_{X,Y}(x,y_i)\\,\\mathrm{d}x=f_Y(y_i)$，把曲线拉成等长的线立在左侧，长度就代表这个面积。';
    }
    return '这些线的顶点连成一条曲线 —— 这就是边缘密度 $f_Y(y)$：联合分布里「只管 $y$」时的答案。';
  };

  return {
    segments: SEGMENTS,
    keyframes: KEYFRAMES,
    intro: INTRO,
    // 停在「几刀都切好、切片都高亮」的那一刻，让人先看清切片本身
    pauseAt: [T_S1],

    mountFigure(host: HTMLElement): () => void {
      const wrap = h('div', { class: 'marg__canvas-wrap' });
      canvas = h('canvas', {
        class: 'marg__canvas',
        'aria-label': '二维联合密度曲面、切片与边缘分布曲线，可拖动旋转',
      });
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('tabindex', '0');
      wrap.append(canvas);
      host.append(wrap);

      // ── 拖拽旋转 ──
      let dragging = false;
      let lastX = 0;
      let lastY = 0;

      canvas.addEventListener('pointerdown', (event) => {
        dragging = true;
        lastX = event.clientX;
        lastY = event.clientY;
        canvas?.setPointerCapture(event.pointerId);
        if (canvas) canvas.style.cursor = 'grabbing';
      });
      canvas.addEventListener('pointermove', (event) => {
        if (!dragging) return;
        // 抓着物体拖的手感：向右拖 = 场景向右转，向上拖 = 把物体立起来
        yaw -= (event.clientX - lastX) * 0.008;
        pitch = Math.min(PITCH_MAX, Math.max(PITCH_MIN, pitch + (event.clientY - lastY) * 0.006));
        lastX = event.clientX;
        lastY = event.clientY;
        render(lastT);
      });
      const endDrag = (): void => {
        dragging = false;
        if (canvas) canvas.style.cursor = 'grab';
      };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);

      // 转乱了一键回到默认视角（没有这个，用户只能靠反向拖回去）
      canvas.addEventListener('dblclick', () => {
        yaw = YAW0;
        pitch = PITCH0;
        render(lastT);
      });

      // ── 键盘也能转（canvas 不可聚焦时方向键本来落不到它身上）──
      canvas.addEventListener('keydown', (event) => {
        const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
        if (!keys.includes(event.key)) return;
        event.preventDefault();
        if (event.key === 'ArrowLeft') yaw += 0.08;
        if (event.key === 'ArrowRight') yaw -= 0.08;
        if (event.key === 'ArrowUp') pitch = Math.max(PITCH_MIN, pitch - 0.06);
        if (event.key === 'ArrowDown') pitch = Math.min(PITCH_MAX, pitch + 0.06);
        render(lastT);
      });

      resizeObs = new ResizeObserver(() => render(lastT));
      resizeObs.observe(wrap);
      render(lastT);

      return () => {
        resizeObs?.disconnect();
        resizeObs = null;
        canvas = null;
      };
    },

    mountPanel(host: HTMLElement, ctx: VizContext): void {
      ctx.setPanelColumns(1);
      panelEl = h('div', { class: 'marg__panel' });
      panelEl.setAttribute('aria-live', 'polite');

      const panelTitle = '切片面积 $f_Y(y_i)$';
      const panelHint = '线长 $\\propto$ 面积；拖动图可以旋转视角，方向键也行。';

      const title = h('p', { class: 'marg__panel-title' });
      title.innerHTML = renderMathText(panelTitle);

      // ── 切片数：图形、读数、动画错峰都读它 ──
      const ctl = h('div', { class: 'marg__slice-ctl' });
      const label = h('label', { class: 'marg__slice-label', for: 'marg-slices' });
      label.textContent = '切片数';
      const range = h('input', {
        class: 'marg__slice-range',
        id: 'marg-slices',
        type: 'range',
        min: SLICE_MIN,
        max: SLICE_MAX,
        step: 1,
        value: sliceYs.length,
      });
      const out = h('output', { class: 'marg__slice-out', for: 'marg-slices' });
      out.textContent = String(sliceYs.length);
      ctl.append(label, range, out);

      listEl = h('div', { class: 'marg__list' });
      buildRows();

      const hint = h('p', { class: 'marg__hint' });
      hint.innerHTML = renderMathText(panelHint);

      range.addEventListener('input', () => {
        const next = Number(range.value);
        rebuildSlices(next);
        buildRows();
        out.textContent = String(next);
        // 改了刀数就得看得见：进度没到第一幕末尾时先把进度推过去
        if (ctx.progress < T_S1) ctx.setProgress(T_S1);
        else ctx.setProgress(ctx.progress);
      });

      panelEl.append(title, ctl, listEl, hint);
      host.append(panelEl);

      // KaTeX 是按需异步加载的：到货后补渲染一次，面板文案才会变漂亮
      void preloadMath().then(() => {
        title.innerHTML = renderMathText(panelTitle);
        hint.innerHTML = renderMathText(panelHint);
      });
    },

    update(t: number): void {
      lastT = t;
      render(t);

      if (panelEl) {
        for (let i = 0; i < rows.length; i += 1) {
          const lift = liftOf(i, t);
          // 只在「这一条正在被搬走」的时候点亮：全部常亮反而不带信息
          (rows[i] as HTMLElement).classList.toggle('is-active', lift > 0.02 && lift < 0.98);
        }
      }
    },

    caption: captionFor,
  };
}
