/**
 * 函数概念与三要素 · 定义域、值域
 *
 * 一句话：一个函数由定义域、对应法则、值域三样东西共同决定 ——
 * 答案不是一个式子，而是「输入从哪儿来、输出落到哪儿」。
 *
 * 第一节：画 $f(x)=x^2-1$，拖滑杆收窄 x 的范围 —— x 轴上那条加粗的
 *         定义域带变短，曲线也跟着被「吃掉」；
 * 第二节：让 x 扫过定义域，函数值投影回 y 轴 —— 所有纵坐标的集合
 *         就是值域，画成 y 轴上一段加粗线段。
 */
import { fmt } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, readout, slider } from '../kit/panel';
import { el } from '../svg';
import {
  DEFAULT_FUNC,
  clampRange,
  intersect,
  isValid,
  numericRange,
  type Interval,
} from './math';

const WIDTH = 760;
const HEIGHT = 450;
/** 显示范围：x 与 y 同窗，方便看「定义域→值域」的对应 */
const DOMAIN: readonly [number, number] = [-6, 6];

/** 定义域限制滑杆能收窄到的范围 */
const LIMIT = { min: -5, max: 5 };
/** 第二节里默认收窄后的定义域（与第一节的起点一致） */
const SCAN_DOMAIN: Interval = { lo: -4, hi: 4 };

interface Options {
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
}

function label(plot: Plot, x: number, y: number, text: string, options: Options = {}): void {
  const node = el('text', {
    x: plot.sx(x),
    y: plot.sy(y),
    'text-anchor': options.anchor ?? 'middle',
    'font-size': options.size ?? 13,
    fill: options.color ?? 'var(--bm-fg-default)',
    opacity: options.opacity ?? 1,
  });
  if (options.weight !== undefined) node.setAttribute('font-weight', String(options.weight));
  node.textContent = text;
  plot.layer().append(node);
}

function newPlot(host: HTMLElement): Plot {
  return new Plot(host, {
    width: WIDTH,
    height: HEIGHT,
    xDomain: DOMAIN,
    yDomain: DOMAIN,
    padding: [30, 36, 30, 40],
  });
}

function drawAxes(plot: Plot): void {
  plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });
}

/** 在 x 轴上画定义域允许范围的粗线段，并标注端点 */
function drawDomainBand(plot: Plot, domain: Interval): void {
  const [x0, x1] = plot.xRange;
  plot.segment([domain.lo, 0], [domain.hi, 0], {
    color: 'var(--bm-chart-fill)',
    width: 7,
    opacity: 0.85,
    round: true,
  });
  // 端点的竖虚线：x 被「卡」在这里
  for (const edge of [domain.lo, domain.hi]) {
    if (edge < x0 + 0.1 || edge > x1 - 0.1) continue;
    plot.segment([edge, 0], [edge, 0.5], {
      color: 'var(--bm-fg-a22)',
      width: 1.2,
      dash: '4 4',
    });
    label(plot, edge, -0.45, fmt(edge, 0), { size: 11, color: 'var(--bm-fg-muted)' });
  }
  label(plot, (domain.lo + domain.hi) / 2, 0.6, '定义域', {
    size: 12,
    color: 'var(--bm-accent)',
    weight: 600,
  });
}

export function createViz() {
  // ── 第一节：定义域 —— 拖窄 x 的范围 ─────────────────────────
  let plotA: Plot | null = null;
  const limit = { lo: -4, hi: 4 }; // 用户拖出来的定义域限制
  let readLo: ReturnType<typeof readout> | null = null;
  let readHi: ReturnType<typeof readout> | null = null;

  const drawBands = (): void => {
    const plot = plotA;
    if (!plot) return;
    const f = DEFAULT_FUNC;
    const domain = intersect(f.naturalDomain, limit);
    plot.clear();
    drawAxes(plot);

    if (isValid(domain)) {
      // 曲线只画定义域内的部分
      plot.curve((x) => f.at(x), {
        from: domain.lo,
        to: Math.max(domain.lo + 0.001, domain.hi),
        steps: 260,
        color: 'var(--bm-chart-line)',
        width: 2.8,
      });
      drawDomainBand(plot, domain);
    } else {
      label(plot, 0, 0, '定义域为空', { size: 14, color: 'var(--bm-status-warning)', weight: 600 });
    }

    readLo?.set(isValid(domain) ? fmt(domain.lo, 1) : '—');
    readHi?.set(isValid(domain) ? fmt(domain.hi, 1) : '—');
  };

  // ── 第二节：值域 —— x 扫过定义域，y 落到哪儿 ────────────────
  let plotB: Plot | null = null;
  let scanX = 1.6; // 用户拖的扫描线位置
  let readVal: ReturnType<typeof readout> | null = null;
  let readText: ReturnType<typeof readout> | null = null;

  const drawRange = (): void => {
    const plot = plotB;
    if (!plot) return;
    const f = DEFAULT_FUNC;
    const domain = intersect(SCAN_DOMAIN, f.naturalDomain);
    const valueRange = numericRange(f.at, domain, 300);

    plot.clear();
    drawAxes(plot);

    // 曲线（定义域内完整）
    if (isValid(domain)) {
      plot.curve((x) => f.at(x), {
        from: domain.lo,
        to: domain.hi,
        steps: 300,
        color: 'var(--bm-chart-line)',
        width: 2.8,
      });
    }

    // 值域带：y 轴上加粗线段
    if (valueRange) {
      const shown = clampRange(valueRange, { lo: DOMAIN[0], hi: DOMAIN[1] });
      plot.segment([0, shown.lo], [0, shown.hi], {
        color: 'var(--bm-chart-fill)',
        width: 9,
        opacity: 0.9,
        round: true,
      });
      label(plot, -0.55, shown.lo + 0.2, fmt(shown.lo, 1), {
        size: 11,
        color: 'var(--bm-accent)',
        anchor: 'end',
      });
      label(plot, -0.55, shown.hi - 0.2, fmt(shown.hi, 1), {
        size: 11,
        color: 'var(--bm-accent)',
        anchor: 'end',
      });
      label(plot, 0.7, Math.min(shown.hi + 0.4, DOMAIN[1] - 0.2), '值域', {
        size: 12,
        color: 'var(--bm-accent)',
        weight: 600,
      });
      readText?.set(`${fmt(shown.lo, 2)} 到 ${fmt(shown.hi, 2)}`);
    }

    // 扫描线：竖虚线 + 与曲线的交点 + 投影到 y 轴
    plot.segment([scanX, DOMAIN[0]], [scanX, DOMAIN[1]], {
      color: 'var(--bm-fg-a22)',
      width: 1.4,
      dash: '5 5',
    });
    label(plot, scanX + 0.15, DOMAIN[1] - 0.4, 'x', { size: 12, color: 'var(--bm-fg-muted)' });

    const y = f.at(scanX);
    if (Number.isFinite(y) && y >= DOMAIN[0] && y <= DOMAIN[1]) {
      plot.dot(scanX, y, { r: 6, fill: 'var(--bm-chart-dot)' });
      plot.segment([scanX, y], [0, y], {
        color: 'var(--bm-accent)',
        width: 1.6,
        dash: '4 4',
        opacity: 0.8,
      });
      plot.dot(0, y, { r: 4.5, fill: 'var(--bm-chart-dot)' });
      readVal?.set(fmt(y, 2));
    } else {
      readVal?.set('—');
    }
  };

  return lesson(
    {
      title: '拖窄 x：定义域',
      intro: '函数不是一条画满的线 —— 每个 $x$ 都得在定义域里才有意义。',
      seconds: [3.0, 4.4, 3.6],
      captions: [
        '不设限制时，$f(x)=x^2-1$ 对所有实数都有定义。',
        '拖滑杆收窄 x：定义域带变短，曲线也跟着被吃掉一块。',
        'x 落在定义域外就没有取值 —— 定义域决定了 $x$ 从哪儿来。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = newPlot(host);
        drawBands();
      },
      mountPanel(host) {
        slider(host, {
          label: '定义域下限',
          min: LIMIT.min,
          max: LIMIT.max,
          step: 0.5,
          value: limit.lo,
          format: (v) => v.toFixed(1),
          onInput(value) {
            limit.lo = Math.min(value, limit.hi - 0.5);
            drawBands();
          },
        });
        slider(host, {
          label: '定义域上限',
          min: LIMIT.min,
          max: LIMIT.max,
          step: 0.5,
          value: limit.hi,
          format: (v) => v.toFixed(1),
          onInput(value) {
            limit.hi = Math.max(value, limit.lo + 0.5);
            drawBands();
          },
        });
        card(host, {
          title: '定义域',
          body: '先收窄 $x$，再看 $y$ 能落到哪 —— 两步合起来才是一个完整的函数。',
        });
        readLo = readout(host, { label: '定义域起点', value: fmt(limit.lo, 1) });
        readHi = readout(host, { label: '定义域终点', value: fmt(limit.hi, 1) });
        drawBands();
      },
      update() {
        drawBands();
      },
    },
    {
      title: 'x 扫过，y 落进值域',
      intro: '让 x 扫过整个定义域，函数值在 y 轴上画出的一段区间，就是值域。',
      captions: ['拖扫描线：曲线的每个点都对应一个 $y$，它们落进 y 轴上的值域带。'],
      columns: 1,
      mountFigure(host) {
        plotB = newPlot(host);
        drawRange();
      },
      mountPanel(host) {
        slider(host, {
          label: '扫描位置 x',
          min: SCAN_DOMAIN.lo,
          max: SCAN_DOMAIN.hi,
          step: 0.1,
          value: scanX,
          format: (v) => v.toFixed(1),
          onInput(value) {
            scanX = value;
            drawRange();
          },
        });
        readVal = readout(host, { label: 'f(x)', value: '—' });
        readText = readout(host, { label: '值域区间', value: '' });
        card(host, {
          title: '值域',
          body: '图像上所有纵坐标的集合就是值域 —— 一条竖直的加粗线段。',
          formula: 'f(x)=x^2-1,\\ R_f=[-1,+\\infty)',
        });
        drawRange();
      },
      update() {
        drawRange();
      },
    },
  );
}