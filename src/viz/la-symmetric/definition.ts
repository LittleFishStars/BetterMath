/**
 * 对称多项式与韦达定理
 *
 * 一句话：多项式只认「哪几个数是根」，不认谁排在前面 —— 展开之后留下的
 * 三个系数，正好是根的三个基本对称多项式（差一个符号）。
 *
 * 第一节用 1、2、3 三个根走一遍：曲线 → 展开 → 换顺序 → 数 e₁、e₂、e₃。
 * 第二节把根拖来拖去，系数跟着变，但「交换根」时一个都不变。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { degree, elementary, evaluate, fromRoots, polyText, type Poly } from './math';

const ROOTS = [1, 2, 3];
const F: Poly = fromRoots(ROOTS);
const E = elementary(ROOTS);

const SECONDS = [3.0, 3.8, 3.4, 3.2];
const TIMER = timing(SECONDS);
const T_ENDS = TIMER.ends;

const X_DOMAIN: readonly [number, number] = [0, 4];

/** 纵轴视野固定，冲出画面的曲线由裁剪板切掉 */
function clipArea(target: Plot): string {
  const existing = target.svg.querySelector('clipPath');
  if (existing) return existing.id;
  const NS = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(NS, 'defs');
  const clip = document.createElementNS(NS, 'clipPath');
  clip.id = 'viz-clip-sym';
  const rect = document.createElementNS(NS, 'rect');
  const pad = { top: 30, right: 36, bottom: 46, left: 56 };
  rect.setAttribute('x', String(pad.left));
  rect.setAttribute('y', String(pad.top));
  rect.setAttribute('width', String(target.width - pad.left - pad.right));
  rect.setAttribute('height', String(target.height - pad.top - pad.bottom));
  clip.append(rect);
  defs.append(clip);
  target.svg.prepend(defs);
  return clip.id;
}

/** 只写前 count 项，用来让展开式一项一项地出现 */
function prefixText(p: Poly, count: number): string {
  const top = degree(p);
  const parts: string[] = [];
  for (let k = top; k >= 0 && parts.length < count; k -= 1) {
    const coeff = p[k] ?? 0;
    if (Math.abs(coeff) < 1e-9) continue;
    const abs = Math.abs(coeff);
    const body =
      k === 0
        ? String(Math.round(abs * 100) / 100)
        : `${Math.abs(abs - 1) < 1e-9 ? '' : abs}${k === 1 ? 'x' : `x${{ 2: '²', 3: '³', 4: '⁴' }[k] ?? k}`}`;
    parts.push(parts.length === 0 ? `${coeff < 0 ? '−' : ''}${body}` : `${coeff < 0 ? '−' : '+'}${body}`);
  }
  return parts.join(' ');
}

export function createViz() {
  let plot: Plot | null = null;

  const draw = (t: number): void => {
    const target = plot;
    if (!target) return;
    const { index, local } = phaseOf(t, T_ENDS);

    const swap = index === 0 ? 0 : index === 1 ? 0 : index === 2 ? smoothstep(0.15, 0.65, local) : 1;
    const factorLine = index === 2 ? smoothstep(0.5, 0.9, local) : index === 3 ? 1 : 0;
    const vieta = index === 3 ? smoothstep(0.15, 0.6, local) : 0;

    target.clear();
    target.axes({ xLabel: 'x', yLabel: 'y' });
    target.curve((x) => evaluate(F, x), { color: 'var(--bm-chart-line)', width: 3 });

    for (const root of ROOTS) {
      target.dot(root, 0, { r: 5, fill: 'var(--bm-chart-dot)' });
    }

    // 根的名字会换位置：交换之后曲线一分不动
    target.text(lerp(1, 2, swap), 3.4, 'r₁', { anchor: 'middle', size: 15, color: 'var(--bm-accent)' });
    target.text(lerp(2, 1, swap), 2.2, 'r₂', { anchor: 'middle', size: 15, color: 'var(--bm-fg-strong)' });
    target.text(3, 2.2, 'r₃', { anchor: 'middle', size: 15, color: 'var(--bm-fg-strong)' });

    // 顶部：先把未知挂在问号上，展开后一项一项写出来
    if (index === 0) {
      target.textAt(96, 18, 'f(x) = ？  —— 只知道三个根是 1、2、3', {
        size: 14,
        color: 'var(--bm-fg-muted)',
        weight: 500,
      });
    } else {
      const steps = index === 1 ? 1 + [0.2, 0.45, 0.7].filter((edge) => local > edge).length : 4;
      target.textAt(96, 18, `f(x) = ${prefixText(F, Math.min(steps, 4))}`, {
        size: 16,
        color: 'var(--bm-fg-strong)',
        weight: 600,
      });
    }

    // 底部两行：换顺序、以及三个基本对称多项式
    if (factorLine > 0.01) {
      target.textAt(20, 478, '(x−1)(x−2)(x−3) = (x−3)(x−2)(x−1)：顺序换来换去，乘出来一样', {
        size: 14,
        color: 'var(--bm-fg-muted)',
        weight: 500,
      });
    }
    if (vieta > 0.01) {
      const text = `e₁ = ${E[1]}，e₂ = ${E[2]}，e₃ = ${E[3]} —— 系数就是 −e₁、e₂、−e₃`;
      target.textAt(20, 500, text, { size: 14, color: 'var(--bm-accent)', weight: 600 });
    }
  };

  // ── 第二节：根拖来拖去 ─────────────────────────────────────
  let free: Plot | null = null;
  let r1 = 1;
  let r2 = 2;
  let r3 = 3;
  const eReads: Array<ReturnType<typeof readout> | null> = [null, null, null];

  const drawFree = (): void => {
    const target = free;
    if (!target) return;
    const poly = fromRoots([r1, r2, r3]);
    const e = elementary([r1, r2, r3]);

    const clip = clipArea(target);
    target.setDomain([-1.4, 4.4], [-6, 7]);
    target.clear();
    target.axes({ xLabel: 'x', yLabel: 'y' });
    const curve = target.curve((x) => evaluate(poly, x), {
      color: 'var(--bm-chart-line)',
      width: 3,
    });
    curve.setAttribute('clip-path', `url(#${clip})`);

    for (const [value, name] of [
      [r1, 'r₁'],
      [r2, 'r₂'],
      [r3, 'r₃'],
    ] as const) {
      target.dot(value, 0, { r: 5, fill: 'var(--bm-chart-dot)' });
      target.text(value, 0.6, name, { anchor: 'middle', size: 13, color: 'var(--bm-fg-muted)' });
    }

    target.textAt(96, 18, `f(x) = ${polyText(poly)}`, {
      size: 15,
      color: 'var(--bm-fg-strong)',
      weight: 600,
    });
    for (let k = 1; k <= 3; k += 1) {
      eReads[k - 1]?.set(String(Number((e[k] ?? 0).toFixed(2))));
    }
  };

  return lesson(
    {
      title: '三个根，一种多项式',
      intro: '给三个根，反过来就定下了一个多项式。可这三个根谁先谁后，有区别吗？',
      seconds: SECONDS,
      captions: [
        '三个根把曲线钉在 x 轴的三个位置上 —— 只说了位置，还没说式子。',
        '展开：$x^2$ 的系数是 $-(1+2+3)$，常数项是 $-1\\cdot2\\cdot3$。',
        '把两个根的名字换过来：曲线一分不动，系数也一个没变。',
        '三个系数就是 $e_1$、$e_2$、$e_3$（差个符号）—— 韦达定理。',
      ],
      pauseAtSegments: [2],
      // 韦达那条公式比较长，面板放宽一点才排得下
      columns: { count: 1, min: 300 },
      mountFigure(host) {
        plot = new Plot(host, {
          width: 760,
          height: 520,
          xDomain: X_DOMAIN,
          yDomain: [-8, 6],
        });
        draw(0);
      },
      mountPanel(host) {
        card(host, {
          title: '韦达定理',
          body: '展开式的系数全是根的对称函数，所以跟根的顺序无关。',
          formula: '(x-r_1)(x-r_2)(x-r_3)=x^3-e_1x^2+e_2x-e_3',
        });
        hint(host, '$e_1$ 是根的和，$e_2$ 是两两乘积之和，$e_3$ 是三个根的积。');
        draw(0);
      },
      update(t) {
        draw(t);
      },
    },
    {
      title: '把根拖来拖去',
      captions: ['拖动根：曲线与三个系数一起变；只是换顺序，它们全都不动。'],
      columns: 1,
      mountFigure(host) {
        free = new Plot(host, {
          width: 760,
          height: 470,
          xDomain: [-1.4, 4.4],
          yDomain: [-10, 10],
        });
        drawFree();
      },
      mountPanel(host) {
        let swapBtn: ReturnType<typeof toggle> | null = null;
        const r1h = slider(host, {
          label: '根 r₁',
          min: 0,
          max: 3,
          step: 0.1,
          value: r1,
          format: (v) => v.toFixed(1),
          onInput(value) {
            r1 = value;
            drawFree();
          },
        });
        const r2h = slider(host, {
          label: '根 r₂',
          min: 0,
          max: 3,
          step: 0.1,
          value: r2,
          format: (v) => v.toFixed(1),
          onInput(value) {
            r2 = value;
            drawFree();
          },
        });
        slider(host, {
          label: '根 r₃',
          min: 0,
          max: 3,
          step: 0.1,
          value: r3,
          format: (v) => v.toFixed(1),
          onInput(value) {
            r3 = value;
            drawFree();
          },
        });
        swapBtn = toggle(host, {
          label: '交换 r₁ ↔ r₂',
          onChange() {
            const hold = r1;
            r1 = r2;
            r2 = hold;
            r1h.set(r1);
            r2h.set(r2);
            drawFree();
            swapBtn?.set(false);
          },
        });
        eReads[0] = readout(host, { label: 'e₁ = r₁+r₂+r₃' });
        eReads[1] = readout(host, { label: 'e₂ = r₁r₂+r₁r₃+r₂r₃' });
        eReads[2] = readout(host, { label: 'e₃ = r₁r₂r₃' });
        hint(host, '点「交换」：$e_1$、$e_2$、$e_3$ 三个读数一动不动 —— 它们是对称的。');
        drawFree();
      },
      update() {
        drawFree();
      },
    },
  );
}
