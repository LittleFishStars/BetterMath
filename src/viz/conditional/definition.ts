/**
 * 条件分布
 *
 * 这一页**没有时间轴**（segments 传空数组）：它讲的是一次对照实验，
 * 读者要自己拖动切片、旋转视角，播放/暂停在这里只会碍事。
 *
 * 三栏对应三次「看一眼」：
 *   ① 三维联合密度 —— 拖动旋转视角，滑杆选 y = y₀
 *   ② 切片 y = y₀ —— 单独看那一刀，曲线下面积是 f_Y(y₀)（一般 ≠ 1）
 *   ③ 归一化 —— 除以 f_Y(y₀)，面积正好变成 1，这就是 f_{X|Y}
 *
 * 3D 用 Canvas 2D 手写投影而不是 Three.js：
 * 曲面是 31×31 的网格，拖拽时每帧要重绘上千个四边形，Canvas 绰绰有余；
 * 引 Three.js 只会给主包多背 300 KB。第二、三栏是静态曲线，用 SVG。
 */
import { el, h } from '../svg';
import { preloadMath, renderMathBlock, renderMathText } from '../math-text';
import type { VizContext, VizPart } from '../types';
import {
  CONDITIONAL_MAX,
  JOINT_MAX,
  SPAN,
  conditionalX,
  jointDensity,
  marginalY,
  samplePath,
  sliceArea,
} from './math';

/** 曲面网格数（每边格数，顶点数是 N+1） */
const GRID_N = 30;

/** 高度方向的夸张系数：把 0..1 的归一化密度拉到有立体感的高度 */
const Z_SCALE = 4;

/** 视角初值：略斜、略俯，能同时看到两个底面方向 */
const YAW0 = -1.1;
const PITCH0 = 0.55;
const PITCH_MIN = 0.18;
const PITCH_MAX = 1.32;

/** 滑杆的 y₀ 取值范围（再往外边缘密度太小，视觉上没信息） */
const A_MIN = -2.6;
const A_MAX = 2.6;

/** 投影视野：固定盒子，换视角时缩放不跳 */
const VIEW_W = 9.6;
const VIEW_H = 4.6;

interface Projected {
  sx: number;
  sy: number;
  depth: number;
}

export function createConditionalViz(): VizPart {
  /** 切片位置 y = y₀。不从 0 起：y₀=0 时面积正好接近 1，看不出归一化的作用 */
  let sliceY = 1.2;
  /** 视角 */
  let yaw = YAW0;
  let pitch = PITCH0;

  let canvas: HTMLCanvasElement | null = null;
  type Plot = { svg: SVGSVGElement; area: SVGPathElement; curve: SVGPathElement };
  let slicePlot: Plot | null = null;
  let normPlot: Plot | null = null;
  let slider: HTMLInputElement | null = null;
  let areaOut: HTMLElement | null = null;
  let marginalOut: HTMLElement | null = null;
  let resizeObs: ResizeObserver | null = null;

  // ── 曲面预采样：只有在初始化时算一次，跟 y₀ 无关 ──
  const verts: number[] = []; // (N+1)^2 个归一化高度，行优先
  const step = (2 * SPAN) / GRID_N;
  for (let i = 0; i <= GRID_N; i += 1) {
    for (let j = 0; j <= GRID_N; j += 1) {
      verts.push(jointDensity(-SPAN + i * step, -SPAN + j * step) / JOINT_MAX);
    }
  }
  const vertAt = (i: number, j: number): number => verts[i * (GRID_N + 1) + j] as number;

  /** 当前 y₀ 处，曲面沿 x 的最高点（归一化），切片平面画到这么高 */
  const sliceTop = (at: number): number => {
    let top = 0;
    for (let i = 0; i <= GRID_N; i += 1) {
      top = Math.max(top, jointDensity(-SPAN + i * step, at) / JOINT_MAX);
    }
    return top;
  };

  // ── 3D 投影 ──
  const project = (x: number, y: number, z: number): Projected => {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const rx = x * cy - y * sy;
    const ry = x * sy + y * cy;
    return { sx: rx, sy: ry * sp - z * cp, depth: ry * cp + z * sp };
  };

  /** 世界坐标 → 画布像素（按固定视野盒缩放） */
  let kScale = 1;
  let originX = 0;
  let originY = 0;
  const toPx = (p: Projected): [number, number] => [p.sx * kScale + originX, p.sy * kScale + originY];

  const draw3d = (): void => {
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

    kScale = Math.min(w / VIEW_W, hgt / VIEW_H);
    originX = w / 2;
    originY = hgt / 2 + kScale * 0.9;

    const accent = getComputedStyle(canvas).getPropertyValue('--bm-accent').trim() || '#1c6fc4';

    // 曲面：把两层循环的四边形投影出来，按相机深度从远到近画
    type Quad = { pts: Array<[number, number]>; h: number; depth: number };
    const quads: Quad[] = [];
    for (let i = 0; i < GRID_N; i += 1) {
      for (let j = 0; j < GRID_N; j += 1) {
        const x0 = -SPAN + i * step;
        const x1 = x0 + step;
        const y0 = -SPAN + j * step;
        const y1 = y0 + step;
        const z00 = vertAt(i, j) * Z_SCALE;
        const z10 = vertAt(i + 1, j) * Z_SCALE;
        const z11 = vertAt(i + 1, j + 1) * Z_SCALE;
        const z01 = vertAt(i, j + 1) * Z_SCALE;

        const p00 = project(x0, y0, z00);
        const p10 = project(x1, y0, z10);
        const p11 = project(x1, y1, z11);
        const p01 = project(x0, y1, z01);

        quads.push({
          pts: [toPx(p00), toPx(p10), toPx(p11), toPx(p01)],
          h: (z00 + z10 + z11 + z01) / (4 * Z_SCALE),
          depth: (p00.depth + p10.depth + p11.depth + p01.depth) / 4,
        });
      }
    }
    quads.sort((p, q) => q.depth - p.depth);

    for (const quad of quads) {
      ctx.beginPath();
      ctx.moveTo(quad.pts[0][0], quad.pts[0][1]);
      for (let n = 1; n < quad.pts.length; n += 1) ctx.lineTo(quad.pts[n][0], quad.pts[n][1]);
      ctx.closePath();

      // 高度映射成蓝色深浅：尾部几乎透明，峰顶实心
      const alpha = 0.07 + 0.46 * quad.h;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = accent;
      ctx.fill();
      // 同色描边只用来消掉相邻四边形之间的抗锯齿白缝：
      // 压到填充的三成，否则 30×30 的网格会织成一块布
      ctx.globalAlpha = alpha * 0.3;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // ── 切片平面 y = y₀：垂直于 y 轴，沿 x 展开 ──
    const top = sliceTop(sliceY) * Z_SCALE;
    const c0 = toPx(project(-SPAN, sliceY, 0));
    const c1 = toPx(project(SPAN, sliceY, 0));
    const c2 = toPx(project(SPAN, sliceY, top));
    const c3 = toPx(project(-SPAN, sliceY, top));

    ctx.beginPath();
    ctx.moveTo(c0[0], c0[1]);
    ctx.lineTo(c1[0], c1[1]);
    ctx.lineTo(c2[0], c2[1]);
    ctx.lineTo(c3[0], c3[1]);
    ctx.closePath();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // 切片与曲面的交线：那一刀的形状
    ctx.beginPath();
    for (let i = 0; i <= GRID_N; i += 1) {
      const x = -SPAN + i * step;
      const point = toPx(project(x, sliceY, (jointDensity(x, sliceY) / JOINT_MAX) * Z_SCALE));
      if (i === 0) ctx.moveTo(point[0], point[1]);
      else ctx.lineTo(point[0], point[1]);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.stroke();

    // ── 坐标轴 ──
    // 原点钉在前方那个角（初始视角的近角）：三条轴都从这里出发、跟着曲面一起转，
    // 标签一律画在远端。早先是按「当前最近角」动态选原点，转到某个角度会突然换角 ——
    // 看上去就是坐标轴自己跳了一下。
    const ox = -SPAN * 1.05;
    const oy = SPAN * 1.05;
    const axes: Array<[Projected, Projected, string]> = [
      [project(ox, oy, 0), project(-ox, oy, 0), 'x'],
      [project(ox, oy, 0), project(ox, -oy, 0), 'y'],
      [project(ox, oy, 0), project(ox, oy, Z_SCALE * 1.05), 'f'],
    ];
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.1;
    for (const [from, to] of axes) {
      const p0 = toPx(from);
      const p1 = toPx(to);
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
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
    for (const [, to, label] of axes) {
      const p = toPx(to);
      const px = label === 'x' ? p[0] + 10 : p[0] - 10;
      const py = p[1] + 2;
      ctx.strokeText(label, px, py);
      ctx.fillText(label, px, py);
    }
  };

  // ── 第二、三栏的曲线 ──
  const PLOT_W = 300;
  const PLOT_H = 178;
  const PLOT_PAD = { left: 26, right: 12, top: 16, bottom: 26 };

  const buildPlot = (label: string): { svg: SVGSVGElement; area: SVGPathElement; curve: SVGPathElement } => {
    const svg = el('svg', {
      class: 'cond__plot',
      viewBox: `0 0 ${PLOT_W} ${PLOT_H}`,
      role: 'img',
      'aria-label': label,
    });
    const axis = el('line', {
      x1: PLOT_PAD.left,
      y1: PLOT_H - PLOT_PAD.bottom,
      x2: PLOT_W - PLOT_PAD.right,
      y2: PLOT_H - PLOT_PAD.bottom,
      class: 'viz__axis',
    });
    const area = el('path', { class: 'cond__area' });
    const curve = el('path', { class: 'cond__curve' });
    const yLabel = el('text', {
      x: PLOT_PAD.left - 6,
      y: PLOT_PAD.top + 6,
      class: 'viz__tick-label',
      'text-anchor': 'end',
    });
    yLabel.textContent = '';
    const xLabel = el('text', {
      x: PLOT_W - PLOT_PAD.right,
      y: PLOT_H - PLOT_PAD.bottom + 18,
      class: 'viz__axis-label',
      'text-anchor': 'end',
    });
    xLabel.textContent = 'x';
    svg.append(axis, area, curve, yLabel, xLabel);
    return { svg, area, curve };
  };

  const drawCurve = (
    target: { area: SVGPathElement; curve: SVGPathElement },
    fn: (x: number) => number,
    yMax: number,
  ): void => {
    const xTo = (x: number): number =>
      PLOT_PAD.left + ((x + SPAN) / (2 * SPAN)) * (PLOT_W - PLOT_PAD.left - PLOT_PAD.right);
    const yTo = (v: number): number =>
      PLOT_H - PLOT_PAD.bottom - (v / yMax) * (PLOT_H - PLOT_PAD.top - PLOT_PAD.bottom);

    const points = samplePath(-SPAN, SPAN, 160, fn);
    const line = points
      .map(([x, v], index) => `${index === 0 ? 'M' : 'L'}${xTo(x).toFixed(1)},${yTo(v).toFixed(1)}`)
      .join(' ');

    const base = (PLOT_H - PLOT_PAD.bottom).toFixed(1);
    target.curve.setAttribute('d', line);
    target.area.setAttribute('d', `${line} L${xTo(SPAN).toFixed(1)},${base} L${xTo(-SPAN).toFixed(1)},${base} Z`);
  };

  // ── 统一刷新 ──
  const refresh = (): void => {
    draw3d();

    if (slicePlot) drawCurve(slicePlot, (x) => jointDensity(x, sliceY), JOINT_MAX * 1.06);
    if (normPlot) drawCurve(normPlot, (x) => conditionalX(x, sliceY), CONDITIONAL_MAX * 1.06);

    if (areaOut) areaOut.textContent = `曲线下面积 ≈ ${sliceArea(sliceY).toFixed(3)}`;
    if (marginalOut) {
      marginalOut.textContent = `f_Y(y₀) ≈ ${marginalY(sliceY).toFixed(3)}，除以它后面积 = 1`;
    }
  };

  return {
    // 空数组 = 没有时间轴：外壳不建进度条，只在挂载后渲染一次
    segments: [],
    keyframes: [],

    mountFigure(host: HTMLElement, _ctx: VizContext): () => void {
      const root = h('div', { class: 'cond cond--formulas-off' });

      // ── ① 三维联合密度 ──
      const col1 = h('section', { class: 'cond__col' });
      const canvasWrap = h('div', { class: 'cond__canvas-wrap' });
      canvas = h('canvas', { class: 'cond__canvas', 'aria-label': '二维联合密度曲面的立体图' });
      canvas.setAttribute('role', 'img');
      canvasWrap.append(canvas);

      const control = h('div', { class: 'cond__control' });
      const sliderLabel = h('label', { class: 'cond__control-label' });
      sliderLabel.setAttribute('for', 'cond-y0');
      sliderLabel.textContent = '切片 y = y₀';
      slider = h('input', {
        class: 'cond__range',
        id: 'cond-y0',
        type: 'range',
        min: String(A_MIN),
        max: String(A_MAX),
        step: '0.02',
        value: String(sliceY),
      });
      const aOut = h('output', { class: 'cond__a-value' });
      aOut.setAttribute('for', 'cond-y0');
      aOut.textContent = sliceY.toFixed(2);
      slider.addEventListener('input', () => {
        sliceY = Number(slider?.value ?? 0);
        aOut.textContent = sliceY.toFixed(2);
        refresh();
      });

      // 圆点拖拽 = 旋转视角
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
        draw3d();
      });
      const endDrag = (): void => {
        dragging = false;
        if (canvas) canvas.style.cursor = 'grab';
      };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);

      // 键盘可调视角（无障碍：canvas 不可聚焦，给图一个 tabindex）
      canvas.setAttribute('tabindex', '0');
      canvas.addEventListener('keydown', (event) => {
        const handled = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key);
        if (!handled) return;
        event.preventDefault();
        if (event.key === 'ArrowLeft') yaw += 0.08;
        if (event.key === 'ArrowRight') yaw -= 0.08;
        if (event.key === 'ArrowUp') pitch = Math.max(PITCH_MIN, pitch - 0.06);
        if (event.key === 'ArrowDown') pitch = Math.min(PITCH_MAX, pitch + 0.06);
        draw3d();
      });

      control.append(sliderLabel, slider, aOut);
      col1.append(canvasWrap, control);

      // ── ② 切片 ──
      const col2 = h('section', { class: 'cond__col' });
      slicePlot = buildPlot('切片 y = y₀ 处的截面曲线');
      areaOut = h('div', { class: 'cond__readout' });
      col2.append(slicePlot.svg, areaOut);

      // ── ③ 归一化 ──
      const col3 = h('section', { class: 'cond__col' });
      normPlot = buildPlot('归一化后的条件密度曲线');
      marginalOut = h('div', { class: 'cond__readout' });
      col3.append(normPlot.svg, marginalOut);

      // ── 每栏下方的公式与推导 ──
      const metas: Array<[HTMLElement, string, string, string]> = [
        [
          col1,
          '① 联合密度',
          '\\iint_{\\mathbb{R}^{2}} f_{X,Y}(x,y)\\,\\mathrm{d}x\\,\\mathrm{d}y=1',
          '曲面高度就是 $f_{X,Y}(x,y)$。沿任意一条线切一刀，取下的截面面积一般都不等于 1。',
        ],
        [
          col2,
          '② 取切片',
          'g(x)=f_{X,Y}(x,y_0)',
          '这一刀只沿 $x$ 展开，面积是边缘密度 $f_{Y}(y_0)=\\int_{-\\infty}^{\\infty} f_{X,Y}(x,y_0)\\,\\mathrm{d}x$。',
        ],
        [
          col3,
          '③ 归一化',
          'f_{X\\mid Y}(x\\mid y_0)=\\frac{f_{X,Y}(x,y_0)}{f_{Y}(y_0)}',
          '除以这个面积，$\\int f_{X\\mid Y}(x\\mid y_0)\\,\\mathrm{d}x=1$ —— 这才是条件密度。',
        ],
      ];

      // KaTeX 是按需异步加载的，挂载这一刻通常还没到 —— 先把原文塞进去，
      // 到货后再统一重渲染（外壳只负责 intro / caption，这里的公式归我们自己管）
      const pendingFormula: Array<{ node: HTMLElement; tex: string }> = [];
      const pendingNote: Array<{ node: HTMLElement; text: string }> = [];

      for (const [col, label, tex, note] of metas) {
        const meta = h('div', { class: 'cond__meta' });
        const title = h('p', { class: 'cond__label' });
        title.textContent = label;
        const formula = h('div', { class: 'cond__formula' });
        formula.innerHTML = renderMathBlock(tex);
        const noteEl = h('p', { class: 'cond__note' });
        noteEl.innerHTML = renderMathText(note);
        meta.append(title, formula, noteEl);
        col.append(meta);
        pendingFormula.push({ node: formula, tex });
        pendingNote.push({ node: noteEl, text: note });
      }

      // ── 窄屏的「展开/收起推导」 ──
      const toggle = h('button', { class: 'cond__toggle', type: 'button' });
      toggle.setAttribute('aria-expanded', 'false');
      toggle.textContent = '显示推导';
      toggle.addEventListener('click', () => {
        const open = root.classList.toggle('cond--formulas-off');
        toggle.textContent = open ? '显示推导' : '收起推导';
        toggle.setAttribute('aria-expanded', String(!open));
      });

      const intro = h('p', { class: 'cond__intro' });
      const introText =
        '把联合密度 $f_{X,Y}$ 想成一张有高度的曲面：沿 $y=y_0$ 切一刀，取下来的那片曲线面积一般不等于 1，' +
        '除以这个面积，它才成为条件密度。画面里的曲面只是用一支二维高斯示意，下面的推导对任何联合密度都成立。';
      intro.innerHTML = renderMathText(introText);

      const grid = h('div', { class: 'cond__grid' });
      grid.append(col1, col2, col3);
      root.append(intro, grid, toggle);
      host.append(root);

      // 画布尺寸跟着容器走（面板栏数变化、窗口缩放都要重画）
      resizeObs = new ResizeObserver(() => {
        draw3d();
      });
      resizeObs.observe(canvasWrap);

      // 公式到货后补渲染（只有一次，之后不再重排）
      void preloadMath().then(() => {
        intro.innerHTML = renderMathText(introText);
        for (const item of pendingFormula) item.node.innerHTML = renderMathBlock(item.tex);
        for (const item of pendingNote) item.node.innerHTML = renderMathText(item.text);
      });

      refresh();

      return () => {
        resizeObs?.disconnect();
        resizeObs = null;
        canvas = null;
        slicePlot = null;
        normPlot = null;
        slider = null;
      };
    },

    mountPanel(_host: HTMLElement, ctx: VizContext): void {
      // 三栏自带控件与读数，不需要右侧面板栏：图占满整幅
      ctx.setPanelColumns(0);
    },

    update(): void {
      // 没有时间轴，状态变化全部由滑杆与拖拽驱动
    },

    caption(): string {
      return '拖动曲面换视角；拖滑杆选 y = y₀。第二栏的面积一般不等于 1，除以它才成为条件密度。';
    },
  };
}
