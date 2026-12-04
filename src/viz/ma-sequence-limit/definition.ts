/**
 * 数列极限的 ε-N 定义
 *
 * 一句话：数列收敛，不是「越来越接近」，而是「给定任何精度 ε，
 * 从某一项 N 之后，所有项都待在 ε 带里」。
 *
 * 第一节：a_n = 1 + (−1)ⁿ/n 在 1 两侧来回摆，ε 从 0.2 收到 0.1，N 从 5 变成 10；
 * 第二节：ε 交给读者，看 N 与带外项数一起变。
 */
import { fmt, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { el } from '../svg';
import { LIMIT, distance, minN, outside, term, tailSup } from './math';

const SECONDS = [3.4, 4.2, 4.4, 4.0];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

/** 画多少项 */
const N_MAX = 26;
const WIDTH = 760;
const HEIGHT = 400;
const X_DOMAIN = [0.4, 26.6] as const;
/** 下界要包住 a₁ = 0，否则 SVG 会把第一根棒画到框外（overflow: visible） */
const Y_DOMAIN = [-0.06, 1.55] as const;

const EPS_WIDE = 0.2;
const EPS_NARROW = 0.1;

interface LabelOptions {
  size?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
}

function label(plot: Plot, x: number, y: number, text: string, options: LabelOptions = {}): void {
  const node = el('text', {
    x: plot.sx(x),
    y: plot.sy(y),
    'text-anchor': options.anchor ?? 'middle',
    'font-size': options.size ?? 14,
    fill: options.color ?? 'var(--bm-fg-default)',
    opacity: options.opacity ?? 1,
  });
  if (options.weight !== undefined) node.setAttribute('font-weight', String(options.weight));
  node.textContent = text;
  plot.layer().append(node);
}

/**
 * 画一帧：ε 带 + 限制线 + 点列 + N 分界。
 * 第一节和第二节共用它，读数的口径也只有这一处。
 */
function render(
  plot: Plot,
  options: { eps: number; alpha: number; marker: number; highlightN: boolean },
): void {
  const { eps, alpha, marker, highlightN } = options;
  const n = minN(eps);
  const [x0, x1] = plot.xRange;

  plot.clear();
  plot.axes({ grid: false, xLabel: 'n', yLabel: 'aₙ' });

  // ε 带：从 1−ε 到 1+ε
  if (alpha > 0.01) {
    plot.rect(x0, LIMIT - eps, x1 - x0, 2 * eps, {
      fill: 'var(--bm-chart-area)',
      opacity: alpha,
    });
    label(plot, x1 - 0.35, LIMIT + eps - 0.045, `ε 带：|aₙ − 1| < ${fmt(eps, 2)}`, {
      size: 14,
      anchor: 'end',
      color: 'var(--bm-accent)',
      opacity: alpha,
    });
  }

  // 极限线
  plot.segment([x0, LIMIT], [x1, LIMIT], {
    color: 'var(--bm-chart-divider)',
    width: 1.4,
    dash: '6 5',
    opacity: 0.9,
  });
  label(plot, x1 - 0.35, LIMIT - 0.028, '1', {
    size: 14,
    anchor: 'end',
    color: 'var(--bm-fg-muted)',
  });

  // 点列：棒棒糖图，摆动才看得清
  for (let k = 1; k <= marker; k += 1) {
    const value = term(k);
    const inside = distance(k) < eps;
    plot.segment([k, LIMIT], [k, value], {
      color: 'var(--bm-chart-fill)',
      width: 1.4,
      opacity: 0.55,
    });
    plot.dot(k, value, {
      r: inside ? 4.6 : 3.8,
      fill: inside ? 'var(--bm-chart-dot)' : 'var(--bm-chart-fill)',
    });
  }

  // N 的分界：左边是「还没进来的」，右边全在带里
  if (highlightN && Number.isFinite(n) && n >= 1 && n < N_MAX) {
    plot.segment([n + 0.5, Y_DOMAIN[0]], [n + 0.5, Y_DOMAIN[1]], {
      color: 'var(--bm-chart-outline)',
      width: 1.6,
      dash: '5 5',
    });
    label(plot, n + 0.9, LIMIT + eps + 0.07, `N = ${n}`, {
      size: 14,
      anchor: 'start',
      color: 'var(--bm-fg-strong)',
      weight: 600,
    });
  }

  // 顶部：数列本身
  label(plot, x0 + 0.35, Y_DOMAIN[1] - 0.055, 'aₙ = 1 + (−1)ⁿ / n', {
    size: 12,
    anchor: 'start',
    color: 'var(--bm-fg-muted)',
  });
}

export function createViz() {
  // ── 第一节：ε 从 0.2 收到 0.1 ──────────────────────────────
  let plotA: Plot | null = null;
  let readEps: ReturnType<typeof readout> | null = null;
  let readN: ReturnType<typeof readout> | null = null;
  let readOut: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, ENDS);

    const marker = index === 0 ? Math.min(N_MAX, 1 + Math.floor(local * (N_MAX + 2))) : N_MAX;
    const eps =
      index < 1 ? 0 : index === 1 ? EPS_WIDE : index === 2 ? lerp(EPS_WIDE, EPS_NARROW, smoothstep(0.12, 0.86, local)) : EPS_NARROW;
    const alpha = index < 1 ? 0 : index === 1 ? smoothstep(0.0, 0.2, local) : 1;
    const highlightN = index >= 1;

    render(plot, { eps, alpha, marker, highlightN });

    const n = minN(eps);
    readEps?.set(eps > 0 ? fmt(eps, 2) : '—');
    readN?.set(eps > 0 && Number.isFinite(n) ? String(n) : '—');
    readOut?.set(eps > 0 ? `${outside(eps, marker)} 项` : '—');
  };

  // ── 第二节：自己拖 ε ───────────────────────────────────────
  let plotB: Plot | null = null;
  let eps = 0.15;
  let readN2: ReturnType<typeof readout> | null = null;
  let readTail: ReturnType<typeof readout> | null = null;
  let readCount: ReturnType<typeof readout> | null = null;

  const drawB = (): void => {
    const plot = plotB;
    if (!plot) return;
    render(plot, { eps, alpha: 1, marker: N_MAX, highlightN: true });

    const n = minN(eps);
    readN2?.set(Number.isFinite(n) ? String(n) : '—');
    readTail?.set(Number.isFinite(n) ? fmt(tailSup(n), 3) : '—');
    readCount?.set(`${N_MAX - outside(eps, N_MAX)} / ${N_MAX}`);
  };

  return lesson(
    {
      title: '它在 1 两边来回摆',
      intro: '这个数列永远不等于 1，却越摆越靠近 1。怎么把「靠近」说成一句话？',
      seconds: SECONDS,
      captions: [
        '偶数项从上面下来，奇数项从下面上去，两边都在往 1 挤。',
        '取 $\\varepsilon=0.2$：前 5 项还在带外，第 6 项起全部进带。',
        '$\\varepsilon$ 收到 0.1，带子变窄、$N$ 变成 10 —— 但这样的 $N$ 永远存在。',
        '于是：$\\forall\\varepsilon>0$，总存在 $N$，使 $n>N$ 时 $|a_n-1|<\\varepsilon$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: WIDTH,
          height: HEIGHT,
          xDomain: X_DOMAIN,
          yDomain: Y_DOMAIN,
        });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: 'ε-N 定义',
          body: 'ε 是精度，N 是从哪一项开始算。ε 给定，N 就必须存在。',
          formula: '\\forall\\varepsilon>0\\ \\exists N\\ \\forall n>N:\\ |a_n-a|<\\varepsilon',
        });
        readEps = readout(host, { label: 'ε（精度）', value: '—' });
        readN = readout(host, { label: 'N（从这一项之后）', value: '—' });
        readOut = readout(host, { label: '带外的项数', value: '—' });
        hint(host, '这里 $|a_n-1|=1/n$，所以取 $N=\\lfloor 1/\\varepsilon\\rfloor$ 就行。');
        drawA(0);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '把 ε 交给你',
      captions: ['拖 ε：带外只剩有限项，而且越多越少 —— 这就是「收敛」的全部含义。'],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: WIDTH,
          height: HEIGHT,
          xDomain: X_DOMAIN,
          yDomain: Y_DOMAIN,
        });
        drawB();
      },
      mountPanel(host) {
        slider(host, {
          label: 'ε（精度）',
          min: 0.05,
          max: 0.4,
          step: 0.005,
          value: eps,
          format: (v) => v.toFixed(3),
          onInput(value) {
            eps = value;
            drawB();
          },
        });
        readN2 = readout(host, { label: 'N', value: String(minN(eps)) });
        readTail = readout(host, { label: '尾部最大偏差 1/(N+1)', value: fmt(tailSup(minN(eps)), 3) });
        readCount = readout(host, { label: '带内项数', value: `${N_MAX - outside(eps, N_MAX)} / ${N_MAX}` });
        hint(host, 'ε 减半，N 大约翻倍：精度要得越狠，就要往后看得越远。');
        drawB();
      },
      update() {
        drawB();
      },
    },
  );
}