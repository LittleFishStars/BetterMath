/**
 * 环同态与同构
 *
 * 一句话：同态把环里的元素按「核」折叠 —— 折到 0 的那一堆是核，
 * 剩下的每个位置是像，两者只差一个商。
 *
 * 第一节（3 幕）：f: Z → Z/nZ，x ↦ x mod n。
 *   数轴上的整数沿直线折到环上，同余类的点落进同一个位置。
 * 第二节（交互）：调模数 n、切换「只看 2Z」，
 *   核与像跟着变；2Z 的像是偶数，是真子环 —— 同态不必满射。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { el } from '../svg';
import { image, kernel, mod, residueColor, ringPoint } from './math';

const TIMER_A = timing([2.6, 4.2, 3.6]);

const VIEW_W = 760;
const VIEW_H = 470;

/** 环：圆心与半径 */
const RING = { cx: 380, cy: 158, r: 104 } as const;
/** 数轴：y 与左右端点 */
const AXIS = { y: 412, x0: 66, x1: 694 } as const;

const text = (
  x: number,
  y: number,
  content: string,
  options: {
    anchor?: 'start' | 'middle' | 'end';
    size?: number;
    color?: string;
    weight?: number;
  } = {},
): SVGTextElement => {
  const node = el('text', {
    x,
    y,
    'text-anchor': options.anchor ?? 'middle',
    class: 'kit-plot__text',
    'font-size': options.size ?? 15,
    'font-weight': options.weight ?? 500,
    fill: options.color ?? 'var(--bm-fg-default)',
  });
  node.textContent = content;
  return node;
};

const newFigure = (label: string): { svg: SVGSVGElement; layer: SVGGElement } => {
  const svg = el('svg', {
    class: 'viz__plot',
    viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
    role: 'img',
    'aria-label': label,
  });
  const layer = el('g', {});
  svg.append(layer);
  return { svg, layer };
};

/** 数轴上第 i 个整数的横坐标（共 count 个） */
const axisX = (i: number, count: number): number =>
  AXIS.x0 + ((AXIS.x1 - AXIS.x0) * i) / Math.max(1, count - 1);

interface PaintOptions {
  n: number;
  /** 0 = 全在数轴上，1 = 全折到环上 */
  fold: number;
  showKernel: boolean;
  showImage: boolean;
  /** 只看 2 的倍数（定义域缩到 2Z） */
  twoZ: boolean;
}

/** 画「数轴 + 环 + 折叠」的整幅图 */
const paint = (layer: SVGGElement, options: PaintOptions): void => {
  layer.replaceChildren();
  const { n, fold } = options;
  const count = Math.max(2, n * 2);
  const axisAlpha = 1 - fold * 0.7;

  // ── 环：n 个位置 ──────────────────────────────
  const ringAlpha = smoothstep(0, 0.35, fold);
  const ringPts = Array.from({ length: n }, (_, k) => ringPoint(k, n, RING.cx, RING.cy, RING.r));
  layer.append(
    el('circle', {
      cx: RING.cx,
      cy: RING.cy,
      r: RING.r,
      fill: 'none',
      stroke: 'var(--bm-chart-outline)',
      'stroke-width': 1.6,
      opacity: ringAlpha,
    }),
  );
  ringPts.forEach((point, k) => {
    const inImage = options.showImage && image(
      Array.from({ length: count }, (_, i) => i),
      n,
    ).includes(k);
    layer.append(
      el('circle', {
        cx: point.x,
        cy: point.y,
        r: 9,
        fill: residueColor(k, n),
        opacity: ringAlpha * (inImage ? 1 : 0.28),
      }),
    );
    const label = text(
      point.x + (point.x - RING.cx) * 0.32,
      point.y + (point.y - RING.cy) * 0.32 + 5,
      String(k),
      { size: 14, color: 'var(--bm-fg-strong)', weight: 600 },
    );
    // 数字跟着环一起淡入：幕 0 只有数轴，不该有悬空的余类标签
    label.setAttribute('opacity', String(ringAlpha));
    layer.append(label);
    if (options.showImage && inImage) {
      layer.append(
        el('circle', {
          cx: point.x,
          cy: point.y,
          r: 13,
          fill: 'none',
          stroke: 'var(--bm-accent)',
          'stroke-width': 1.4,
          opacity: ringAlpha * 0.55,
        }),
      );
    }
  });
  // 环心：像的标注
  if (options.showImage && fold > 0.3) {
    layer.append(
      text(RING.cx, RING.cy + 6, 'im f', {
        size: 14,
        color: 'var(--bm-fg-muted)',
        weight: 500,
      }),
    );
  }

  // ── 数轴 ──────────────────────────────────────
  layer.append(
    el('line', {
      x1: AXIS.x0,
      y1: AXIS.y,
      x2: AXIS.x1,
      y2: AXIS.y,
      stroke: 'var(--bm-chart-axis)',
      'stroke-width': 1.4,
      opacity: axisAlpha,
    }),
  );

  // ── 整数点：从数轴折到环上 ────────────────────
  for (let i = 0; i < count; i += 1) {
    if (options.twoZ && i % 2 !== 0) continue;
    const cls = mod(i, n);
    const target = ringPoint(cls, n, RING.cx, RING.cy, RING.r);
    const x = axisX(i, count) + (target.x - axisX(i, count)) * fold;
    const y = AXIS.y + (target.y - AXIS.y) * fold;
    const onKernel = options.showKernel && cls === 0;
    const fade = 1 - smoothstep(0.7, 1, fold) * 0.25;

    layer.append(
      el('circle', {
        cx: x,
        cy: y,
        r: onKernel ? 7 : 5,
        fill: residueColor(cls, n),
        opacity: fade,
      }),
    );
    // 数轴上的刻度文字（折过去之前才显示）
    if (fold < 0.55) {
      layer.append(
        text(axisX(i, count), AXIS.y + 24, String(i), {
          size: 12,
          color: 'var(--bm-fg-muted)',
          weight: 400,
        }),
      );
    }
    if (onKernel && fold > 0.55) {
      layer.append(
        el('circle', {
          cx: x,
          cy: y,
          r: 13,
          fill: 'none',
          stroke: 'var(--bm-accent)',
          'stroke-width': 2,
          opacity: fade,
        }),
      );
    }
  }

  // 核的说明
  if (options.showKernel && fold > 0.55) {
    const top = ringPoint(0, n, RING.cx, RING.cy, RING.r);
    layer.append(
      text(top.x, top.y - 30, 'ker f = nZ', {
        size: 14,
        color: 'var(--bm-fg-strong)',
        weight: 600,
      }),
    );
  }
};

export function createViz() {
  // 第一节
  let figA: { svg: SVGSVGElement; layer: SVGGElement } | null = null;

  // 第二节
  const state = { n: 6, twoZ: false };
  let figB: { svg: SVGSVGElement; layer: SVGGElement } | null = null;
  let readsB: {
    kernel: ReturnType<typeof readout>;
    image: ReturnType<typeof readout>;
    surj: ReturnType<typeof readout>;
  } | null = null;

  const foldOf = (t: number): number => {
    const { index, local } = phaseOf(t, TIMER_A.ends);
    if (index === 0) return 0;
    if (index === 1) return smoothstep(0.04, 0.86, local);
    return 1;
  };

  const drawA = (t: number): void => {
    const fig = figA;
    if (!fig) return;
    const { index } = phaseOf(t, TIMER_A.ends);
    paint(fig.layer, {
      n: 6,
      fold: foldOf(t),
      showKernel: index >= 2,
      showImage: index >= 2,
      twoZ: false,
    });
  };

  const drawB = (): void => {
    const fig = figB;
    if (!fig) return;
    const { n, twoZ } = state;
    const domain = Array.from({ length: n * 2 }, (_, i) => i).filter(
      (i) => !twoZ || i % 2 === 0,
    );
    const ker = kernel(domain, n);
    const img = image(domain, n);

    paint(fig.layer, {
      n,
      fold: 1,
      showKernel: true,
      showImage: true,
      twoZ,
    });

    readsB?.kernel.set(ker.length > 0 ? `{${ker.slice(0, 3).join(', ')}, …}` : '∅');
    readsB?.image.set(`{${img.join(', ')}}`);
    readsB?.surj.set(img.length === n ? `满射，${n} 个` : `真子环，${img.length} 个`);
  };

  return lesson(
    {
      title: '同态把环折叠起来',
      intro: '取模是一个环同态：它把无穷多个整数压到有限个余类上。',
      seconds: [2.6, 4.2, 3.6],
      captions: [
        '数轴上的整数，同余的数归作一类。',
        '每个整数都折到环上，$n$ 个位置正好对应 $n$ 个余类。',
        '折到 0 的整数是核 $n\\mathbb{Z}$，环上全部位置是像。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        figA = newFigure('整数沿同态折到模 n 的环上');
        host.append(figA.svg);
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '取模同态',
          body: '把 $\\mathbb{Z}$ 压到 $\\mathbb{Z}/n\\mathbb{Z}$ 上，核是 $n\\mathbb{Z}$。',
          formula: 'f(x)=x\\bmod n,\\quad \\ker f=n\\mathbb{Z}',
        });
        hint(host, '$f(a+b)=f(a)+f(b)$，$f(ab)=f(a)f(b)$，$f(1)=1$。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '核与像',
      intro: '改模数，或者把定义域缩到 $2\\mathbb{Z}$ —— 像就不再是整环。',
      captions: ['$\\mathbb{Z}/\\ker f\\cong\\operatorname{im}f$；不满射时像是真子环。'],
      columns: 1,
      mountFigure(host) {
        figB = newFigure('模 n 环上的核与像');
        host.append(figB.svg);
        drawB();
      },
      mountPanel(host) {
        card(host, {
          title: '基本定理',
          body: '商掉核，剩下的就和像同构。',
          formula: '\\mathbb{Z}/n\\mathbb{Z}\\;\\cong\\;\\operatorname{im}f',
        });
        readsB = {
          kernel: readout(host, { label: 'ker f 的前几项' }),
          image: readout(host, { label: 'im f' }),
          surj: readout(host, { label: '像的大小' }),
        };
        slider(host, {
          label: '模数 n',
          min: 2,
          max: 12,
          step: 1,
          value: state.n,
          format: (value) => String(value),
          onInput(value) {
            state.n = Math.round(value);
            drawB();
          },
        });
        toggle(host, {
          label: '只看 2Z',
          value: state.twoZ,
          onChange(value) {
            state.twoZ = value;
            drawB();
          },
        });
        hint(host, '缩到 $2\\mathbb{Z}$ 后像只剩偶数，是 $\\mathbb{Z}/n\\mathbb{Z}$ 的真子环。');
        drawB();
      },
      update() {
        // 无时间轴：滑杆与开关驱动
      },
    },
  );
}
