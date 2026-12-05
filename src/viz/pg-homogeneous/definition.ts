/**
 * 齐次坐标与无穷远点
 *
 * 一句话：仿射平面把「走向无穷」写不下来；齐次坐标 [x:y:z] 把射线本身当作点，
 * 圆盘模型里 z=0 的边界正是无穷远点。
 *
 * 第一节看一个点沿直线越走越远、如何贴上圆盘边界；
 * 第二节拖 s 与截距 h，发现无穷远点只由方向决定。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, readout, slider } from '../kit/panel';
import { el } from '../svg';
import {
  diskDepth,
  homogText,
  infinityPoint,
  lineArc,
  pointOnLine,
  toDisk,
  type Vec2,
} from './math';

// 画布：左边仿射平面，右边圆盘模型（上下不堆叠，一屏正好读完）
// viewBox 比 480 小一档，窄屏 390px 缩放后文字仍可读
const W = 440;
const H = 316;
const LEFT = { cx: 100, cy: 176, span: 112, yScale: 88 };
const DISK = { cx: 340, cy: 172, r: 88 };
const TIMER = timing([2.8, 4.0, 4.2]);

interface PaintState {
  s: number;
  h: number;
  viewHalf: number;
  diskAlpha: number;
  ghostAlpha: number;
}

function txt(
  x: number,
  y: number,
  content: string,
  options: { size?: number; color?: string; anchor?: 'start' | 'middle' | 'end'; alpha?: number } = {},
): SVGTextElement {
  const node = el('text', {
    x,
    y,
    'text-anchor': options.anchor ?? 'middle',
    'font-size': options.size ?? 14,
    fill: options.color ?? 'var(--bm-fg-default)',
    class: 'kit-plot__text',
    opacity: options.alpha ?? 1,
  });
  node.textContent = content;
  return node;
}

function pathOf(points: readonly Vec2[], project: (p: Vec2) => [number, number]): string {
  return points
    .map((p, i) => {
      const [x, y] = project(p);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

export function createViz() {
  // 外壳会同时挂载所有 part，图与读数必须各自独立，不能共用变量
  let svgTimed: SVGSVGElement | null = null;
  let svgLive: SVGSVGElement | null = null;
  let coordRead: ReturnType<typeof readout> | null = null;
  let depthRead: ReturnType<typeof readout> | null = null;

  function paint(st: PaintState, root: SVGSVGElement | null): void {
    if (!root) return;
    root.replaceChildren();

    const ax = (x: number): number => LEFT.cx + (x / st.viewHalf) * LEFT.span;
    const ay = (y: number): number => LEFT.cy - y * LEFT.yScale;
    const dp = (p: Vec2): [number, number] => [DISK.cx + p.x * DISK.r, DISK.cy - p.y * DISK.r];

    // 左：仿射平面（只有轴线，没有边框）
    root.append(
      txt(LEFT.cx, 26, '仿射平面 z = 1', { size: 16, color: 'var(--bm-fg-muted)' }),
      el('line', {
        x1: ax(-st.viewHalf),
        y1: ay(0),
        x2: ax(st.viewHalf),
        y2: ay(0),
        stroke: 'var(--bm-chart-axis)',
        'stroke-width': 1.6,
      }),
      el('line', {
        x1: ax(0),
        y1: 38,
        x2: ax(0),
        y2: 286,
        stroke: 'var(--bm-chart-axis)',
        'stroke-width': 1.6,
      }),
      // 直线 y = h
      el('line', {
        x1: ax(-st.viewHalf),
        y1: ay(st.h),
        x2: ax(st.viewHalf),
        y2: ay(st.h),
        stroke: 'var(--bm-chart-line)',
        'stroke-width': 2.4,
        'stroke-linecap': 'round',
      }),
        txt(ax(st.viewHalf) - 6, ay(st.h) - 11, 'ℓ', {
          size: 18,
        color: 'var(--bm-accent)',
        anchor: 'end',
      }),
    );

    const p = pointOnLine(st.s, st.h);
    const px = ax(st.s);
    const py = ay(st.h);
    root.append(
      el('circle', { cx: px, cy: py, r: 6, fill: 'var(--bm-chart-dot)' }),
        txt(px, py - 15, 'P', { size: 18, color: 'var(--bm-fg-strong)' }),
        txt(LEFT.cx, 306, `x = ${st.s.toFixed(st.s > 20 ? 0 : 2)}   y = ${st.h.toFixed(2)}`, {
        size: 16,
        color: 'var(--bm-fg-muted)',
      }),
    );

    // 右：单位圆盘（z ≥ 0 的半球投到圆盘）
    const d = DISK;
    root.append(
      txt(d.cx, 26, '圆盘模型', { size: 16, color: 'var(--bm-fg-muted)', alpha: st.diskAlpha }),
      el('circle', {
        cx: d.cx,
        cy: d.cy,
        r: d.r,
        fill: 'var(--bm-chart-area)',
        'fill-opacity': 0.5 * st.diskAlpha,
        stroke: 'var(--bm-chart-outline)',
        'stroke-width': 2,
        opacity: st.diskAlpha,
      }),
      el('path', {
        d: pathOf(lineArc(st.h), dp),
        fill: 'none',
        stroke: 'var(--bm-chart-line)',
        'stroke-width': 2.6,
        'stroke-linecap': 'round',
        opacity: st.diskAlpha,
      }),
      txt(d.cx, d.cy + d.r + 27, '边界：z = 0', {
        size: 16,
        color: 'var(--bm-accent)',
        alpha: st.diskAlpha,
      }),
    );

    // 边界上的无穷远点（方向与截距无关）
    if (st.ghostAlpha > 0.01) {
      const inf = infinityPoint();
      for (const sign of [-1, 1]) {
        const [gx, gy] = dp({ x: sign * inf.x, y: sign * inf.y });
        root.append(
          el('circle', {
            cx: gx,
            cy: gy,
            r: 5,
            fill: 'var(--bm-accent)',
            opacity: st.ghostAlpha,
          }),
          txt(gx, gy - 13, '∞', {
            size: 20,
            color: 'var(--bm-accent)',
            alpha: st.ghostAlpha,
          }),
        );
      }
    }

    // 圆盘里的 P'：s 越大越贴近边界
    const diskP = toDisk(p);
    const [qx, qy] = dp(diskP);
    root.append(
      el('circle', { cx: qx, cy: qy, r: 6, fill: 'var(--bm-chart-dot)', opacity: st.diskAlpha }),
      txt(qx + (diskP.x >= 0 ? 13 : -13), qy - 11, 'P′', {
        size: 18,
        color: 'var(--bm-fg-strong)',
        anchor: diskP.x >= 0 ? 'start' : 'end',
        alpha: st.diskAlpha,
      }),
    );

  }

  function drawTimed(t: number): void {
    const st = timedState(t);
    paint(st, svgTimed);
    const p = pointOnLine(st.s, st.h);
    const z = diskDepth(p);
    coordRead?.set(homogText(p, st.s > 20 ? 0 : 2));
    depthRead?.set(z < 0.001 ? '≈ 0（无穷远）' : z.toFixed(3));
  }

  function timedState(t: number): PaintState {
    const { index, local } = phaseOf(t, TIMER.ends);
    if (index === 0) {
      return {
        s: lerp(-1.8, 1.8, smoothstep(0, 1, local)),
        h: 0.38,
        viewHalf: 2.6,
        diskAlpha: 0,
        ghostAlpha: 0,
      };
    }
    if (index === 1) {
      return {
        s: lerp(1.8, 6, smoothstep(0, 1, local)),
        h: 0.38,
        viewHalf: lerp(2.6, 6.9, smoothstep(0, 1, local)),
        diskAlpha: smoothstep(0.05, 0.42, local),
        ghostAlpha: 0,
      };
    }
    return {
      s: lerp(6, 45, smoothstep(0, 1, local)),
      h: 0.38,
      viewHalf: lerp(6.9, 52, smoothstep(0, 1, local)),
      diskAlpha: 1,
      ghostAlpha: smoothstep(0.35, 0.9, local),
    };
  }

  let liveS = 1.2;
  let liveH = 0.38;
  let liveRead: { coord: ReturnType<typeof readout>; z: ReturnType<typeof readout> } | null = null;

  function drawLive(): void {
    paint({
      s: liveS,
      h: liveH,
      viewHalf: Math.max(2.6, Math.abs(liveS) * 1.15),
      diskAlpha: 1,
      ghostAlpha: 1,
    }, svgLive);
    // 交互节与第一节共用 paint；读数容器各自一份，都从同一个状态算出
    const p = pointOnLine(liveS, liveH);
    liveRead?.coord.set(homogText(p));
    liveRead?.z.set(diskDepth(p).toFixed(3));
  }

  return lesson(
    {
      title: '把无穷远画进平面',
      intro: '齐次坐标 $[x:y:z]$ 把点看成过原点的射线：取 $z>0$ 的半球投到圆盘，边界就是无穷远。',
      seconds: [2.8, 4.0, 4.2],
      captions: [
        '普通点 $[x:y:1]$ 沿直线越走越远，坐标越来越大。',
        '取射线的单位代表投进圆盘：$z>0$ 的点落在内部。',
        '$z\\to 0$ 时点贴上边界 —— 那就是这条直线方向的无穷远点。',
      ],
      pauseAtSegments: [1],
      mountFigure(host) {
        svgTimed = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '齐次坐标的圆盘模型：点沿直线走向边界上的无穷远点',
        });
        host.append(svgTimed);
        drawTimed(0);
      },
      mountPanel(host) {
        const box = document.createElement('div');
        box.setAttribute('aria-live', 'polite');
        coordRead = readout(box, { label: '齐次坐标 [x : y : z]' });
        depthRead = readout(box, { label: '归一化后的 z' });
        card(box, {
          title: '为什么边界是无穷远',
          body: '仿射点取 $z=1$；$z$ 越接近 $0$，$[x/z:y/z]$ 就越大。',
          formula: '[x:y:z]=[\\frac{x}{z}:\\frac{y}{z}:1],\\quad z\\neq 0',
        });
        host.append(box);
        drawTimed(0);
      },
      update(t) {
        drawTimed(t);
      },
    },
    {
      title: '自己拖到无穷远',
      intro: '同一个模型交给你：拖位置 s 看它逼近边界，再换截距 h 看无穷远点会不会变。',
      seconds: [],
      captions: ['拖到两端：点逼近 $[1:0:0]$；换截距 $h$，它始终不变。'],
      mountFigure(host) {
        svgLive = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '可拖动位置与截距的齐次坐标圆盘模型',
        });
        host.append(svgLive);
        drawLive();
      },
      mountPanel(host) {
        const box = document.createElement('div');
        box.setAttribute('aria-live', 'polite');
        const sSlider = slider(box, {
          label: '沿直线的位置 s',
          min: -8,
          max: 8,
          step: 0.05,
          value: liveS,
          onInput(value) {
            liveS = value;
            drawLive();
          },
        });
        slider(box, {
          label: '截距 h',
          min: -0.8,
          max: 0.8,
          step: 0.02,
          value: liveH,
          onInput(value) {
            liveH = value;
            drawLive();
          },
        });
        liveRead = {
          coord: readout(box, { label: '齐次坐标 [x : y : z]' }),
          z: readout(box, { label: '归一化后的 z' }),
        };
        card(box, {
          title: '方向决定无穷远点',
          body: '平行线共用同一个无穷远点，$[1:0:0]$ 与 $h$ 无关。',
          formula: '[s:h:1]\\xrightarrow{s\\to\\infty}[1:0:0]',
        });
        host.append(box);
        // 滑杆初值与图形同源
        sSlider.set(liveS);
        drawLive();
      },
    },
  );
}
