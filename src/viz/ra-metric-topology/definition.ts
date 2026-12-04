/**
 * 度量空间与开集闭集
 *
 * 一句话：开球长什么样，由度量说了算；而「内点」只问一件事 —— 能不能塞进一个小球。
 *
 * 第一节两幕：
 *   ① 球从小长到大，只要还整个落在 S 里，中心就是内点；
 *   ② 把中心推到边界上：球缩得再小也会跨出去，这就是边界点。
 * 第二节把点交给读者：拖着走、或用滑杆，随时看它属于内点 / 边界点 / 外点；
 * 再切换 d∞，同一个单位球会从圆变成正方形。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { el } from '../svg';
import {
  ballFits,
  classify,
  radiusOf,
  snapToSphere,
  unitBallOutline,
  type Metric,
  type PointKind,
  type Vec,
} from './math';

const W = 460;
const H = 430;
const K = 78;
const CX = W / 2;
const CY = H / 2 + 4;

const px = (x: number): number => CX + x * K;
const py = (y: number): number => CY - y * K;

const TIMER = timing([3.8, 4.6]);
const ENDS = TIMER.ends;

const KIND_TEXT: Record<PointKind, string> = {
  interior: '内点',
  boundary: '边界点',
  exterior: '外点',
};

function txt(
  x: number,
  y: number,
  content: string,
  options: {
    size?: number;
    fill?: string;
    anchor?: 'start' | 'middle' | 'end';
    weight?: number;
    opacity?: number;
  } = {},
): SVGTextElement {
  const node = el('text', {
    x,
    y,
    'text-anchor': options.anchor ?? 'middle',
    style: [
      'font-family: var(--bm-font-sans)',
      `font-size: ${options.size ?? 16}px`,
      `fill: ${options.fill ?? 'var(--bm-fg-strong)'}`,
      `font-weight: ${options.weight ?? 500}`,
      'font-variant-numeric: tabular-nums',
    ].join(';'),
  });
  if (options.opacity !== undefined) node.setAttribute('opacity', String(options.opacity));
  node.textContent = content;
  return node;
}

function pathOf(points: readonly Vec[], close = true): string {
  const body = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${px(p.x).toFixed(2)} ${py(p.y).toFixed(2)}`)
    .join(' ');
  return close ? `${body} Z` : body;
}

interface Scene {
  point: Vec;
  r: number;
  metric: Metric;
  showBall: boolean;
  hint?: string;
}

/** 画出单位球 S、中心 P 与半径 r 的开球 */
function paint(g: SVGGElement, scene: Scene): void {
  const { point, r, metric } = scene;

  // 坐标轴
  for (const [x1, y1, x2, y2] of [
    [px(-2.3), py(0), px(2.3), py(0)],
    [px(0), py(-2.3), px(0), py(2.3)],
  ] as const) {
    g.append(
      el('line', {
        x1,
        y1,
        x2,
        y2,
        stroke: 'var(--bm-chart-axis)',
        'stroke-width': 1,
      }),
    );
  }

  // S = {d(q, O) < 1}：边界不算在内，所以画虚线
  const shape = unitBallOutline({ x: 0, y: 0 }, 1, metric);
  g.append(
    el('path', {
      d: pathOf(shape),
      fill: 'var(--bm-chart-area)',
      stroke: 'var(--bm-chart-line)',
      'stroke-width': 2,
      'stroke-dasharray': '6 5',
      'stroke-linejoin': 'round',
    }),
  );
  g.append(txt(px(-1.12), py(1.18), 'S', { size: 16, fill: 'var(--bm-fg-muted)', anchor: 'end' }));

  const d = radiusOf(point, metric);

  if (scene.showBall && r > 0.004) {
    const ball = unitBallOutline(point, r, metric);
    g.append(
      el('path', {
        d: pathOf(ball),
        fill: 'var(--bm-brand-a08)',
        stroke: 'var(--bm-accent)',
        'stroke-width': 1.8,
        'stroke-dasharray': '5 4',
        'stroke-linejoin': 'round',
      }),
    );
    g.append(
      txt(px(point.x), py(point.y) - r * K - 10, `B(P, ${r.toFixed(2)})`, {
        size: 12,
        fill: 'var(--bm-accent)',
      }),
    );
  }

  // P 自己
  g.append(el('circle', { cx: px(point.x), cy: py(point.y), r: 6, fill: 'var(--bm-chart-dot)' }));
  g.append(
    txt(px(point.x) + 12, py(point.y) - 12, 'P', {
      size: 16,
      fill: 'var(--bm-fg-strong)',
      anchor: 'start',
      weight: 600,
    }),
  );

  // 从 O 到 P 的距离标尺
  g.append(
    el('line', {
      x1: px(0),
      y1: py(0),
      x2: px(point.x),
      y2: py(point.y),
      stroke: 'var(--bm-chart-divider)',
      'stroke-width': 1,
      'stroke-dasharray': '2 4',
      opacity: 0.6,
    }),
  );
  g.append(
    txt(px(point.x * 0.62) - 6, py(point.y * 0.62) - 12, `d = ${d.toFixed(2)}`, {
      size: 12,
      fill: 'var(--bm-fg-muted)',
      anchor: 'end',
    }),
  );

  if (scene.hint) {
    g.append(txt(W / 2, H - 18, scene.hint, { size: 14, fill: 'var(--bm-fg-muted)' }));
  }
}

/** 第一幕里 P 的方向：固定沿这条射线往外走 */
const DIR: Vec = (() => {
  const raw = { x: 0.3, y: 0.25 };
  const len = Math.hypot(raw.x, raw.y);
  return { x: raw.x / len, y: raw.y / len };
})();

export function createViz() {
  let root: SVGGElement | null = null;
  let readD: ReturnType<typeof readout> | null = null;
  let readKind: ReturnType<typeof readout> | null = null;
  let readFit: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    if (!root) return;
    const { index, local } = phaseOf(t, ENDS);
    root.replaceChildren();
    const g = el('g', {});
    root.append(g);

    let point: Vec;
    let r: number;

    if (index === 0) {
      point = { x: DIR.x * 0.39, y: DIR.y * 0.39 };
      r = 0.05 + local * 1.28;
    } else {
      // 先走到球面上并停一会儿，再走出来；半径同时收缩
      const outward = smoothstep(0, 0.55, local);
      const farther = smoothstep(0.76, 1, local);
      const d = 0.39 + (1 - 0.39) * outward + 0.58 * farther;
      point = { x: DIR.x * d, y: DIR.y * d };
      r = 0.42 - 0.36 * smoothstep(0, 0.72, local);
    }

    paint(g, { point, r, metric: 'euclid', showBall: true });

    const d = radiusOf(point, 'euclid');
    const kind = classify(d);
    readD?.set(d.toFixed(2));
    readKind?.set(KIND_TEXT[kind]);
    readFit?.set(r < 1 - d ? '是' : '否');
  };

  /* ── 第二节：拖着点走 ── */
  const state = { point: { x: 0.62, y: 0.4 } as Vec, r: 0.34, metric: 'euclid' as Metric };
  let liveRoot: SVGGElement | null = null;
  let readLiveD: ReturnType<typeof readout> | null = null;
  let readLiveKind: ReturnType<typeof readout> | null = null;
  let readLiveFit: ReturnType<typeof readout> | null = null;
  let sliderX: ReturnType<typeof slider> | null = null;
  let sliderY: ReturnType<typeof slider> | null = null;

  const clampVec = (p: Vec): Vec => ({
    x: Math.max(-2.15, Math.min(2.15, p.x)),
    y: Math.max(-2.15, Math.min(2.15, p.y)),
  });

  const syncSliders = (): void => {
    sliderX?.set(Number(state.point.x.toFixed(2)));
    sliderY?.set(Number(state.point.y.toFixed(2)));
  };

  const redrawLive = (): void => {
    if (!liveRoot) return;
    const { point, r, metric } = state;
    liveRoot.replaceChildren();
    const g = el('g', {});
    liveRoot.append(g);

    const d = radiusOf(point, metric);
    paint(g, {
      point,
      r,
      metric,
      showBall: true,
      hint:
        metric === 'euclid'
          ? 'S 是欧氏单位球（圆），B(P, r) 也是圆'
          : '换成最大度量：单位球变成正方形，B(P, r) 也跟着变方',
    });

    readLiveD?.set(d.toFixed(2));
    readLiveKind?.set(KIND_TEXT[classify(d)]);
    readLiveFit?.set(ballFits(r, d) ? '是' : '否');
  };

  const setPoint = (next: Vec): void => {
    state.point = snapToSphere(clampVec(next), state.metric);
    syncSliders();
    redrawLive();
  };

  return lesson(
    {
      title: '球能塞进去吗',
      intro: '「内点」不是「看起来在中间」，而是「存在一个球，整个落在集合里」。',
      seconds: [3.8, 4.6],
      captions: [
        '球从小长到大：只要还整个落在 S 里，P 就是内点。',
        'P 走到边界上：球缩得再小也会跨出去 —— 这就是边界点。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '单位球 S、中心 P 与半径 r 的开球',
        });
        root = el('g', {});
        svg.append(root);
        host.append(svg);
        draw(0);
      },
      mountPanel(host) {
        card(host, {
          title: '开球',
          body: '以 P 为心、r 为半径的开球，就是离 P 不到 r 的所有点。',
          formula: 'B(P,r)=\\{q:\\ d(q,P)<r\\}',
        });
        readD = readout(host, { label: 'd(P, O)' });
        readKind = readout(host, { label: 'P 是哪一种点' });
        readFit = readout(host, { label: '这个球 ⊂ S 吗' });
        hint(host, '$S=\\{d(q,O)<1\\}$ 不含球面，所以它是开集；补上球面就变成闭集。');
      },
      update(t) {
        draw(t);
      },
    },
    {
      title: '把点拖过去',
      intro: '拖动 P（或用滑杆）：位置一变，内点、边界点、外点的判定跟着变。',
      captions: ['拖动 P，或用滑杆；越靠近球面会吸附上去，方便你停在边界上。'],
      columns: 1,
      mountFigure(host) {
        const svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '拖动点 P 判断它属于内点、边界点还是外点',
        });
        svg.setAttribute('tabindex', '0');
        svg.setAttribute('style', 'touch-action:none;cursor:grab;outline:none');
        liveRoot = el('g', {});
        svg.append(liveRoot);
        host.append(svg);

        const toWorld = (event: PointerEvent): Vec => {
          const rect = svg.getBoundingClientRect();
          const sx = ((event.clientX - rect.left) / rect.width) * W;
          const sy = ((event.clientY - rect.top) / rect.height) * H;
          return { x: (sx - CX) / K, y: (CY - sy) / K };
        };

        let dragging = false;
        svg.addEventListener('pointerdown', (event) => {
          dragging = true;
          svg.setPointerCapture(event.pointerId);
          svg.style.cursor = 'grabbing';
          setPoint(toWorld(event));
        });
        svg.addEventListener('pointermove', (event) => {
          if (!dragging) return;
          setPoint(toWorld(event));
        });
        const stop = (): void => {
          dragging = false;
          svg.style.cursor = 'grab';
        };
        svg.addEventListener('pointerup', stop);
        svg.addEventListener('pointercancel', stop);
        svg.addEventListener('dblclick', () => {
          state.point = { x: 0.62, y: 0.4 };
          syncSliders();
          redrawLive();
        });
        svg.addEventListener('keydown', (event) => {
          const step = event.shiftKey ? 0.2 : 0.05;
          const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
          const dy = event.key === 'ArrowDown' ? -step : event.key === 'ArrowUp' ? step : 0;
          if (dx === 0 && dy === 0) return;
          event.preventDefault();
          setPoint({ x: state.point.x + dx, y: state.point.y + dy });
        });

        redrawLive();
      },
      mountPanel(host) {
        sliderX = slider(host, {
          label: 'P 的横坐标 x',
          min: -2.15,
          max: 2.15,
          step: 0.01,
          value: state.point.x,
          format: (v) => v.toFixed(2),
          onInput(value) {
            setPoint({ x: value, y: state.point.y });
          },
        });
        sliderY = slider(host, {
          label: 'P 的纵坐标 y',
          min: -2.15,
          max: 2.15,
          step: 0.01,
          value: state.point.y,
          format: (v) => v.toFixed(2),
          onInput(value) {
            setPoint({ x: state.point.x, y: value });
          },
        });
        slider(host, {
          label: '球半径 r',
          min: 0.05,
          max: 1.4,
          step: 0.01,
          value: state.r,
          format: (v) => v.toFixed(2),
          onInput(value) {
            state.r = value;
            redrawLive();
          },
        });
        toggle(host, {
          label: '换成 d∞（最大度量）',
          onChange(checked) {
            state.metric = checked ? 'max' : 'euclid';
            state.point = snapToSphere(state.point, state.metric);
            syncSliders();
            redrawLive();
          },
        });
        readLiveD = readout(host, { label: 'd(P, O)' });
        readLiveKind = readout(host, { label: 'P 是哪一种点' });
        readLiveFit = readout(host, { label: '这个球 ⊂ S 吗' });
        hint(host, '内点只看「是否存在」某个小球；球画多大，只是让你看得见。');
        redrawLive();
      },
      update() {
        /* 无时间轴：由拖拽与滑杆驱动 */
      },
    },
  );
}
