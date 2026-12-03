/**
 * 对偶空间与外形式
 *
 * 一句话：1-形式是「等高线的密度」，吃一个向量吐出跨过几条线；
 * 2-形式是「有向面积」，吃两个向量吐出它们张成的平行四边形面积 —— 还带符号。
 *
 * 第一节（动，3 幕）：等高线族 → 向量跨过几条线 → 转到核为 0、转到法向取到 |ω|。
 * 第二节（交互）：两个向量张成的有向面积，拖到共线就变 0，越过就变号。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { el } from '../svg';
import {
  OMEGA,
  apply,
  covectorDir,
  crossings,
  formNorm,
  kernelDir,
  levelSegments,
  wedge,
  type Box,
  type V2,
} from './math';

const TIMER = timing([2.6, 3.2, 3.8]);

const X_DOMAIN: readonly [number, number] = [-3.2, 3.2];
const Y_DOMAIN: readonly [number, number] = [-2.4, 2.4];
const BOX: Box = { x0: X_DOMAIN[0], x1: X_DOMAIN[1], y0: Y_DOMAIN[0], y1: Y_DOMAIN[1] };

/** 测试向量的长度 */
const V_LEN = 2.2;
const THETA_MAX = Math.atan2(OMEGA.b, OMEGA.a);
const THETA_KERNEL = THETA_MAX + Math.PI / 2;

const fmt = (v: number): string => (Math.abs(v) < 5e-4 ? '0' : v.toFixed(2));

export function createViz() {
  // ── 第一节：1-形式是等高线密度 ──────────────────────────
  let plotA: Plot | null = null;
  let readsA: {
    value: ReturnType<typeof readout>;
    crossed: ReturnType<typeof readout>;
    norm: ReturnType<typeof readout>;
  } | null = null;

  const drawForm = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER.ends);

    // 第三幕让 v 从第一幕的位置继续往前转：先经过法向（读数最大），
    // 再经过核方向（读数归零），最后转成负的。角度单调，画面不跳。
    const theta =
      index === 0 || index === 1
        ? 0.18
        : lerp(0.18, THETA_KERNEL + 0.9, smoothstep(0.05, 0.92, local));
    const v: V2 = [V_LEN * Math.cos(theta), V_LEN * Math.sin(theta)];
    const value = apply(OMEGA, v);

    const linesIn = smoothstep(0.02, 0.45, t);
    const arrowIn = index === 0 ? 0 : index === 1 ? smoothstep(0.1, 0.5, local) : 1;
    const axesIn = index >= 2 ? smoothstep(0.02, 0.35, local) : 0;

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y', grid: false, xTicks: 4, yTicks: 4 });

    // 等高线族：f = a x + b y = k
    const levels = levelSegments(OMEGA, BOX, -4, 4);
    for (const level of levels) {
      const isZero = level.k === 0;
      plot.segment(level.from, level.to, {
        color: isZero ? 'var(--bm-chart-divider)' : 'var(--bm-chart-outline)',
        width: isZero ? 1.4 : 1,
        ...(isZero ? {} : { dash: '5 5' }),
        opacity: (isZero ? 0.85 : 0.5) * linesIn,
      });
      if (level.k === 1) {
        plot.text(level.to[0] - 0.12, level.to[1] + 0.16, 'f = 1', {
          anchor: 'end',
          size: 11,
          color: 'var(--bm-fg-muted)',
        });
      }
    }

    // 第三幕：核方向与法向
    if (axesIn > 0.01) {
      const kd = kernelDir(OMEGA);
      const nd = covectorDir(OMEGA);
      plot.segment([-kd[0] * 3, -kd[1] * 3], [kd[0] * 3, kd[1] * 3], {
        color: 'var(--bm-chart-line)',
        width: 1.4,
        dash: '2 4',
        opacity: 0.7 * axesIn,
      });
      plot.arrow([0, 0], [nd[0] * 1.5, nd[1] * 1.5], {
        color: 'var(--bm-chart-line)',
        width: 1.6,
        head: 7,
        opacity: 0.75 * axesIn,
      });
      plot.text(kd[0] * 2.5, kd[1] * 2.5 + 0.16, '核：读数为 0', {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
      plot.text(nd[0] * 1.62, nd[1] * 1.62 + 0.2, '法向：读数最大', {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 向量 v 与它跨过的线
    if (arrowIn > 0.02) {
      plot.arrow([0, 0], v, {
        color: 'var(--bm-accent)',
        width: 2.6,
        head: 9,
        opacity: arrowIn,
      });
      for (const hit of crossings(OMEGA, v)) {
        plot.dot(hit.at[0], hit.at[1], { r: 3.6, fill: 'var(--bm-chart-dot)', opacity: arrowIn });
      }
      plot.text(v[0] + 0.12, v[1] + 0.18, 'v', {
        anchor: 'start',
        size: 14,
        color: 'var(--bm-fg-strong)',
      });
    }

    const crossed = Math.floor(Math.abs(value));
    readsA?.value.set(fmt(value));
    readsA?.crossed.set(`${crossed} 条`);
    readsA?.norm.set(fmt(formNorm(OMEGA)));
  };

  // ── 第二节：2-形式是有向面积 ────────────────────────────
  let plotB: Plot | null = null;
  const angles = { v: 0.42, w: 1.55 };
  let readsB: {
    det: ReturnType<typeof readout>;
    sign: ReturnType<typeof readout>;
    swap: ReturnType<typeof readout>;
  } | null = null;

  const drawArea = (): void => {
    const plot = plotB;
    if (!plot) return;
    const v: V2 = [1.5 * Math.cos(angles.v), 1.5 * Math.sin(angles.v)];
    const w: V2 = [1.5 * Math.cos(angles.w), 1.5 * Math.sin(angles.w)];
    const det = wedge(v, w);
    const swapped = wedge(w, v);

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y', grid: false, xTicks: 4, yTicks: 4 });

    // 平行四边形：由 v、w 张成
    const quad: V2[] = [[0, 0], v, [v[0] + w[0], v[1] + w[1]], w];
    const layer = plot.layer();
    layer.append(
      el('polygon', {
        points: quad.map(([x, y]) => `${plot.sx(x)},${plot.sy(y)}`).join(' '),
        fill: 'var(--bm-chart-area)',
        opacity: Math.abs(det) < 1e-3 ? 0.2 : 0.85,
        ...(det < 0 ? { 'stroke-dasharray': '4 4', stroke: 'var(--bm-chart-outline)', 'stroke-width': 1.2 } : {}),
      }),
    );

    plot.arrow([0, 0], v, { color: 'var(--bm-accent)', width: 2.4, head: 9 });
    plot.arrow([0, 0], w, { color: 'var(--bm-chart-line)', width: 2.4, head: 9, dash: '7 4' });
    plot.text(v[0] + 0.1, v[1] + 0.16, 'v', { anchor: 'start', size: 14, color: 'var(--bm-fg-strong)' });
    plot.text(w[0] + 0.1, w[1] + 0.16, 'w', { anchor: 'start', size: 14, color: 'var(--bm-fg-strong)' });

    // 读数：有向面积与它的符号
    const sign = Math.abs(det) < 1e-3 ? 0 : Math.sign(det);
    readsB?.det.set(fmt(det));
    readsB?.sign.set(sign === 0 ? '共线：面积为 0' : sign > 0 ? '逆时针（正）' : '顺时针（负）');
    readsB?.swap.set(fmt(swapped));

    if (Math.abs(det) < 1e-3) {
      plot.text(0, -0.36, 'v ∥ w，平行四边形退化成一条线', {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }
  };

  return lesson(
    {
      title: '1-形式：等高线的密度',
      intro: '余向量不是箭头，而是一族线：它数的是「跨过几条」。',
      seconds: [2.6, 3.2, 3.8],
      captions: [
        '1-形式 $\\omega=dx+0.65\\,dy$ 就是这族等距的等高线。',
        '向量跨过几条线，$\\omega(v)$ 就是几 —— 这是个线性读数。',
        '法向上读数最大，核方向上归零 —— 中间连续变化。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 720,
          height: 500,
          xDomain: X_DOMAIN,
          yDomain: Y_DOMAIN,
          equal: true,
        });
        drawForm(0);
      },
      mountPanel(host) {
        readsA = {
          value: readout(host, { label: 'ω(v)' }),
          crossed: readout(host, { label: '跨过的线' }),
          norm: readout(host, { label: '|ω|' }),
        };
        card(host, {
          title: '余向量',
          body: '1-形式住在切空间的对偶里：它把向量线性地送到数，自己没有「方向」，只有密度。',
          formula: '\\omega(v)=a\\,v_x+b\\,v_y',
        });
        hint(host, '相邻两条线间距 $1/|\\omega|$。单位向量读数最大就是 $|\\omega|$；这里 $v$ 长 2.2，所以读数最大 $2.2|\\omega|$。');
      },
      update(t) {
        drawForm(t);
      },
    },
    {
      title: '2-形式：有向面积',
      intro: '把两个向量交给 $dx\\wedge dy$，它回一个带符号的面积。',
      captions: ['拖两个向量：共线时面积为 0，越过就变号。'],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 720,
          height: 500,
          xDomain: [-2.6, 2.6],
          yDomain: [-2.6, 2.6],
          equal: true,
        });
        drawArea();
      },
      mountPanel(host) {
        readsB = {
          det: readout(host, { label: 'dx∧dy(v, w)' }),
          sign: readout(host, { label: '定向' }),
          swap: readout(host, { label: '交换后 (w, v)' }),
        };
        slider(host, {
          label: 'v 的角度',
          min: 0,
          max: Math.PI * 2,
          step: 0.01,
          value: angles.v,
          format: (value) => `${((value * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            angles.v = value;
            drawArea();
          },
        });
        slider(host, {
          label: 'w 的角度',
          min: 0,
          max: Math.PI * 2,
          step: 0.01,
          value: angles.w,
          format: (value) => `${((value * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            angles.w = value;
            drawArea();
          },
        });
        card(host, {
          title: '反对称',
          body: '交换两个自变量，2-形式变号；这是「有向」面积的代数说法。',
          formula: 'dx\\wedge dy(w,v)=-dx\\wedge dy(v,w)',
        });
      },
      update() {
        // 本节由滑杆驱动
      },
    },
  );
}
