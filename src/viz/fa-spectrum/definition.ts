/**
 * 谱与预解集
 *
 * 一句话：λI−T 不可逆的那些 λ 组成谱。有限维里谱就是特征值；
 * 无限维还会多出整整一段连续谱 —— 谱内每一点都使 λI−T 不可逆，却没有一个是特征值。
 *
 * 第一节（有限维，2 幕）：A = [[2,1],[1,2]]。
 *   幕 1：λ 从 2.6 滑到 1.2，避开特征值 1 与 3，单位圆被压成椭圆，det ≠ 0，始终可逆；
 *   幕 2：拖 λ 逼近 1 或 3 —— 椭圆塌成线段、det → 0、‖(λI−A)⁻¹‖ = 1/dist 炸开，
 *         det 的两个零点就是谱，也就是两个特征值。
 * 第二节（无限维，3 幕）：乘法算子 (Tf)(t) = t·f(t)。
 *   幕 1：λ 从区间外滑进 [0,1]，预解范数 1/dist 发散；
 *   幕 2：谱内没有特征函数 —— 窄方波 f_ε 是单位向量，残差 ε/√3 → 0，却没有极限；
 *   幕 3：两张谱对照：{1,3} 两个孤立点 vs 一整段 [0,1]。
 */
import { clamp, fmt, lerp, smoothstep, timing, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import type { VizContext, VizDefinition } from '../types';
import {
  CONTINUOUS_SPECTRUM,
  EIGENFUNCTION_COUNT,
  FINITE_SPECTRUM,
  detShift,
  distanceToFiniteSpectrum,
  distanceToSpectrum,
  imageArea,
  imageOfCircle,
  inContinuousSpectrum,
  invertible,
  kernelDirection,
  nearEigenResidual,
  resolventNorm,
  resolventNormFinite,
  testBumpValue,
  type Vec2,
} from './math';

const W = 720;
const H = 470;

const P1_SECONDS = [3.8, 6.0] as const;
const P1 = timing([...P1_SECONDS]);
const P2_SECONDS = [4.2, 4.8, 3.8] as const;
const P2 = timing([...P2_SECONDS]);

/* ───────── 第一节：左边是平面，右边是 det 与预解范数 ───────── */

const PLANE = { cx: 208, cy: 226, unit: 45 };

const px = (x: number): number => PLANE.cx + x * PLANE.unit;
const py = (y: number): number => PLANE.cy - y * PLANE.unit;

const COL = { left: 424, right: 694 } as const;
const DET_BOX = { top: 96, bottom: 250 } as const;
const NORM_BOX = { top: 292, bottom: 392 } as const;
const AXIS1_Y = 416;

const LAM1 = [-0.4, 4.4] as const;
const DET_RANGE = [-1.6, 5.6] as const;
const NORM1_MAX = 8;

const l1x = (lambda: number): number =>
  COL.left + ((lambda - LAM1[0]) / (LAM1[1] - LAM1[0])) * (COL.right - COL.left);

const detY = (value: number): number =>
  DET_BOX.bottom -
  ((value - DET_RANGE[0]) / (DET_RANGE[1] - DET_RANGE[0])) * (DET_BOX.bottom - DET_BOX.top);

/** 只是线性映射；超出范围的部分交给 clipPath 裁掉，不要夹成假平台 */
const n1y = (value: number): number =>
  NORM_BOX.bottom - (value / NORM1_MAX) * (NORM_BOX.bottom - NORM_BOX.top);

/* ───────── 第二节：谱带 + 预解范数 / 近似特征函数 ───────── */

const LAM2 = [-0.75, 1.85] as const;
const AX2_Y = 208;
const BAND = { top: 152, bottom: 188 } as const;
const NORM2 = { top: 258, bottom: 396 } as const;
const NORM2_MAX = 8;

const l2x = (lambda: number): number =>
  84 + ((lambda - LAM2[0]) / (LAM2[1] - LAM2[0])) * (690 - 84);

const n2y = (value: number): number =>
  NORM2.bottom - (value / NORM2_MAX) * (NORM2.bottom - NORM2.top);

const BUMP = { left: 118, right: 668, top: 262, bottom: 392 } as const;
const BUMP_MAX = 8;

const tToPx = (t: number): number => BUMP.left + t * (BUMP.right - BUMP.left);
const fToPx = (f: number): number =>
  BUMP.bottom - (Math.min(f, BUMP_MAX) / BUMP_MAX) * (BUMP.bottom - BUMP.top);

/* ───────── 小工具 ───────── */

interface TextOptions {
  size?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
}

function label(x: number, y: number, content: string, options: TextOptions = {}): SVGTextElement {
  const node = el('text', {
    x,
    y,
    'text-anchor': options.anchor ?? 'middle',
    'font-size': options.size ?? 12,
    fill: options.fill ?? 'var(--bm-fg-muted)',
    class: 'kit-plot__text',
  });
  if (options.weight) node.setAttribute('font-weight', String(options.weight));
  node.textContent = content;
  return node;
}

/** 平面坐标里的闭合多边形 path */
function planePath(points: readonly Vec2[]): string {
  const body = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${px(p.x).toFixed(2)} ${py(p.y).toFixed(2)}`)
    .join(' ');
  return `${body} Z`;
}

const UNIT_CIRCLE: readonly Vec2[] = Array.from({ length: 97 }, (_, i) => {
  const angle = (i / 96) * Math.PI * 2;
  return { x: Math.cos(angle), y: Math.sin(angle) };
});

/**
 * 预解范数曲线：遇到谱点（Infinity）就断开，避免连出一条假竖线。
 * y 映射内部已做夹取，靠 clipPath 裁掉越过顶部的那一段。
 */
function normPath(
  from: number,
  to: number,
  value: (x: number) => number,
  mapX: (x: number) => number,
  mapY: (v: number) => number,
  steps = 240,
): string {
  let d = '';
  let pen = false;
  for (let i = 0; i <= steps; i += 1) {
    const x = from + ((to - from) * i) / steps;
    const v = value(x);
    if (!Number.isFinite(v)) {
      pen = false;
      continue;
    }
    d += `${pen ? 'L' : 'M'} ${mapX(x).toFixed(2)} ${mapY(v).toFixed(2)} `;
    pen = true;
  }
  return d.trim();
}

const LAM1_SAMPLES: readonly number[] = Array.from(
  { length: 241 },
  (_, i) => LAM1[0] + ((LAM1[1] - LAM1[0]) * i) / 240,
);

/** 带 defs/clipPath 的 svg：两个 part 同时在 DOM 里，id 必须各不相同 */
function plotSvg(ariaLabel: string, clips: readonly { id: string; box: readonly [number, number, number, number] }[]): SVGSVGElement {
  const svg = el('svg', {
    class: 'viz__plot',
    viewBox: `0 0 ${W} ${H}`,
    role: 'img',
    'aria-label': ariaLabel,
  });
  if (clips.length > 0) {
    const defs = el('defs', {});
    for (const { id, box } of clips) {
      const [x, y, w, h] = box;
      const clip = el('clipPath', { id });
      clip.append(el('rect', { x, y, width: w, height: h }));
      defs.append(clip);
    }
    svg.append(defs);
  }
  return svg;
}

export function createSpectrumViz(): VizDefinition {
  /* 第一节状态 */
  let finiteLayer: SVGGElement | null = null;
  let finiteCtx: VizContext | null = null;
  let finiteSlider: ReturnType<typeof slider> | null = null;
  let userLambda = 0.5;
  let finiteReads: {
    det: ReturnType<typeof readout>;
    norm: ReturnType<typeof readout>;
    verdict: ReturnType<typeof readout>;
  } | null = null;

  /* 第二节状态 */
  let contLayer: SVGGElement | null = null;
  let contCtx: VizContext | null = null;
  let contSlider: ReturnType<typeof slider> | null = null;
  let userLambda2 = 0.4;
  let contReads: {
    distance: ReturnType<typeof readout>;
    norm: ReturnType<typeof readout>;
    eigen: ReturnType<typeof readout>;
  } | null = null;

  /* ══════════════ 第一节：有限维 ══════════════ */

  const drawFinite = (phase: Phase): void => {
    const g = finiteLayer;
    if (!g) return;

    const lambda =
      phase.index === 0 ? lerp(2.6, 0.5, smoothstep(0.12, 0.88, phase.local)) : userLambda;
    // 幕内的 λ 就是「用户设定的 λ」：图形、滑杆、读数必须同一个来源
    if (phase.index === 0) userLambda = lambda;
    finiteSlider?.set(Number(lambda.toFixed(2)));

    const det = detShift(lambda);
    const singular = !invertible(lambda);
    const resNorm = resolventNormFinite(lambda);
    const kernel = kernelDirection(lambda, 0.16);
    g.replaceChildren();

    /* —— 左：单位圆与它的像 —— */
    const grid = el('g', {});
    for (let v = -3; v <= 3; v += 1) {
      grid.append(
        el('line', { x1: px(v), y1: py(3.2), x2: px(v), y2: py(-3.2), class: 'kit-plot__grid' }),
        el('line', { x1: px(-3.2), y1: py(v), x2: px(3.2), y2: py(v), class: 'kit-plot__grid' }),
      );
    }
    g.append(grid);
    g.append(
      el('line', { x1: px(-3.2), y1: py(0), x2: px(3.2), y2: py(0), class: 'viz__axis' }),
      el('line', { x1: px(0), y1: py(3.2), x2: px(0), y2: py(-3.2), class: 'viz__axis' }),
    );

    g.append(
      el('path', {
        d: planePath(UNIT_CIRCLE),
        fill: 'none',
        stroke: 'var(--bm-chart-outline)',
        'stroke-width': 1.4,
        'stroke-dasharray': '6 6',
        opacity: 0.85,
      }),
    );

    const image = imageOfCircle(lambda);
    const appear = phase.index === 0 ? smoothstep(0, 0.55, phase.local) : 1;
    g.append(
      el('path', {
        d: planePath(image),
        fill: 'var(--bm-chart-fill)',
        stroke: 'var(--bm-chart-line)',
        'stroke-width': singular ? 3.4 : 2.2,
        'stroke-linejoin': 'round',
        opacity: 0.3 + 0.6 * appear,
      }),
    );

    // 谱点处像塌成线段：把「哪条线是像」标清楚，不然会跟核方向看成叉
    if (singular) {
      const far = image.reduce((a, b) => (Math.hypot(a.x, a.y) >= Math.hypot(b.x, b.y) ? a : b));
      g.append(
        label(px(far.x) + 6, py(far.y) + 4, '像：塌成线段', {
          size: 11,
          anchor: far.x > 0 ? 'start' : 'end',
          fill: 'var(--bm-fg-strong)',
        }),
      );
    }

    // 被压得最扁 / 被压成 0 的方向：核方向
    if (kernel) {
      const kernelLine = el('line', {
        x1: px(-1.9 * kernel.x),
        y1: py(-1.9 * kernel.y),
        x2: px(1.9 * kernel.x),
        y2: py(1.9 * kernel.y),
        stroke: 'var(--bm-chart-dot)',
        'stroke-width': 1.8,
        'stroke-linecap': 'round',
        'stroke-dasharray': '6 6',
        opacity: singular ? 0.85 : 0.6,
      });
      g.append(
        kernelLine,
        label(px(1.9 * kernel.x) + 6, py(1.9 * kernel.y) + 4, 'ker：被压成 0 的方向', {
          size: 11,
          anchor: 'start',
          fill: 'var(--bm-fg-default)',
        }),
      );
    }

    g.append(
      label(PLANE.cx, 62, '单位圆 → 椭圆', { size: 12, weight: 600, fill: 'var(--bm-fg-strong)' }),
      label(PLANE.cx, 404, `虚线：单位圆　　填充：像，面积 ${fmt(imageArea(lambda), 2)}`, {
        size: 11,
      }),
    );

    /* —— 右上：det(λI−A) —— */
    g.append(
      label(COL.left, DET_BOX.top - 10, 'det(λI−A)', {
        size: 12,
        anchor: 'start',
        fill: 'var(--bm-fg-default)',
      }),
      el('line', { x1: COL.left, y1: detY(0), x2: COL.right, y2: detY(0), class: 'viz__axis' }),
    );

    const detPath = LAM1_SAMPLES.map(
      (v, i) => `${i === 0 ? 'M' : 'L'} ${l1x(v).toFixed(2)} ${detY(detShift(v)).toFixed(2)}`,
    ).join(' ');
    g.append(
      el('path', {
        d: detPath,
        fill: 'none',
        stroke: 'var(--bm-chart-line)',
        'stroke-width': 2.4,
        'stroke-linejoin': 'round',
        'clip-path': 'url(#sp-det-clip)',
      }),
    );

    for (const e of FINITE_SPECTRUM) {
      const near = Math.abs(lambda - e) < 0.16;
      g.append(
        el('line', {
          x1: l1x(e),
          y1: DET_BOX.top,
          x2: l1x(e),
          y2: NORM_BOX.bottom,
          stroke: 'var(--bm-chart-outline)',
          'stroke-width': 1,
          'stroke-dasharray': '4 6',
          opacity: 0.45,
        }),
        el('circle', { cx: l1x(e), cy: detY(0), r: near ? 7 : 4.2, fill: 'var(--bm-chart-dot)' }),
        label(
          l1x(e),
          detY(0) + 20,
          `λ=${e}`,
          near ? { size: 11, fill: 'var(--bm-fg-strong)' } : { size: 11 },
        ),
      );
    }

    /* —— 右下：预解范数 ‖(λI−A)⁻¹‖ —— */
    g.append(
      label(COL.left, NORM_BOX.top - 10, '‖(λI−A)⁻¹‖', {
        size: 12,
        anchor: 'start',
        fill: 'var(--bm-fg-default)',
      }),
      el('path', {
        d: normPath(LAM1[0], LAM1[1], resolventNormFinite, l1x, n1y),
        fill: 'none',
        stroke: 'var(--bm-chart-line)',
        'stroke-width': 2.2,
        'stroke-linejoin': 'round',
        'clip-path': 'url(#sp-norm1-clip)',
      }),
    );

    /* —— λ 轴与游标 —— */
    g.append(
      el('line', { x1: COL.left, y1: AXIS1_Y, x2: COL.right, y2: AXIS1_Y, class: 'viz__axis' }),
    );
    for (const v of [0, 1, 2, 3, 4]) {
      g.append(
        el('line', { x1: l1x(v), y1: AXIS1_Y - 4, x2: l1x(v), y2: AXIS1_Y + 4, class: 'viz__tick' }),
        label(l1x(v), AXIS1_Y + 18, String(v), { size: 11 }),
      );
    }
    g.append(label(COL.right, AXIS1_Y + 18, 'λ', { size: 12, anchor: 'end' }));

    g.append(
      el('line', {
        x1: l1x(lambda),
        y1: DET_BOX.top - 4,
        x2: l1x(lambda),
        y2: NORM_BOX.bottom,
        stroke: 'var(--bm-chart-divider)',
        'stroke-width': 1,
        'stroke-dasharray': '4 5',
        opacity: 0.5,
      }),
      el('circle', { cx: l1x(lambda), cy: detY(det), r: 5.5, fill: 'var(--bm-chart-dot)' }),
    );
    if (Number.isFinite(resNorm)) {
      g.append(
        el('circle', { cx: l1x(lambda), cy: n1y(resNorm), r: 5, fill: 'var(--bm-chart-line)' }),
      );
    }

    g.append(
      label(
        COL.left,
        H - 14,
        singular
          ? `λ = ${fmt(lambda, 2)}：det = 0，λI−A 不可逆，核 ≠ {0}`
          : `λ = ${fmt(lambda, 2)}：det = ${fmt(det, 2)}，可逆；d(λ,σ) = ${fmt(
              distanceToFiniteSpectrum(lambda),
              2,
            )}`,
        { size: 12, anchor: 'start', fill: 'var(--bm-fg-strong)' },
      ),
    );

    finiteReads?.det.set(fmt(det, 2));
    finiteReads?.norm.set(Number.isFinite(resNorm) ? fmt(resNorm, 2) : '∞');
    finiteReads?.verdict.set(singular ? '不可逆（λ∈σ）' : '可逆（λ∈ρ）');
  };

  /* ══════════════ 第二节：无限维 ══════════════ */

  const drawContinuous = (phase: Phase): void => {
    const g = contLayer;
    if (!g) return;

    const lambda =
      phase.index === 0 ? lerp(1.62, 0.4, smoothstep(0.1, 0.9, phase.local)) : userLambda2;
    if (phase.index === 0) userLambda2 = lambda;
    contSlider?.set(Number(lambda.toFixed(2)));
    const inside = inContinuousSpectrum(lambda);
    const dim = phase.index === 2 ? 0.3 : 1;
    g.replaceChildren();

    /* —— 谱带 —— */
    const bandX = l2x(CONTINUOUS_SPECTRUM[0]);
    const bandW = l2x(CONTINUOUS_SPECTRUM[1]) - bandX;
    g.append(
      el('rect', {
        x: bandX,
        y: BAND.top,
        width: bandW,
        height: BAND.bottom - BAND.top,
        rx: 9,
        fill: 'var(--bm-chart-fill)',
        opacity: 0.85 * dim,
      }),
      label(bandX - 12, (BAND.top + BAND.bottom) / 2 + 5, 'σ(T)', {
        size: 12,
        anchor: 'end',
        weight: 600,
        fill: 'var(--bm-fg-strong)',
      }),
      label(bandX + 10, BAND.top - 10, '[0, 1]：整段都是谱', {
        size: 11,
        anchor: 'start',
      }),
    );

    /* —— λ 轴 —— */
    g.append(el('line', { x1: 84, y1: AX2_Y, x2: 690, y2: AX2_Y, class: 'viz__axis' }));
    for (const v of [-0.5, 0, 0.5, 1, 1.5]) {
      g.append(
        el('line', { x1: l2x(v), y1: AX2_Y - 4, x2: l2x(v), y2: AX2_Y + 4, class: 'viz__tick' }),
        label(l2x(v), AX2_Y + 18, String(v), { size: 11 }),
      );
    }
    g.append(label(690, AX2_Y + 18, 'λ', { size: 12, anchor: 'end' }));

    const lowerBottom = phase.index === 1 ? BUMP.bottom : NORM2.bottom;
    g.append(
      el('line', {
        x1: l2x(lambda),
        y1: BAND.top - 8,
        x2: l2x(lambda),
        y2: lowerBottom,
        stroke: 'var(--bm-chart-divider)',
        'stroke-width': 1,
        'stroke-dasharray': '4 5',
        opacity: 0.45,
      }),
      el('circle', {
        cx: l2x(lambda),
        // 谱内就落在谱带上（λI−T 不可逆）；谱外落在轴上
        cy: inside ? (BAND.top + BAND.bottom) / 2 : AX2_Y - 14,
        r: 5.5,
        fill: 'var(--bm-chart-dot)',
      }),
    );

    /* —— 幕 1（另在幕 2 做淡背景）：预解范数 —— */
    if (phase.index <= 1) {
      const fade = phase.index === 1 ? 0.22 : 1;
      // 幕 2 的这块下方要画方波：范数曲线退成背景，标题一并撤掉，免得两行字叠在一起
      if (phase.index === 0) {
        g.append(
          label(118, NORM2.top - 12, '‖(λI−T)⁻¹‖ = 1 / d(λ, σ(T))', {
            size: 12,
            anchor: 'start',
            fill: 'var(--bm-fg-default)',
          }),
        );
      }
      for (const edge of CONTINUOUS_SPECTRUM) {
        g.append(
          el('line', {
            x1: l2x(edge),
            y1: NORM2.top,
            x2: l2x(edge),
            y2: NORM2.bottom,
            stroke: 'var(--bm-chart-outline)',
            'stroke-width': 1,
            'stroke-dasharray': '5 6',
            opacity: 0.5 * fade,
          }),
        );
      }
      g.append(
        el('path', {
          d: normPath(LAM2[0], LAM2[1], resolventNorm, l2x, n2y),
          fill: 'none',
          stroke: 'var(--bm-chart-line)',
          'stroke-width': 2.4,
          'stroke-linejoin': 'round',
          opacity: fade,
          'clip-path': 'url(#sp-norm2-clip)',
        }),
      );
      if (!inside && phase.index === 0) {
        const norm = resolventNorm(lambda);
        g.append(
          el('circle', {
            cx: l2x(lambda),
            cy: n2y(norm),
            r: 5,
            fill: 'var(--bm-chart-line)',
          }),
          label(l2x(lambda) + (lambda > 0.9 ? -10 : 10), n2y(norm) - 10, fmt(norm, 2), {
            size: 11,
            anchor: lambda > 0.9 ? 'end' : 'start',
            fill: 'var(--bm-fg-default)',
          }),
        );
      } else {
        if (phase.index === 0) {
          g.append(
            label(l2x(lambda) + 12, NORM2.top + 22, 'λ 在谱内：预解算子不存在', {
              size: 11,
              anchor: 'start',
              fill: 'var(--bm-fg-strong)',
            }),
          );
        }
      }
    }

    /* —— 幕 2：近似特征函数 —— */
    if (phase.index === 1) {
      const eps = lerp(0.25, 0.02, smoothstep(0.15, 0.95, phase.local));
      const center = clamp(userLambda2, 0.3, 0.7);
      const peak = testBumpValue(center, eps, center);
      const residual = nearEigenResidual(eps);

      g.append(
        el('line', {
          x1: BUMP.left,
          y1: BUMP.bottom,
          x2: BUMP.right,
          y2: BUMP.bottom,
          class: 'viz__axis',
        }),
        el('line', {
          x1: BUMP.left,
          y1: BUMP.bottom,
          x2: BUMP.left,
          y2: BUMP.top - 6,
          class: 'viz__axis',
        }),
        el('path', {
          d: [
            `M ${tToPx(center - eps).toFixed(2)} ${fToPx(0).toFixed(2)}`,
            `L ${tToPx(center - eps).toFixed(2)} ${fToPx(peak).toFixed(2)}`,
            `L ${tToPx(center + eps).toFixed(2)} ${fToPx(peak).toFixed(2)}`,
            `L ${tToPx(center + eps).toFixed(2)} ${fToPx(0).toFixed(2)}`,
          ].join(' '),
          fill: 'var(--bm-chart-fill)',
          stroke: 'var(--bm-chart-line)',
          'stroke-width': 2,
          'stroke-linejoin': 'round',
        }),
        el('line', {
          x1: tToPx(center),
          y1: BUMP.bottom,
          x2: tToPx(center),
          y2: fToPx(peak),
          stroke: 'var(--bm-chart-divider)',
          'stroke-width': 1,
          'stroke-dasharray': '4 5',
          opacity: 0.5,
        }),
      );

      g.append(
        label(tToPx(center), fToPx(peak) - 8, fmt(peak, 2), {
          size: 11,
          fill: 'var(--bm-fg-default)',
        }),
        label(BUMP.left, BUMP.top - 12, `f_ε：宽 2ε = ${fmt(2 * eps, 2)}，高 1/√(2ε)`, {
          size: 12,
          anchor: 'start',
          fill: 'var(--bm-fg-default)',
        }),
        label(tToPx(center), BUMP.bottom + 18, 'λ₀', { size: 11, fill: 'var(--bm-fg-strong)' }),
        label(BUMP.right, BUMP.top + 8, '‖f_ε‖ = 1', {
          size: 11,
          anchor: 'end',
        }),
        label(BUMP.right, BUMP.top + 28, `‖(T−λ₀)f_ε‖ = ${fmt(residual, 2)}`, {
          size: 11,
          anchor: 'end',
          fill: 'var(--bm-fg-strong)',
        }),
      );

      if (!inContinuousSpectrum(userLambda2)) {
        g.append(
          label(BUMP.right, BUMP.top - 12, `λ = ${fmt(userLambda2, 2)} 在谱外，先把 λ 拖进 [0,1]`, {
            size: 11,
            anchor: 'end',
          }),
        );
      }
    }

    /* —— 幕 3：两种谱对照 —— */
    if (phase.index === 2) {
      const left = 132;
      const right = 648;
      const rowA = 300;
      const rowB = 372;
      const cA = (v: number): number => left + ((v - 0.3) / 3.4) * (right - left);
      const cB = (v: number): number => left + v * (right - left);

      g.append(
        label(left, rowA - 26, '有限维：σ(A) = {1, 3}', {
          size: 12,
          anchor: 'start',
          weight: 600,
          fill: 'var(--bm-fg-strong)',
        }),
        label(right, rowA - 8, '两个孤立点，都是特征值', {
          size: 11,
          anchor: 'end',
        }),
        el('line', { x1: left, y1: rowA, x2: right, y2: rowA, class: 'viz__axis' }),
      );
      for (const e of FINITE_SPECTRUM) {
        g.append(
          el('circle', { cx: cA(e), cy: rowA, r: 6, fill: 'var(--bm-chart-dot)' }),
          label(cA(e), rowA + 22, String(e), { size: 11 }),
        );
      }

      g.append(
        label(left, rowB - 22, '无限维：σ(T) = [0, 1]', {
          size: 12,
          anchor: 'start',
          weight: 600,
          fill: 'var(--bm-fg-strong)',
        }),
        el('rect', {
          x: cB(0),
          y: rowB - 12,
          width: cB(1) - cB(0),
          height: 26,
          rx: 9,
          fill: 'var(--bm-chart-fill)',
        }),
        label(cB(0) + 12, rowB + 5, '0', { size: 11, anchor: 'start', fill: 'var(--bm-fg-strong)' }),
        label(cB(1) - 12, rowB + 5, '1', { size: 11, anchor: 'end', fill: 'var(--bm-fg-strong)' }),
        label((cB(0) + cB(1)) / 2, rowB + 30, '每一点都使 λI−T 不可逆，却没有特征值', {
          size: 11,
        }),
      );
    }

    contReads?.distance.set(inside ? '0（在谱内）' : fmt(distanceToSpectrum(lambda), 2));
    contReads?.norm.set(inside ? '不存在' : fmt(resolventNorm(lambda), 2));
    contReads?.eigen.set(String(EIGENFUNCTION_COUNT));
  };

  /* ══════════════ 组装 ══════════════ */

  return lesson(
    {
      title: '有限维：谱就是特征值',
      intro: '矩阵把单位圆压成椭圆。椭圆什么时候塌成线段，λI−A 就在什么时候不可逆。',
      seconds: [...P1_SECONDS],
      captions: [
        '$\\lambda$ 从 2.6 滑到 0.5：单位圆的像忽扁忽圆，但始终有面积，$\\lambda I-A$ 一直可逆。',
        '拖 $\\lambda$ 到 1 或 3：椭圆塌成线段，逆算子的范数炸开 —— $\\sigma(A)$ 就是这两个特征值。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        const svg = plotSvg('单位圆在 λI−A 下的像、det(λI−A) 与预解范数随 λ 的变化', [
          {
            id: 'sp-det-clip',
            box: [COL.left, DET_BOX.top - 6, COL.right - COL.left, DET_BOX.bottom - DET_BOX.top + 12],
          },
          {
            id: 'sp-norm1-clip',
            box: [COL.left, NORM_BOX.top - 6, COL.right - COL.left, NORM_BOX.bottom - NORM_BOX.top + 6],
          },
        ]);
        finiteLayer = el('g', {});
        svg.append(finiteLayer);
        host.append(svg);
      },
      mountPanel(host, ctx) {
        finiteCtx = ctx;
        card(host, {
          title: '谱',
          body: '使 $\\lambda I-A$ 不可逆的 $\\lambda$ 组成谱 $\\sigma(A)$；仍可逆的落在预解集 $\\rho(A)$ 里。',
          formula: '\\sigma(A)=\\{\\lambda\\mid \\det(\\lambda I-A)=0\\}',
        });
        finiteSlider = slider(host, {
          label: 'λ',
          min: LAM1[0],
          max: LAM1[1],
          step: 0.01,
          value: userLambda,
          format: (value) => value.toFixed(2),
          onInput(value) {
            userLambda = value;
            if (finiteCtx && finiteCtx.progress <= P1.ends[0] + 1e-6) {
              finiteCtx.setProgress(P1.ends[0] + 1e-3);
            }
            drawFinite({ index: 1, local: 0 });
          },
        });
        finiteReads = {
          det: readout(host, { label: 'det(λI−A)', value: '0' }),
          norm: readout(host, { label: '‖(λI−A)⁻¹‖', value: '0' }),
          verdict: readout(host, { label: 'λI−A', value: '可逆（λ∈ρ）' }),
        };
        hint(host, '把 $\\lambda$ 拖向 1 或 3：椭圆塌成线段，范数曲线冲到了顶。');
        drawFinite({ index: 0, local: 0 });
      },
      update(_t, phase) {
        drawFinite(phase);
      },
    },
    {
      title: '无限维：连续谱',
      intro: '把矩阵换成乘法算子，谱就从两个点长成一整段区间。',
      seconds: [...P2_SECONDS],
      captions: [
        '乘法算子 $Tf(t)=t\\,f(t)$：$\\lambda$ 一进 $[0,1]$，$\\|(\\lambda I-T)^{-1}\\|$ 就发散。',
        '$\\lambda$ 在谱内却没有特征函数：$f_\\varepsilon$ 的残差 $\\varepsilon/\\sqrt3\\to0$，极限不存在。',
        '有限维：谱就是特征值；无限维：多出一整段连续谱。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        const svg = plotSvg('乘法算子的谱区间、预解范数发散与近似特征函数', [
          { id: 'sp-norm2-clip', box: [84, NORM2.top - 6, 606, NORM2.bottom - NORM2.top + 6] },
        ]);
        contLayer = el('g', {});
        svg.append(contLayer);
        host.append(svg);
      },
      mountPanel(host, ctx) {
        contCtx = ctx;
        card(host, {
          title: '连续谱',
          body: '谱是整个区间，但区间内一个特征函数也没有。',
          formula: '(Tf)(t)=t\\,f(t),\\quad \\sigma(T)=[0,1]',
        });
        contSlider = slider(host, {
          label: 'λ',
          min: LAM2[0],
          max: LAM2[1],
          step: 0.01,
          value: userLambda2,
          format: (value) => value.toFixed(2),
          onInput(value) {
            userLambda2 = value;
            if (contCtx && contCtx.progress <= P2.ends[0] + 1e-6) {
              contCtx.setProgress(P2.ends[0] + 1e-3);
            }
            drawContinuous({ index: 1, local: 0 });
          },
        });
        contReads = {
          distance: readout(host, { label: 'd(λ, σ(T))', value: '0（在谱内）' }),
          norm: readout(host, { label: '‖(λI−T)⁻¹‖', value: '不存在' }),
          eigen: readout(host, { label: '特征函数个数', value: '0' }),
        };
        hint(host, '把 $\\lambda$ 拖进 $[0,1]$：上方那条范数曲线会一直冲到顶。');
        drawContinuous({ index: 0, local: 0 });
      },
      update(_t, phase) {
        drawContinuous(phase);
      },
    },
  );
}
