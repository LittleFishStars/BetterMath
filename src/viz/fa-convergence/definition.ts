/**
 * 强收敛、弱收敛与一致收敛
 *
 * 一句话：逐坐标收敛最弱，弱收敛是用「所有测试泛函」去检验，
 * 强收敛要求整体误差 ‖x_n−x‖ 归零，一致收敛则是函数空间 sup 范数下的强收敛。
 *
 * 第一节（播放）四幕：e_n 的坐标一路归零、范数却恒为 1 → 换成测试泛函的视角
 *   读出一个趋于 0 的标量（弱收敛）→ 强收敛要求整体误差归零 → 一致收敛连
 *   最坏的一点都要管住。
 * 第二节（交互）拖 n 与衰减指数 p：换一个测试泛函，弱收敛的读数照样趋于 0。
 *
 * 所有数字都由 math.ts 的同一组公式算出，图形、读数、滑杆共用同一个 n。
 */
import { clamp, fmt, smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  geometricLimit,
  geometricPrefix,
  l2Norm,
  prefixError,
  testFunctional,
  testNorm,
  uniformGap,
  uniformPower,
  unitReadout,
  unitVec,
} from './math';

const PAD = [30, 36, 46, 56] as const;
const W = 580;
const H = 470;
/** 画多少个分量 */
const LEN = 14;
/** 分量轴的横轴范围 */
const X_COMP = [0.35, LEN + 0.65] as const;
/** 柱状三幕的纵轴范围：0..1 是取值，上面留一条放注释 */
const Y_BARS = [-0.14, 1.46] as const;

/** 很小的误差用科学计数法，免得读数变成一串 0 */
const fmtTiny = (value: number): string =>
  value >= 0.001 ? fmt(value, 3) : value.toExponential(1);

/** 一根宽 0.68 的分量柱，k 从 1 起 */
const bar = (
  p: Plot,
  k: number,
  height: number,
  options: Parameters<Plot['rect']>[4] = {},
): void => {
  p.rect(k - 0.34, 0, 0.68, height, options);
};

export function createConvergenceViz() {
  let plot: Plot | null = null;
  let freePlot: Plot | null = null;

  let nFree = 5;
  let pFree = 1;

  let reads: {
    norm: ReturnType<typeof readout>;
    weak: ReturnType<typeof readout>;
    strong: ReturnType<typeof readout>;
    uniform: ReturnType<typeof readout>;
  } | null = null;

  let freeReads: {
    read: ReturnType<typeof readout>;
    norm: ReturnType<typeof readout>;
    ynorm: ReturnType<typeof readout>;
  } | null = null;

  /** 幕内进度 → 当前分量下标 n（1..LEN） */
  const nAt = (local: number): number =>
    1 + Math.floor(smoothstep(0.05, 0.95, local) * (LEN - 1));

  /** 第一幕：坐标逐点收敛，但整体没有变小 */
  const drawPointwise = (p: Plot, n: number): void => {
    p.setDomain(X_COMP, Y_BARS);
    p.axes({ grid: true, xLabel: '分量 k', yLabel: '取值' });

    // 已经归零的分量：空心小点，表示它「回不来了」
    for (let k = 1; k < n; k += 1) {
      p.dot(k, 0, { r: 2.6, fill: 'var(--bm-chart-outline)' });
    }
    bar(p, n, 1, { fill: 'var(--bm-chart-fill)' });

    // 范数恒为 1：一条不动的标尺，暖色表示「这里没有收敛」
    p.segment([X_COMP[0], 1], [X_COMP[1], 1], {
      color: 'var(--bm-chart-gap)',
      width: 1.6,
      dash: '6 5',
    });

    p.text(0.5, 1.36, '逐坐标看，这根 1 一路右移，每个固定分量最终都归零', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-default)',
    });
    p.text(0.5, 1.12, `‖e_n‖ ≡ 1：整体一步都没变小`, {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-status-warning)',
    });
  };

  /** 第二幕：把 x 交给测试泛函，读出一个标量 */
  const drawFunctionalView = (p: Plot, n: number): void => {
    p.setDomain(X_COMP, Y_BARS);
    p.axes({ grid: true, xLabel: '分量 k', yLabel: '取值' });

    // 测试泛函 y_k = 1/k
    p.curve((k) => 1 / k, {
      from: 1,
      to: LEN,
      color: 'var(--bm-chart-outline)',
      width: 2.2,
      dash: '6 5',
    });

    // 被读的 e_n：柱子弱化，只作为「被检验的对象」
    bar(p, n, 1, { fill: 'var(--bm-chart-fill)', opacity: 0.3 });

    // ⟨y, e_n⟩ = y_n：从整根柱子只取出这一点
    const reading = unitReadout(testFunctional(1, LEN), n);
    p.segment([n, 1], [n, reading], {
      color: 'var(--bm-chart-outline)',
      width: 1.2,
      dash: '3 4',
      opacity: 0.75,
    });
    p.dot(n, reading, {
      r: 5.5,
      fill: 'var(--bm-chart-dot)',
      label: `⟨y,e_n⟩ = ${fmt(reading, 3)}`,
      labelAt: 'bottom',
    });

    p.text(0.5, 1.36, '把 x 交进测试泛函 y，只读出一个标量', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-default)',
    });
    p.text(0.5, 1.12, '虚线是 y_k = 1/k；读数正好是第 n 个分量', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });
  };

  /** 第三幕：强收敛 —— 整体误差归零 */
  const drawStrong = (p: Plot, n: number): void => {
    p.setDomain(X_COMP, Y_BARS);
    p.axes({ grid: true, xLabel: '分量 k', yLabel: '取值' });

    const limit = geometricLimit(LEN);
    const prefix = geometricPrefix(n, LEN);

    // 极限 x：虚线描边
    for (let k = 1; k <= LEN; k += 1) {
      bar(p, k, limit[k - 1], {
        fill: 'none',
        stroke: 'var(--bm-chart-outline)',
        strokeWidth: 1.4,
        dash: '5 4',
      });
    }
    // 前 n 项：已经和极限重合
    for (let k = 1; k <= LEN; k += 1) {
      if (prefix[k - 1] > 0) bar(p, k, prefix[k - 1], { fill: 'var(--bm-chart-fill)' });
    }
    // 还差的尾巴：暖色
    for (let k = n + 1; k <= LEN; k += 1) {
      bar(p, k, limit[k - 1], { fill: 'var(--bm-chart-gap)', opacity: 0.85 });
    }

    p.text(0.5, 1.36, '蓝色是 x_n，虚线是极限 x，暖色是没盖住的尾巴', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-default)',
    });
    p.text(0.5, 1.12, `‖x_n − x‖ = ${fmtTiny(prefixError(n))}`, {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-status-warning)',
    });
  };

  /** 第四幕：一致收敛 —— sup 范数下的强收敛 */
  const drawUniform = (p: Plot, n: number): void => {
    p.setDomain([0, 1.05], [-0.06, 1.18]);
    p.axes({ grid: true, xLabel: 't', yLabel: 'f_n(t)' });

    // 逐点极限：t < 1 处为 0（t = 1 处是 1，所以断开一小段）
    p.segment([0, 0], [0.985, 0], {
      color: 'var(--bm-chart-outline)',
      width: 2,
      dash: '6 5',
    });

    p.curve((t) => uniformPower(n, t), {
      from: 0,
      to: 1,
      color: 'var(--bm-chart-line)',
      width: 2.6,
    });

    // 最坏的一点：t = 1 处永远是 1
    p.dot(1, 1, {
      r: 5.5,
      fill: 'var(--bm-chart-gap)',
      label: 't=1 处恒为 1',
      labelAt: 'left',
    });

    p.text(0.04, 1.11, 'n 越大曲线越贴近 0，右端点却始终在 1', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-default)',
    });
    p.text(0.98, 1.14, 'sup|f_n − f| = 1', {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-status-warning)',
    });
  };

  const drawTimed = (phase: Phase): void => {
    const p = plot;
    if (!p) return;
    const n = nAt(phase.local);

    p.clear();
    if (phase.index === 0) drawPointwise(p, n);
    else if (phase.index === 1) drawFunctionalView(p, n);
    else if (phase.index === 2) drawStrong(p, n);
    else drawUniform(p, n);

    // 四个读数由同一个 n 算出：两个归零，两个不降
    reads?.norm.set(fmt(l2Norm(unitVec(n, LEN)), 3));
    reads?.weak.set(fmt(unitReadout(testFunctional(1, LEN), n), 3));
    reads?.strong.set(fmtTiny(prefixError(n)));
    reads?.uniform.set(fmt(uniformGap(), 2));
  };

  /** 交互节：换一个测试泛函，弱收敛的读数照样趋于 0 */
  const drawFree = (): void => {
    const p = freePlot;
    if (!p) return;
    const n = clamp(Math.round(nFree), 1, LEN);
    const y = testFunctional(pFree, LEN);

    p.clear();
    p.setDomain(X_COMP, [-0.1, 1.24]);
    p.axes({ grid: true, xLabel: '分量 k', yLabel: '取值' });

    // 两支参考泛函：衰减更慢 / 更快
    for (const pRef of [0.7, 2.4]) {
      p.curve((k) => k ** -pRef, {
        from: 1,
        to: LEN,
        color: 'var(--bm-chart-outline)',
        width: 1.3,
        dash: '4 4',
        opacity: 0.45,
      });
    }
    // 当前 p 的测试泛函
    p.curve((k) => k ** -pFree, {
      from: 1,
      to: LEN,
      color: 'var(--bm-chart-outline)',
      width: 2.2,
      dash: '6 5',
    });

    // 被读的 e_n
    bar(p, n, 1, { fill: 'var(--bm-chart-fill)', opacity: 0.28 });
    p.segment([n, 1], [n, y[n - 1]], {
      color: 'var(--bm-chart-outline)',
      width: 1.2,
      dash: '3 4',
      opacity: 0.75,
    });
    p.dot(n, y[n - 1], {
      r: 5.5,
      fill: 'var(--bm-chart-dot)',
      label: `⟨y,e_n⟩ = ${fmt(y[n - 1], 3)}`,
      labelAt: 'bottom',
    });

    p.text(0.45, 1.16, `y_k = 1/k^p，p = ${fmt(pFree, 2)}（细虚线是 p = 0.7 与 2.4）`, {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    freeReads?.read.set(fmt(y[n - 1], 3));
    freeReads?.norm.set(fmt(l2Norm(unitVec(n, LEN)), 3));
    freeReads?.ynorm.set(fmt(testNorm(pFree), 3));
  };

  return lesson(
    {
      title: '逐点、弱与强',
      intro: '同一个序列，逐坐标看、用泛函看、用范数看，会得到三种不同的收敛。',
      seconds: [3.0, 4.2, 4.0, 4.4],
      captions: [
        '逐坐标看 $e_n$ 的每个分量都归零，可 $\\|e_n\\|\\equiv 1$，整体一点没变小。',
        '换测试泛函的视角：对每个 $y\\in\\ell^2$，读数 $\\langle y,e_n\\rangle=y_n\\to 0$，这就是弱收敛。',
        '强收敛要求整体误差 $\\|x_n-x\\|\\to 0$：$x_n$ 取 $x_k=2^{-k}$ 的前 $n$ 项，尾巴迅速归零。',
        '一致收敛是 sup 范数下的强收敛：$t^n$ 逐点趋于 0，但 $t\\to1$ 处差距恒为 1，所以不一致收敛。',
      ],
      pauseAtSegments: [0, 2],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: W,
          height: H,
          padding: PAD,
          xDomain: X_COMP,
          yDomain: Y_BARS,
          equal: false,
        });
        drawTimed({ index: 0, local: 0 });
      },
      mountPanel(host) {
        const live = document.createElement('div');
        live.setAttribute('aria-live', 'polite');
        host.append(live);

        card(live, {
          title: '两个尺度',
          body: '强收敛要求整体误差归零；弱收敛只要求每个测试泛函下的读数归零。',
          formula:
            '\\|x_n-x\\|\\to0 \\;\\Longrightarrow\\; \\langle y,x_n\\rangle\\to\\langle y,x\\rangle',
        });
        reads = {
          norm: readout(live, { label: '‖e_n‖（不降）', value: '1.000' }),
          weak: readout(live, { label: '⟨y, e_n⟩ = y_n（归零）', value: '0.200' }),
          strong: readout(live, { label: '‖x_n − x‖（归零）', value: '0.018' }),
          uniform: readout(live, { label: 'sup|f_n − f|（不降）', value: '1.00' }),
        };
        hint(live, '四个读数用同一个 $n$ 同时算出：两个趋于 0，两个原地不动。');
        drawTimed({ index: 0, local: 0 });
      },
      update(_t, phase) {
        drawTimed(phase);
      },
    },
    {
      title: '换一个测试泛函',
      captions: [
        '拖 $n$ 与 $p$：$\\langle y,e_n\\rangle$ 随 $n$ 趋于 0，而 $\\|e_n\\|$ 一直是 1。',
      ],
      columns: 1,
      mountFigure(host) {
        freePlot = new Plot(host, {
          width: W,
          height: H,
          padding: PAD,
          xDomain: X_COMP,
          yDomain: [-0.1, 1.24],
          equal: false,
        });
        drawFree();
      },
      mountPanel(host) {
        const live = document.createElement('div');
        live.setAttribute('aria-live', 'polite');
        host.append(live);

        slider(live, {
          label: 'n（序列下标）',
          min: 1,
          max: LEN,
          step: 1,
          value: nFree,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            nFree = Math.round(value);
            drawFree();
          },
        });
        slider(live, {
          label: 'p（y 的衰减指数）',
          min: 0.7,
          max: 3,
          step: 0.05,
          value: pFree,
          format: (v) => fmt(v, 2),
          onInput(value) {
            pFree = value;
            drawFree();
          },
        });
        freeReads = {
          read: readout(live, { label: '⟨y, e_n⟩', value: '0.200' }),
          norm: readout(live, { label: '‖e_n‖', value: '1.000' }),
          ynorm: readout(live, { label: '‖y‖（测试泛函）', value: '1.283' }),
        };
        hint(live, '$y_k=1/k^p$ 在 $p>1/2$ 时属于 $\\ell^2$；$n$ 再大，$\\|e_n\\|$ 也不会变小。');
        drawFree();
      },
    },
  );
}

/** 旧名字的兼容导出（注册表也会找 create 开头的导出） */
export const createViz = createConvergenceViz;
