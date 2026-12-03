/**
 * 因式分解与重因式
 *
 * 一句话：把 f 拆成 (x − r)^m 的乘积，次数相加；而 m ≥ 2 的那些根，
 * 在图上就是「只碰不穿」的位置 —— 切线在那里是水平的。
 *
 * 第一节拿 f = x³ − 3x + 2 = (x−1)²(x+2) 走一遍：整体形状 → 放大看那个「碰」
 * → 导数为 0 → 回到全图数次数。
 * 第二节把根的位置与重数交给读者拖。
 */
import { fmt, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import {
  degree,
  derivative,
  evaluate,
  factorText,
  fromFactors,
  type Poly,
} from './math';

/** x³ − 3x + 2 = (x−1)²(x+2) */
const F: Poly = fromFactors([
  { root: 1, mult: 2 },
  { root: -2, mult: 1 },
]);

const SECONDS = [3.0, 3.6, 3.6, 3.2];
const TIMER = timing(SECONDS);
const T_ENDS = TIMER.ends;

const FULL_X: readonly [number, number] = [-2.5, 2.1];
const FULL_Y: readonly [number, number] = [-8, 6];
/** 放大到根附近时的缩放比例（1 = 全图） */
const Z_MIN = 0.16;
const ROOT_ZOOM = 1;

/** 以 (1, 0) 为中心按 z 缩放坐标范围 */
function zoomed(range: readonly [number, number], center: number, z: number): [number, number] {
  return [center + (range[0] - center) * z, center + (range[1] - center) * z];
}

/**
 * 给绘图区装一块裁剪板：纵轴视野固定时，曲线冲出边界的那一段应该被切掉，
 * 而不是画到画布外面去。
 */
function clipArea(target: Plot): string {
  const existing = target.svg.querySelector('clipPath');
  if (existing) return existing.id;
  const NS = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(NS, 'defs');
  const clip = document.createElementNS(NS, 'clipPath');
  clip.id = 'viz-clip-fact';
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

/** 带淡入的世界坐标文字：Plot.text 不支持透明度，这里自己建一个 */
function addLabel(
  target: Plot,
  x: number,
  y: number,
  content: string,
  options: { anchor?: 'start' | 'middle' | 'end'; size?: number; color?: string; opacity: number },
): void {
  if (options.opacity <= 0.01) return;
  const node = el('text', {
    x: target.sx(x),
    y: target.sy(y),
    'text-anchor': options.anchor ?? 'middle',
    'font-size': options.size ?? 14,
    fill: options.color ?? 'var(--bm-fg-strong)',
    opacity: options.opacity,
  });
  node.textContent = content;
  target.root.append(node);
}

export function createViz() {
  let plot: Plot | null = null;

  const draw = (t: number): void => {
    const target = plot;
    if (!target) return;
    const { index, local } = phaseOf(t, T_ENDS);

    // 缩放进度：第二幕进、第三幕停、第四幕出
    const z =
      index === 0
        ? 1
        : index === 1
          ? lerp(1, Z_MIN, smoothstep(0.05, 0.75, local))
          : index === 2
            ? Z_MIN
            : lerp(Z_MIN, 1, smoothstep(0, 0.45, local));

    target.setDomain(zoomed(FULL_X, ROOT_ZOOM, z), zoomed(FULL_Y, 0, z));

    const dots = index === 0 ? smoothstep(0.1, 0.45, local) : 1;
    const tangentAt1 = index === 2 ? smoothstep(0.15, 0.6, local) : index === 3 ? 1 : 0;
    const tangentAt2 = index === 3 ? smoothstep(0.4, 0.78, local) : 0;
    const factors = index === 3 ? smoothstep(0.55, 0.9, local) : 0;

    target.clear();
    target.axes({ xLabel: 'x', yLabel: 'y' });
    target.curve((x) => evaluate(F, x), { color: 'var(--bm-chart-line)', width: 3 });

    // 两个根
    if (dots > 0.01) {
      target.dot(1, 0, { r: 5.5, fill: 'var(--bm-chart-dot)', opacity: dots });
      // 放大后 −2 已经在画面外，别把点画到画布外面
      if (z > 0.85) target.dot(-2, 0, { r: 5.5, fill: 'var(--bm-chart-dot)', opacity: dots });
      if (index === 0) {
        target.text(1.12, 1.1, '碰一下就回头', {
          anchor: 'start',
          size: 13,
          color: 'var(--bm-fg-muted)',
        });
        target.text(-2.12, 1.2, '直接穿过去', { anchor: 'end', size: 13, color: 'var(--bm-fg-muted)' });
      }
    }

    // 重根处：切线水平，和 x 轴重合
    if (tangentAt1 > 0.01) {
      const half = 0.7 * z;
      target.segment([1 - half, 0], [1 + half, 0], {
        color: 'var(--bm-accent)',
        width: 3.4,
        opacity: tangentAt1,
      });
    }
    // 单根处：切线斜着穿过
    if (tangentAt2 > 0.01) {
      target.segment([-2.45, -4.05], [-1.6, 3.6], {
        color: 'var(--bm-chart-outline)',
        width: 2,
        dash: '7 5',
        opacity: tangentAt2,
      });
      target.text(-1.55, 4.2, '斜率 9', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
    }

    // 因式标签：次数 2 + 1 = 3
    addLabel(target, 1.1, -1.6, factorText(1, 2), {
      anchor: 'start',
      size: 15,
      color: 'var(--bm-accent)',
      opacity: factors,
    });
    addLabel(target, -2.14, -2.2, factorText(-2, 1), {
      anchor: 'end',
      size: 15,
      opacity: factors,
    });

    // 放大提示用屏幕坐标：不随缩放跑掉
    if (index === 1 || index === 2) {
      target.textAt(24, 20, `放大 ${(1 / Z_MIN).toFixed(1)} 倍：根附近像抛物线`, {
        size: 13,
        color: 'var(--bm-fg-muted)',
        weight: 500,
      });
    }
  };

  // ── 第二节：自己摆根与重数 ─────────────────────────────────
  let free: Plot | null = null;
  let r1 = 1;
  let mult = 2;
  let r2 = -2;
  let slopeRead: ReturnType<typeof readout> | null = null;
  let degRead: ReturnType<typeof readout> | null = null;

  const drawFree = (): void => {
    const target = free;
    if (!target) return;
    const poly = fromFactors([
      { root: r1, mult },
      { root: r2, mult: 1 },
    ]);
    const slope = evaluate(derivative(poly), r1);

    // 纵轴固定，曲线冲出画面的部分由裁剪板切掉 —— 这样「越平」才看得出来
    const clip = clipArea(target);
    target.setDomain([-3, 3], [-9, 12]);
    target.clear();
    target.axes({ xLabel: 'x', yLabel: 'y' });
    const curve = target.curve((x) => evaluate(poly, x), {
      color: 'var(--bm-chart-line)',
      width: 3,
    });
    curve.setAttribute('clip-path', `url(#${clip})`);

    // 两个根的位置
    target.dot(r1, 0, { r: 5.5, fill: 'var(--bm-chart-dot)' });
    target.dot(r2, 0, { r: 4.5, fill: 'var(--bm-chart-dot)' });

    // r1 处的切线：重数 ≥ 2 时它正好躺平
    const span = 0.55;
    target.segment([r1 - span, -slope * span], [r1 + span, slope * span], {
      color: slope === 0 ? 'var(--bm-accent)' : 'var(--bm-chart-outline)',
      width: 2.4,
      ...(slope === 0 ? {} : { dash: '6 5' }),
    });

    slopeRead?.set(fmt(slope, 2));
    degRead?.set(String(degree(poly)));
  };

  return lesson(
    {
      title: '一个碰，一个穿',
      intro: 'x³ − 3x + 2 在 x = −2 穿过去，在 x = 1 只碰一下 —— 同样都是根。',
      seconds: SECONDS,
      captions: [
        '两个根，两种手感：一个穿过去，一个碰一下。',
        '放大到 x = 1 附近：它贴住轴再回头，像一条抛物线。',
        '贴住意味着切线水平 —— 导数在那里也是 0。',
        '$x^3-3x+2=(x-1)^2(x+2)$：重数 2 + 1 = 3，正好是次数。',
      ],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 760,
          height: 470,
          xDomain: FULL_X,
          yDomain: FULL_Y,
        });
        draw(0);
      },
      mountPanel(host) {
        card(host, {
          title: '唯一分解',
          body: '次数相加就是总次数；相差一个常数倍的分解算同一个。',
          formula: 'x^3-3x+2=(x-1)^2(x+2)',
        });
        readout(host, { label: '在重根处', value: 'f(1) = 0，f′(1) = 0' });
        hint(host, '重根 $\\Leftrightarrow$ $f$ 与 $f\'$ 有公共根；这里公共的正是 $x-1$。');
        draw(0);
      },
      update(t) {
        draw(t);
      },
    },
    {
      title: '自己摆一个重根',
      captions: ['把重数调到 2 以上，$r_1$ 处的切线立刻躺平。'],
      columns: 1,
      mountFigure(host) {
        free = new Plot(host, {
          width: 760,
          height: 470,
          xDomain: [-3, 3],
          yDomain: [-10, 10],
        });
        drawFree();
      },
      mountPanel(host) {
        card(host, {
          title: '重数写在指数上',
          body: '重数每加 1，总次数加 1，曲线在根上就更平一点。',
          formula: 'f=(x-r_1)^m(x-r_2)',
        });
        slider(host, {
          label: '第一个根 r₁',
          min: -2,
          max: 2,
          step: 0.1,
          value: r1,
          format: (v) => v.toFixed(1),
          onInput(value) {
            r1 = value;
            drawFree();
          },
        });
        slider(host, {
          label: '重数 m',
          min: 1,
          max: 3,
          step: 1,
          value: mult,
          format: (v) => v.toFixed(0),
          onInput(value) {
            mult = value;
            drawFree();
          },
        });
        slider(host, {
          label: '第二个根 r₂',
          min: -2,
          max: 2,
          step: 0.1,
          value: r2,
          format: (v) => v.toFixed(1),
          onInput(value) {
            r2 = value;
            drawFree();
          },
        });
        slopeRead = readout(host, { label: 'r₁ 处的切线斜率' });
        degRead = readout(host, { label: '总次数' });
        hint(host, '$m=1$ 时切线斜着穿过去；$m\\ge 2$ 时斜率变成 $0$。');
        drawFree();
      },
      update() {
        drawFree();
      },
    },
  );
}
