/**
 * 射影坐标与射影映射
 *
 * 第一节看单位正方形的网格被一张 3×3 矩阵连续拉成任意四边形；
 * 第二节拖四个像点：只要无三点共线，整张网格就被唯一确定。
 */
import { clamp01, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { badge, card, readout } from '../kit/panel';
import { Plot } from '../kit/plot';
import {
  applyHomography,
  blendMat,
  determinant,
  homographyFromQuad,
  IDENTITY,
  isGeneral,
  SQUARE,
  type Mat3,
  type Vec2,
} from './math';

const W = 440;
const H = 224;
const PAD = [22, 26, 30, 38] as const;
const TARGET_DOMAIN: readonly [number, number] = [-0.6, 2.6];
const TARGET_Y: readonly [number, number] = [-0.4, 2.0];
const TIMER = timing([2.4, 4.8, 3.2]);
const NAMES = ['A', 'B', 'C', 'D'];
const INITIAL: Vec2[] = [
  { x: 0, y: 0 },
  { x: 2, y: 0.1 },
  { x: 1.8, y: 1.6 },
  { x: -0.3, y: 1.2 },
];
const H1 = homographyFromQuad(INITIAL) ?? IDENTITY;

function gridLines(): { from: Vec2; to: Vec2 }[] {
  const out: { from: Vec2; to: Vec2 }[] = [];
  for (let i = 0; i <= 5; i += 1) {
    const c = i / 5;
    out.push({ from: { x: c, y: -0.2 }, to: { x: c, y: 1.2 } });
    out.push({ from: { x: -0.2, y: c }, to: { x: 1.2, y: c } });
  }
  return out;
}
const GRID = gridLines();

function drawGrid(plot: Plot, m: Mat3, alpha: number, color = 'var(--bm-chart-fill)'): void {
  for (const line of GRID) {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 10; i += 1) {
      const p = {
        x: line.from.x + ((line.to.x - line.from.x) * i) / 10,
        y: line.from.y + ((line.to.y - line.from.y) * i) / 10,
      };
      const q = applyHomography(m, p);
      if (q) pts.push([q.x, q.y]);
    }
    if (pts.length > 1) plot.curve(pts, { color, width: 1.4, opacity: 0.75 * alpha });
  }
}

function drawCorners(plot: Plot, points: readonly Vec2[], alpha: number, labels: boolean): void {
  points.forEach((p, i) => {
    plot.dot(p.x, p.y, {
      r: 6,
      fill: 'var(--bm-accent)',
      ...(labels ? { label: `${NAMES[i]}′` } : {}),
      labelAt: i % 2 === 0 ? 'top' : 'right',
      opacity: alpha,
    });
  });
}

function clientToWorld(plot: Plot, clientX: number, clientY: number): Vec2 {
  const rect = plot.svg.getBoundingClientRect();
  const px = ((clientX - rect.left) * plot.width) / (rect.width || 1);
  const py = ((clientY - rect.top) * plot.height) / (rect.height || 1);
  const [x0, x1] = plot.xRange;
  const [y0, y1] = plot.yRange;
  const left = PAD[3];
  const right = plot.width - PAD[1];
  const top = PAD[0];
  const bottom = plot.height - PAD[2];
  return {
    x: clamp01((px - left) / (right - left)) * (x1 - x0) + x0,
    y: clamp01((bottom - py) / (bottom - top)) * (y1 - y0) + y0,
  };
}

export function createViz() {
  let sourcePlot: Plot | null = null;
  let targetPlot: Plot | null = null;
  let timedRead: ReturnType<typeof readout> | null = null;

  function drawTimed(t: number): void {
    const src = sourcePlot;
    const dst = targetPlot;
    if (!src || !dst) return;
    const { index, local } = phaseOf(t, TIMER.ends);
    const p = index === 0 ? 0 : index === 1 ? smoothstep(0.05, 0.85, local) : 1;
    const m = blendMat(IDENTITY, H1, p);

    src.clear();
    src.axes({ grid: false, arrows: false, xTicks: 3, yTicks: 3 });
    drawGrid(src, IDENTITY, 1);
    SQUARE.forEach((v, i) =>
      src.dot(v.x, v.y, { r: 5, fill: 'var(--bm-chart-dot)', label: NAMES[i], labelAt: 'top' }),
    );

    dst.clear();
    dst.axes({ grid: false, arrows: false, xTicks: 4, yTicks: 3 });
    drawGrid(dst, m, 1, 'var(--bm-chart-line)');
    drawCorners(dst, INITIAL, p, index === 2);
    timedRead?.set(`det H = ${determinant(m).toFixed(3)}`);
  }

  // ── 第二节：拖四个像点 ──────────────────────────────────
  let liveSource: Plot | null = null;
  let liveTarget: Plot | null = null;
  let liveRead: ReturnType<typeof readout> | null = null;
  let liveBadge: HTMLElement | null = null;
  const quad: Vec2[] = INITIAL.map((p) => ({ ...p }));

  function drawLive(): void {
    const src = liveSource;
    const dst = liveTarget;
    if (!src || !dst) return;
    const m = homographyFromQuad(quad);
    const good = !!m && isGeneral(quad);

    src.clear();
    src.axes({ grid: false, arrows: false, xTicks: 3, yTicks: 3 });
    drawGrid(src, IDENTITY, 1);
    SQUARE.forEach((v, i) =>
      src.dot(v.x, v.y, { r: 5, fill: 'var(--bm-chart-dot)', label: NAMES[i], labelAt: 'top' }),
    );

    dst.clear();
    dst.axes({ grid: false, arrows: false, xTicks: 4, yTicks: 3 });
    if (m) drawGrid(dst, m, 1, 'var(--bm-chart-line)');
    drawCorners(dst, quad, 1, true);

    liveRead?.set(m ? `det H = ${determinant(m).toFixed(3)}` : '映射退化');
    if (liveBadge) {
      liveBadge.textContent = good ? '四点一般位置：映射唯一' : '三点共线：退化';
      liveBadge.className = good ? 'kit-badge kit-badge--accent' : 'kit-badge kit-badge--warm';
    }
  }

  function bindVertexDrag(plot: Plot): void {
    let dragging = -1;
    const pick = (clientX: number, clientY: number): number => {
      const rect = plot.svg.getBoundingClientRect();
      const px = ((clientX - rect.left) * plot.width) / (rect.width || 1);
      const py = ((clientY - rect.top) * plot.height) / (rect.height || 1);
      let best = -1;
      let dist = 26;
      quad.forEach((p, i) => {
        const d = Math.hypot(plot.sx(p.x) - px, plot.sy(p.y) - py);
        if (d < dist) {
          dist = d;
          best = i;
        }
      });
      return best;
    };
    plot.svg.addEventListener('pointerdown', (event) => {
      dragging = pick(event.clientX, event.clientY);
      if (dragging >= 0) plot.svg.setPointerCapture(event.pointerId);
    });
    plot.svg.addEventListener('pointermove', (event) => {
      if (dragging < 0) return;
      quad[dragging] = clientToWorld(plot, event.clientX, event.clientY);
      drawLive();
    });
    plot.svg.addEventListener('pointerup', (event) => {
      if (dragging >= 0) plot.svg.releasePointerCapture(event.pointerId);
      dragging = -1;
    });
    plot.svg.addEventListener('pointercancel', () => {
      dragging = -1;
    });
  }

  return lesson(
    {
      title: '一张矩阵拉动整张网格',
      intro: '把齐次点写成列向量，左乘 $3\\times3$ 矩阵 $H$ 就得到射影映射；直线仍然是直线。',
      seconds: [2.4, 4.8, 3.2],
      captions: [
        '单位正方形与它的方格网，线都笔直。',
        '四组对应点定下一张矩阵，整张网格被连续拉过去。',
        '直线依然是直线 —— 这就是射影映射，四点决定它。',
      ],
      pauseAtSegments: [1],
      mountFigure(host) {
        const stack = document.createElement('div');
        stack.style.display = 'flex';
        stack.style.flexDirection = 'column';
        stack.style.gap = 'var(--bm-space-3)';
        host.append(stack);
        sourcePlot = new Plot(stack, { width: W, height: H, padding: PAD, xDomain: [-0.45, 1.45], yDomain: [-0.4, 1.4] });
        targetPlot = new Plot(stack, { width: W, height: H, padding: PAD, xDomain: TARGET_DOMAIN, yDomain: TARGET_Y });
        drawTimed(0);
      },
      mountPanel(host) {
        const box = document.createElement('div');
        box.setAttribute('aria-live', 'polite');
        timedRead = readout(box, { label: '当前矩阵行列式' });
        card(box, {
          title: '射影映射',
          body: '齐次坐标下，映射就是矩阵乘法；$z$ 分量重新归一化。',
          formula: 'H\\begin{pmatrix}x\\\\y\\\\1\\end{pmatrix}\\sim\\begin{pmatrix}x\'\\\\y\'\\\\1\\end{pmatrix}',
        });
        host.append(box);
        drawTimed(0);
      },
      update(t) {
        drawTimed(t);
      },
    },
    {
      title: '拖四个像点',
      intro: '右边四个点都能拖：只要没有三点共线，左边同一张网格就有唯一的像。',
      seconds: [],
      captions: ['拖任意像点：网格立刻改形；三点共线时映射退化。'],
      mountFigure(host) {
        const stack = document.createElement('div');
        stack.style.display = 'flex';
        stack.style.flexDirection = 'column';
        stack.style.gap = 'var(--bm-space-3)';
        host.append(stack);
        liveSource = new Plot(stack, { width: W, height: H, padding: PAD, xDomain: [-0.45, 1.45], yDomain: [-0.4, 1.4] });
        liveTarget = new Plot(stack, { width: W, height: H, padding: PAD, xDomain: TARGET_DOMAIN, yDomain: TARGET_Y });
        bindVertexDrag(liveTarget);
        drawLive();
      },
      mountPanel(host) {
        const box = document.createElement('div');
        box.setAttribute('aria-live', 'polite');
        liveBadge = badge(box, 'accent');
        liveRead = readout(box, { label: '单应矩阵行列式' });
        card(box, {
          title: '四点决定',
          body: '目标四点无三点共线时，八个方程唯一确定 $H$ 的八个自由参数。',
          formula: 'A,B,C,D\\ \\longmapsto\\ A\',B\',C\',D\'',
        });
        host.append(box);
        drawLive();
      },
    },
  );
}
