/**
 * 对偶空间
 *
 * 一句话：线性函数是把向量压成一个数的工具；对偶基把「读坐标」变成一对函数。
 *
 * 一、f(v)=ax+by：每个取值对应一条等高线，梯度垂直于它。
 * 二、对偶基 f¹、f² 的零线分别沿 e₂、e₁，f^i(v) 就是 v 的坐标。
 * 三、V 与 V* 靠「配对」连起来，维数相同、结构却不一样。
 */
import { clamp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { el } from '../svg';
import type { VizDefinition } from '../types';
import { add, coords, dualBasis, levelLine, norm2, scale, type Functional, type Vec2 } from './math';

const PAD = [30, 36, 46, 56] as const;

/** 第一节默认的线性函数 */
const F0: Functional = { a: 0.8, b: 1.2 };

const A_SECONDS = [2.8, 3.4, 3.4];
const A_ENDS = timing(A_SECONDS).ends;

type DragKind = 'v' | 'e2';

/** Vec2 → Plot 需要的 [x, y] */
const pt = (v: Vec2): [number, number] => [v.x, v.y];

/** 平面拖动：把指针位置换算成世界坐标 */
function makeDrag(plot: Plot) {
  let dragging: DragKind | null = null;

  const toWorld = (event: PointerEvent): Vec2 => {
    const svg = plot.svg;
    const rect = svg.getBoundingClientRect();
    const vx = ((event.clientX - rect.left) / rect.width) * plot.width;
    const vy = ((event.clientY - rect.top) / rect.height) * plot.height;
    const [x0, x1] = plot.xRange;
    const [y0, y1] = plot.yRange;
    const left = PAD[3];
    const right = plot.width - PAD[1];
    const top = PAD[0];
    const bottom = plot.height - PAD[2];
    return {
      x: x0 + ((vx - left) / (right - left)) * (x1 - x0),
      y: y0 + ((bottom - vy) / (bottom - top)) * (y1 - y0),
    };
  };

  const attach = (pick: (point: Vec2) => DragKind | null, onMove: (kind: DragKind, point: Vec2) => void): void => {
    const svg = plot.svg;
    svg.style.touchAction = 'none';
    svg.style.cursor = 'grab';
    svg.addEventListener('pointerdown', (event) => {
      const point = toWorld(event);
      const kind = pick(point);
      if (!kind) return;
      dragging = kind;
      svg.setPointerCapture(event.pointerId);
      svg.style.cursor = 'grabbing';
      onMove(kind, point);
    });
    svg.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      onMove(dragging, toWorld(event));
    });
    const stop = (): void => {
      dragging = null;
      svg.style.cursor = 'grab';
    };
    svg.addEventListener('pointerup', stop);
    svg.addEventListener('pointercancel', stop);
  };

  return { attach, toWorld };
}

/** 夹到画布范围内 */
function clampTo(point: Vec2, plot: Plot): Vec2 {
  const [x0, x1] = plot.xRange;
  const [y0, y1] = plot.yRange;
  return {
    x: clamp(point.x, x0 + 0.3, x1 - 0.3),
    y: clamp(point.y, y0 + 0.3, y1 - 0.3),
  };
}

export function createViz(): VizDefinition {
  // ── 第一节：线性函数就是一族等高线 ──────────────────
  let plotA: Plot | null = null;
  let aUser = F0.a;
  let bUser = F0.b;
  let vA: Vec2 = { x: 1.7, y: 0.5 };
  let lastA = 0;
  let readsA: { f: ReturnType<typeof readout>; grad: ReturnType<typeof readout> } | null = null;

  const fNow = (): Functional => ({ a: aUser, b: bUser });

  const drawA = (t: number): void => {
    lastA = t;
    const plot = plotA;
    if (!plot) return;

    const { index, local } = phaseOf(t, A_ENDS);
    const f = fNow();
    const [x0, x1] = plot.xRange;
    const [y0, y1] = plot.yRange;
    const box = { x0, x1, y0, y1 };

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y' });

    // 等高线：f(v) = k
    const lineAlpha = index === 0 ? smoothstep(0.05, 0.55, local) : index === 1 ? 0.95 : 0.5;
    for (let k = -4; k <= 4; k += 1) {
      const line = levelLine(f, k, box);
      if (!line) continue;
      const isZero = k === 0;
      plot.segment(pt(line[0]), pt(line[1]), {
        color: isZero ? 'var(--bm-accent)' : 'var(--bm-chart-outline)',
        width: isZero ? 1.8 : 1.1,
        dash: '5 5',
        opacity: lineAlpha,
      });
      if (isZero) {
        // 标签挂在等高线上：核是那条过原点的直线
        const t = 0.72;
        const px = line[0].x + (line[1].x - line[0].x) * t;
        const py = line[0].y + (line[1].y - line[0].y) * t;
        plot.text(px, py + 0.24, 'f = 0（核）', {
          size: 11,
          color: 'var(--bm-fg-muted)',
          anchor: 'middle',
        });
      }
    }

    plot.arrow([0, 0], [vA.x, vA.y], {
      color: 'var(--bm-chart-line)',
      width: 2.2,
      label: 'v',
    });

    // 第二幕：v 沿着 f = 1 的等高线滑动，读数不变
    if (index >= 1) {
      const line = levelLine(f, 1, box);
      const alpha = index === 1 ? smoothstep(0.12, 0.55, local) : 0.85;
      if (line && alpha > 0.01) {
        const [p0, p1] = line;
        const dir = { x: p1.x - p0.x, y: p1.y - p0.y };
        const walk = index === 1 ? local : 1;
        const cur = add(p0, scale(dir, 0.5 * walk));
        plot.segment(pt(p0), pt(p1), {
          color: 'var(--bm-chart-outline)',
          width: 2.6,
          dash: '2 4',
          opacity: alpha,
        });
        plot.dot(cur.x, cur.y, {
          r: 5.5,
          fill: 'var(--bm-chart-dot)',
          opacity: alpha,
          label: 'f=1',
          labelAt: 'top',
        });
      }
    }

    // 第三幕：梯度垂直于等高线，沿它走读数增长最快
    if (index >= 2) {
      const alpha = smoothstep(0.1, 0.55, local);
      const g = { x: f.a, y: f.b };
      const gLen = Math.hypot(g.x, g.y) || 1;
      const unitG = { x: g.x / gLen, y: g.y / gLen };
      // 只画方向：长度固定，数值读在右栏
      plot.arrow([vA.x, vA.y], [vA.x + unitG.x * 1.2, vA.y + unitG.y * 1.2], {
        color: 'var(--bm-accent)',
        width: 2.6,
        opacity: alpha,
        label: '∇f',
      });
      // 沿梯度走 ε 步，读数增加 ε‖∇f‖²
      const eps = 0.14;
      const probe = add(vA, scale(g, eps));
      const delta = dotValue(f, probe) - dotValue(f, vA);
      plot.segment([vA.x, vA.y], [probe.x, probe.y], {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '3 4',
        opacity: alpha,
      });
      plot.dot(probe.x, probe.y, { r: 4.5, fill: 'var(--bm-chart-dot)', opacity: alpha });
      plot.text(probe.x + 0.16, probe.y + 0.3, `f 增加 ${delta.toFixed(2)}`, {
        size: 11,
        color: 'var(--bm-fg-muted)',
        anchor: 'start',
      });
    }

    readsA?.f.set(dotValue(f, vA).toFixed(3));
    readsA?.grad.set(Math.sqrt(norm2(f)).toFixed(3));
  };

  // ── 第二节：对偶基 ────────────────────────────────
  let plotB: Plot | null = null;
  let e2: Vec2 = { x: 1.1, y: 1.7 };
  let vB: Vec2 = { x: 1.1, y: 0.7 };
  let angleUser: number | null = null;
  let readsB: { x1: ReturnType<typeof readout>; x2: ReturnType<typeof readout> } | null = null;

  const E1: Vec2 = { x: 2.0, y: 0 };

  const drawB = (): void => {
    const plot = plotB;
    if (!plot) return;

    const dual = dualBasis(E1, e2);
    const { x1, x2 } = coords(E1, e2, vB);
    const box = { x0: plot.xRange[0], x1: plot.xRange[1], y0: plot.yRange[0], y1: plot.yRange[1] };

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y' });

    // f¹ = 0 沿 e₂；f² = 0 沿 e₁
    const zero1 = levelLine(dual.f1, 0, box);
    const zero2 = levelLine(dual.f2, 0, box);
    if (zero1) {
      plot.segment(pt(zero1[0]), pt(zero1[1]), {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '6 5',
        opacity: 0.8,
      });
      plot.text(zero1[1].x, zero1[1].y, 'f¹ = 0', {
        size: 11,
        color: 'var(--bm-fg-muted)',
        anchor: 'end',
      });
    }
    if (zero2) {
      plot.segment(pt(zero2[0]), pt(zero2[1]), {
        color: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '6 5',
        opacity: 0.8,
      });
      plot.text(zero2[1].x, zero2[1].y - 0.3, 'f² = 0', {
        size: 11,
        color: 'var(--bm-fg-muted)',
        anchor: 'end',
      });
    }

    // 对偶向量画成零线的法向量：f 的梯度
    const normal = (at: Vec2, g: Vec2, color: string, label: string): void => {
      const len = Math.hypot(g.x, g.y) || 1;
      plot.arrow([at.x, at.y], [at.x + (g.x / len) * 1.0, at.y + (g.y / len) * 1.0], {
        color,
        width: 2,
        opacity: 0.9,
        label,
      });
    };
    const onLine = (dir: Vec2, dist: number): Vec2 => {
      const len = Math.hypot(dir.x, dir.y) || 1;
      return { x: (dir.x / len) * dist, y: (dir.y / len) * dist };
    };
    if (zero1) normal(onLine(e2, 1.15), { x: dual.f1.a, y: dual.f1.b }, 'var(--bm-accent)', '∇f¹');
    if (zero2) normal(onLine(E1, 1.5), { x: dual.f2.a, y: dual.f2.b }, 'var(--bm-chart-line)', '∇f²');

    // 一组基
    plot.arrow([0, 0], [E1.x, E1.y], { color: 'var(--bm-accent)', width: 2.4, label: 'e₁' });
    plot.arrow([0, 0], [e2.x, e2.y], { color: 'var(--bm-chart-line)', width: 2.2, label: 'e₂' });

    // v 的分解：v = x₁e₁ + x₂e₂ 的平行四边形
    const p1 = scale(E1, x1);
    const p2 = scale(e2, x2);
    const layer = plot.layer();
    const corners = [
      [0, 0],
      [p1.x, p1.y],
      [vB.x, vB.y],
      [p2.x, p2.y],
    ]
      .map(([x, y]) => `${plot.sx(x).toFixed(2)},${plot.sy(y).toFixed(2)}`)
      .join(' ');
    layer.append(
      el('polygon', {
        points: corners,
        fill: 'var(--bm-chart-area)',
        opacity: 0.7,
      }),
    );
    plot.segment([p1.x, p1.y], [vB.x, vB.y], {
      color: 'var(--bm-chart-outline)',
      width: 1.2,
      dash: '3 4',
      opacity: 0.85,
    });
    plot.segment([p2.x, p2.y], [vB.x, vB.y], {
      color: 'var(--bm-chart-outline)',
      width: 1.2,
      dash: '3 4',
      opacity: 0.85,
    });
    plot.arrow([0, 0], [vB.x, vB.y], {
      color: 'var(--bm-chart-dot)',
      width: 2.4,
      label: 'v',
    });
    plot.text(p1.x + 0.12, p1.y + 0.32, `x₁=${x1.toFixed(2)}`, {
      size: 11,
      color: 'var(--bm-fg-muted)',
    });
    plot.text(p2.x - 0.12, p2.y + 0.32, `x₂=${x2.toFixed(2)}`, {
      size: 11,
      color: 'var(--bm-fg-muted)',
      anchor: 'end',
    });

    readsB?.x1.set(x1.toFixed(3));
    readsB?.x2.set(x2.toFixed(3));
  };

  // ── 第三节：配对 ────────────────────────────────
  let plotC: Plot | null = null;

  const drawC = (t: number): void => {
    const plot = plotC;
    if (!plot) return;
    const { local } = phaseOf(t, [1]);

    plot.clear();

    const box = (x: number, width: number, p: number, title: string, body: string): void => {
      const alpha = smoothstep(0.02, 0.16, p);
      if (alpha <= 0.01) return;
      plot.rect(x, -0.55, width, 1.5, { fill: 'var(--bm-chart-area)', opacity: alpha, rx: 20 });
      const g = plot.layer();
      g.setAttribute('opacity', String(alpha));
      const head = el('text', {
        x: plot.sx(x + width / 2),
        y: plot.sy(0.52),
        'text-anchor': 'middle',
        class: 'kit-plot__text',
        'font-size': 16,
        fill: 'var(--bm-fg-strong)',
      });
      head.textContent = title;
      const detail = el('text', {
        x: plot.sx(x + width / 2),
        y: plot.sy(-0.1),
        'text-anchor': 'middle',
        class: 'kit-plot__text',
        'font-size': 12,
        fill: 'var(--bm-fg-muted)',
      });
      detail.textContent = body;
      g.append(head, detail);
    };

    const arrow = (from: number, to: number, p: number): void => {
      const p0 = smoothstep(0, 0.16, p);
      if (p0 <= 0.01) return;
      plot.arrow([from, 0.22], [from + (to - from) * p0, 0.22], {
        color: 'var(--bm-accent)',
        width: 2,
        opacity: p0,
      });
    };

    box(-5.4, 2.9, local, 'V · 向量空间', '向量 v，基 e₁, e₂');
    arrow(-2.45, -1.6, local - 0.24);
    box(-1.45, 2.9, local - 0.46, 'V* · 线性函数', '对偶基 f¹, f²');
    arrow(1.5, 2.45, local - 0.7);
    box(2.5, 2.9, local - 0.86, '配对 ⟨f, v⟩ = f(v)', '两边维数相同');
  };

  return lesson(
    {
      title: '一、线性函数是一族等高线',
      intro: 'f(x,y)=ax+by 给每个点一个数：数相同的地方连成一条等高线。',
      seconds: A_SECONDS,
      captions: [
        '线性函数 $f(v)=ax+by$ 的每个取值对应一条等高线。',
        '沿等高线移动，$f(v)$ 不变：它是核的平移。',
        '梯度 $\\nabla f$ 垂直于等高线，指向增长最快的方向。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 760,
          height: 460,
          xDomain: [-4.2, 4.2],
          yDomain: [-2.6, 2.6],
          equal: true,
          padding: [...PAD],
        });
        const { attach } = makeDrag(plotA);
        attach(
          () => 'v',
          (_kind, point) => {
            vA = clampTo(point, plotA as Plot);
            drawA(lastA);
          },
        );
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '这条线怎么来的',
          body: '$f(x,y)=ax+by$ 的梯度是 $(a,b)$，等高线就是它的垂线。',
          formula: '\\nabla f=(a,b)\\qquad f(v)=\\langle \\nabla f,v\\rangle',
        });
        readsA = {
          f: readout(host, { label: 'f(v)' }),
          grad: readout(host, { label: '|∇f|' }),
        };
        slider(host, {
          label: '系数 a',
          min: -2,
          max: 2,
          step: 0.05,
          value: aUser,
          onInput(value) {
            aUser = value;
            drawA(lastA);
          },
        });
        slider(host, {
          label: '系数 b',
          min: -2,
          max: 2,
          step: 0.05,
          value: bUser,
          onInput(value) {
            bUser = value;
            drawA(lastA);
          },
        });
        hint(host, '拖动图中的 $v$：等高线不动，读数跟着变。');
        drawA(lastA);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '二、对偶基怎么读坐标',
      captions: ['对偶基的零线分别沿 $e_2$、$e_1$：$f^i(v)$ 读出的就是坐标。'],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 760,
          height: 460,
          xDomain: [-3.4, 3.4],
          yDomain: [-3.0, 3.0],
          equal: true,
          padding: [...PAD],
        });
        const { attach } = makeDrag(plotB);
        attach(
          (point) => {
            const d2 = Math.hypot(point.x - e2.x, point.y - e2.y);
            const dV = Math.hypot(point.x - vB.x, point.y - vB.y);
            if (d2 < 1.0 && d2 <= dV) return 'e2';
            if (dV < 1.6) return 'v';
            return null;
          },
          (kind, point) => {
            if (kind === 'e2') {
              const p = clampTo(point, plotB as Plot);
              // 太贴近 e₁ 会让对偶基爆炸：保持一个最小的行列式
              if (Math.abs(E1.x * p.y - p.x * E1.y) < 0.5) return;
              e2 = p;
              angleUser = Math.atan2(e2.y, e2.x);
            } else {
              vB = clampTo(point, plotB as Plot);
            }
            drawB();
          },
        );
        drawB();
      },
      mountPanel(host) {
        card(host, {
          title: '两个函数，一组基',
          body: '$f^1$、$f^2$ 是 $V^*$ 的基：$f^i(e_j)=\\delta_{ij}$。',
          formula: 'f^1(e_1)=1,\\; f^1(e_2)=0,\\; f^2(e_1)=0,\\; f^2(e_2)=1',
        });
        readsB = {
          x1: readout(host, { label: 'x₁ = f¹(v)' }),
          x2: readout(host, { label: 'x₂ = f²(v)' }),
        };
        slider(host, {
          label: '基 e₂ 的倾角',
          min: 20,
          max: 160,
          step: 1,
          value: Math.round((Math.atan2(e2.y, e2.x) * 180) / Math.PI),
          format: (value) => `${value}°`,
          onInput(value) {
            angleUser = (value * Math.PI) / 180;
            const len = Math.hypot(e2.x, e2.y);
            e2 = { x: Math.cos(angleUser) * len, y: Math.sin(angleUser) * len };
            drawB();
          },
        });
        hint(host, '拖 $e_2$ 的端点换基，拖 $v$ 换被测量的向量；阴影是 $v$ 在基下的分解。');
        drawB();
      },
      update() {
        drawB();
      },
    },
    {
      title: '三、V 与 V* 的配对',
      intro: '对偶空间不是凭空造的：它和 V 隔着一个「把向量变成数」的配对。',
      seconds: [4.6],
      captions: ['$V$ 与 $V^*$ 靠配对 $\\langle f,v\\rangle=f(v)$ 相连，维数相同。'],
      columns: 0,
      mountFigure(host) {
        plotC = new Plot(host, {
          width: 760,
          height: 420,
          xDomain: [-5.6, 5.6],
          yDomain: [-3.2, 3.2],
          padding: [12, 12, 12, 12],
        });
        drawC(0);
      },
      update(t) {
        drawC(t);
      },
    },
  );
}

/** f(v) = a·x + b·y */
function dotValue(f: Functional, v: Vec2): number {
  return f.a * v.x + f.b * v.y;
}
