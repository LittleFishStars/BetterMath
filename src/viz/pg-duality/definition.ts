/**
 * 对偶原理
 *
 * 第一节拖动点 P：左边「点在直线上」与右边「极线过极点」同时成立或同时不成立。
 * 第二节看一个对偶命题：三线共点 ⇔ 三点共线。
 */
import { clamp01, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import {
  affineOf,
  clipLine,
  dualLine,
  dualPoint,
  incidence,
  incidenceText,
  lineThrough,
  type Homog,
  type Line,
  type Vec2,
} from './math';

const W = 440;
const H = 226;
const PAD = [24, 28, 34, 40] as const;
const DOMAIN: readonly [number, number] = [-2.2, 2.2];
const LINE_L: Line = { a: 1, b: 1, c: -1 };
const Q: Vec2 = { x: -1.2, y: -1.0 };
const SLOPES = [-0.6, -0.2, 0.2];
const TIMER = timing([2.8, 4.2, 3.6]);

function pointWithRadius(p: Vec2): Vec2 {
  const r = Math.hypot(p.x, p.y);
  if (r >= 0.5) return p;
  if (r < 1e-6) return { x: 0.5, y: 0 };
  return { x: (p.x / r) * 0.5, y: (p.y / r) * 0.5 };
}

/** 屏幕像素 → Plot 的世界坐标（Plot 不暴露逆映射，按同一套 padding 反算） */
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

function drawLine(plot: Plot, line: Line, options: { accent?: boolean; dash?: string; alpha?: number } = {}): void {
  const [x0, x1] = plot.xRange;
  const [y0, y1] = plot.yRange;
  const ends = clipLine(line, x0, x1, y0, y1);
  if (!ends) return;
  plot.segment([ends[0].x, ends[0].y], [ends[1].x, ends[1].y], {
    color: options.accent ? 'var(--bm-accent)' : 'var(--bm-chart-line)',
    width: options.accent ? 3 : 2.2,
    ...(options.dash ? { dash: options.dash } : {}),
    opacity: options.alpha ?? 1,
  });
}

export function createViz() {
  // ── 第一节：拖点，看两侧的关联量同时变 ──────────────────
  let primalPlot: Plot | null = null;
  let dualPlot: Plot | null = null;
  let pState: Vec2 = { x: 1.4, y: -0.4 }; // 初始就在 ℓ 上：1.4 + (−0.4) − 1 = 0
  let xSlider: ReturnType<typeof slider> | null = null;
  let ySlider: ReturnType<typeof slider> | null = null;
  let readPairs: { value: ReturnType<typeof readout>; status: ReturnType<typeof readout> } | null = null;

  function drawPair(): void {
    const left = primalPlot;
    const right = dualPlot;
    if (!left || !right) return;
    const p: Homog = { x: pState.x, y: pState.y, z: 1 };
    const value = incidence(p, LINE_L);
    const on = Math.abs(value) < 0.02;

    // 原平面：P 与 ℓ
    left.clear();
    left.axes({ xTicks: 4, yTicks: 4 });
    left.textAt(left.width - 30, 18, '原平面：点 P 与直线 ℓ', { anchor: 'end', size: 13 });
    drawLine(left, LINE_L, { accent: on });
    left.dot(p.x, p.y, { r: 7, fill: 'var(--bm-chart-dot)', label: 'P', labelAt: 'right' });

    // 对偶平面：ℓ* 是点，P* 是线
    right.clear();
    right.axes({ xTicks: 4, yTicks: 4 });
    right.textAt(right.width - 30, 18, '对偶平面：点 ℓ* 与直线 P*', { anchor: 'end', size: 13 });
    const lStar = affineOf(dualPoint(LINE_L));
    if (lStar) {
      right.dot(lStar.x, lStar.y, { r: 7, fill: 'var(--bm-accent)', label: 'ℓ*', labelAt: 'left' });
    }
    drawLine(right, dualLine(p), on ? { accent: true } : { dash: '6 5' });

    readPairs?.value.set(incidenceText(value));
    readPairs?.status.set(on ? '点在 ℓ 上 ⇔ ℓ* 在 P* 上' : '两侧同时不成立');
    xSlider?.set(pState.x);
    ySlider?.set(pState.y);
  }

  function bindDrag(plot: Plot): void {
    let dragging = false;
    const move = (clientX: number, clientY: number): void => {
      pState = pointWithRadius(clientToWorld(plot, clientX, clientY));
      drawPair();
    };
    plot.svg.addEventListener('pointerdown', (event) => {
      dragging = true;
      plot.svg.setPointerCapture(event.pointerId);
      move(event.clientX, event.clientY);
    });
    plot.svg.addEventListener('pointermove', (event) => {
      if (dragging) move(event.clientX, event.clientY);
    });
    plot.svg.addEventListener('pointerup', (event) => {
      dragging = false;
      plot.svg.releasePointerCapture(event.pointerId);
    });
    plot.svg.addEventListener('pointercancel', () => {
      dragging = false;
    });
  }

  // ── 第二节：三线共点 ⇔ 三点共线 ────────────────────────
  let concurrentLeft: Plot | null = null;
  let concurrentRight: Plot | null = null;
  const LINES: Line[] = SLOPES.map((m) => lineThrough(Q.x, Q.y, m));
  const DUAL_POINTS = LINES.map((l) => affineOf(dualPoint(l)));
  const Q_DUAL: Line = dualLine({ x: Q.x, y: Q.y, z: 1 });

  function drawConcurrent(t: number): void {
    const left = concurrentLeft;
    const right = concurrentRight;
    if (!left || !right) return;
    const { index, local } = phaseOf(t, TIMER.ends);

    left.clear();
    left.axes({ xTicks: 4, yTicks: 4 });
    left.textAt(left.width - 30, 18, '三条直线共点', { anchor: 'end', size: 13 });
    const lineAlpha = index === 0 ? smoothstep(0.1, 0.75, local) : 1;
    for (const l of LINES) drawLine(left, l, { alpha: lineAlpha });
    left.dot(Q.x, Q.y, { r: 6, fill: 'var(--bm-accent)', label: 'Q' });

    right.clear();
    right.axes({ xTicks: 4, yTicks: 4 });
    right.setDomain([-1.2, 1.2], [0, 2.0]);
    right.textAt(right.width - 30, 18, '对偶：三点共线', { anchor: 'end', size: 13 });
    if (index >= 1) {
      DUAL_POINTS.forEach((p, i) => {
        if (!p) return;
        const alpha = index === 1 ? smoothstep(i * 0.26, i * 0.26 + 0.34, local) : 1;
        right.dot(p.x, p.y, { r: 6, fill: 'var(--bm-chart-dot)', label: `${i + 1}`, labelAt: 'top', opacity: alpha });
      });
    }
    if (index === 2) {
      drawLine(right, Q_DUAL, { accent: true, dash: '6 5', alpha: smoothstep(0.1, 0.65, local) });
      right.textAt(20, right.height - 16, '这条线就是 Q*', { size: 12, color: 'var(--bm-accent)' });
    }
  }

  return lesson(
    {
      title: '点在直线上 ⇔ 极线过极点',
      intro: '把齐次点 $(x,y,z)$ 与齐次直线 $(a,b,c)$ 用同一组三元组表示，关联就变成对称的。',
      seconds: [],
      captions: ['拖 P：左边 $ap+bq+c$ 一归零，右边的 ℓ* 就落到 P* 上。'],
      mountFigure(host) {
        const stack = document.createElement('div');
        stack.style.display = 'flex';
        stack.style.flexDirection = 'column';
        stack.style.gap = 'var(--bm-space-3)';
        host.append(stack);
        primalPlot = new Plot(stack, { width: W, height: H, padding: PAD, xDomain: DOMAIN, yDomain: DOMAIN, equal: true });
        dualPlot = new Plot(stack, { width: W, height: H, padding: PAD, xDomain: DOMAIN, yDomain: DOMAIN, equal: true });
        bindDrag(primalPlot);
        drawPair();
      },
      mountPanel(host) {
        const box = document.createElement('div');
        box.setAttribute('aria-live', 'polite');
        xSlider = slider(box, {
          label: 'P 的横坐标 p',
          min: -2,
          max: 2,
          step: 0.02,
          value: pState.x,
          onInput(value) {
            pState = pointWithRadius({ x: value, y: pState.y });
            drawPair();
          },
        });
        ySlider = slider(box, {
          label: 'P 的纵坐标 q',
          min: -2,
          max: 2,
          step: 0.02,
          value: pState.y,
          onInput(value) {
            pState = pointWithRadius({ x: pState.x, y: value });
            drawPair();
          },
        });
        readPairs = {
          value: readout(box, { label: '关联量 ap + bq + c' }),
          status: readout(box, { label: '对偶说法' }),
        };
        card(box, {
          title: '对偶的坐标写法',
          body: '点 $(a,b,c)$ 对偶于直线 $ax+by+cz=0$，关联量在两侧完全相同。',
          formula: 'ap+bq+c=0\\iff pa+qb+1\\cdot c=0',
        });
        host.append(box);
        drawPair();
      },
    },
    {
      title: '三线共点，三点共线',
      intro: '把一个命题里的「点」与「线」互换、把「在上」保持，就得到它的对偶命题。',
      seconds: [2.8, 4.2, 3.6],
      captions: [
        '三条不同的直线交于同一点 $Q$。',
        '把每条线对偶成点：三个对偶点落在同一条线上。',
        '那条线正是 $Q$ 的对偶 —— 共点与共线互换。',
      ],
      pauseAtSegments: [1],
      mountFigure(host) {
        const stack = document.createElement('div');
        stack.style.display = 'flex';
        stack.style.flexDirection = 'column';
        stack.style.gap = 'var(--bm-space-3)';
        host.append(stack);
        concurrentLeft = new Plot(stack, { width: W, height: H, padding: PAD, xDomain: DOMAIN, yDomain: DOMAIN, equal: true });
        concurrentRight = new Plot(stack, {
          width: W,
          height: H,
          padding: PAD,
          xDomain: [-0.6, 0.6],
          yDomain: [0.35, 1.55],
        });
        drawConcurrent(0);
      },
      mountPanel(host) {
        const box = document.createElement('div');
        box.setAttribute('aria-live', 'polite');
        card(box, {
          title: '对偶原理',
          body: '射影平面里把点与线对调、关联保持不变，任何定理都给出另一个定理。',
          formula: 'P\\in\\ell\\iff \\ell^*\\in P^*',
        });
        card(box, {
          title: '这组例子',
          body: '三条过 $Q$ 的线，对偶成三个共线的点。',
          formula: '\\ell_1,\\ell_2,\\ell_3\\ \\text{共点}\\iff \\ell_1^*,\\ell_2^*,\\ell_3^*\\ \\text{共线}',
        });
        host.append(box);
      },
      update(t) {
        drawConcurrent(t);
      },
    },
  );
}
