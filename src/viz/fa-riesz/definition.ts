/**
 * 里斯表示定理
 *
 * 一句话：实 Hilbert 空间上每个连续线性泛函 f 都是和某个固定向量 a 的内积 ——
 * 当 a≠0 时，a 是等高线的法向、也是单位球上达到 ‖a‖ 的方向，且 ‖f‖=‖a‖；a=0 时任意单位向量都取到 0。
 *
 * 第一节（播放）三幕：等高线是一族平行线 → 代表向量垂直于它们 → 范数取在 a/‖a‖；
 * 第二节（交互）拖 a 的两个分量。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { L2_NORM, functionalNorm, levelLine, maximizer, type Vec2 } from './math';


/** Vec2 / 元组 → Plot 需要的 Point */
const pt = (v: Vec2 | readonly number[]): [number, number] => {
  const anyV = v as unknown as { x?: number; y?: number; 0?: number; 1?: number };
  return typeof anyV.x === 'number'
    ? [anyV.x, anyV.y ?? 0]
    : [Number(anyV[0]), Number(anyV[1])];
};
const seg = (p: Plot, a: Vec2 | readonly number[], b: Vec2 | readonly number[], o?: Parameters<Plot['segment']>[2]): void =>
  p.segment(pt(a), pt(b), o);
const arrow = (p: Plot, a: Vec2 | readonly number[], b: Vec2 | readonly number[], o?: Parameters<Plot['arrow']>[2]): void =>
  p.arrow(pt(a), pt(b), o);

const PAD = [30, 36, 46, 56] as const;
const W = 580;
const H = 500;
const A0: Vec2 = { x: 1.3, y: 0.9 };
const SECONDS = [2.8, 3.4, 3.6] as const;
const ENDS = timing(SECONDS).ends;

export function createViz() {
  let plot: Plot | null = null;
  let freePlot: Plot | null = null;
  let a: Vec2 = { ...A0 };
  let reads: {
    norm: ReturnType<typeof readout>;
    max: ReturnType<typeof readout>;
  } | null = null;
  let freeReads: {
    norm: ReturnType<typeof readout>;
    max: ReturnType<typeof readout>;
  } | null = null;

  const circleRadius = (p: Plot): number => Math.abs(p.sx(1) - p.sx(0));

  const drawTimed = (t: number): void => {
    const p = plot;
    if (!p) return;
    const { index, local } = phaseOf(t, ENDS);
    const na = functionalNorm(A0);

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    if (index === 0) {
      // 第一幕：等高线逐条出现，离得越远 f 的值越大
      for (const c of [-1, 0, 1, 2]) {
        const alpha = smoothstep(c === -1 ? 0 : (c + 1) / 3 - 0.15, (c + 1) / 3 + 0.2, local);
        if (alpha < 0.01) continue;
        const line = levelLine(A0, c, 4.2);
        seg(p, line.from, line.to, {
          color: 'var(--bm-chart-outline)',
          width: 1.6,
          dash: '6 5',
          opacity: alpha * 0.9,
        });
        p.text(line.anchor.x, line.anchor.y, `f=${c}`, {
          anchor: 'end',
          size: 12,
          color: 'var(--bm-fg-muted)',
        });
      }
      p.text(0.1, -2.55, '同一条线上的点，f 的取值相同', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-default)',
      });
    } else if (index === 1) {
      // 第二幕：代表向量垂直于所有等高线
      for (const c of [-1, 0, 1, 2]) {
        const line = levelLine(A0, c, 4.2);
        seg(p, line.from, line.to, {
          color: 'var(--bm-chart-outline)',
          width: 1.4,
          dash: '6 5',
          opacity: 0.7,
        });
      }
      arrow(p, [0, 0], A0, { color: 'var(--bm-chart-line)', width: 2.8, label: 'a' });
      p.dot(A0.x, A0.y, { r: 5 });
      p.text(0.15, -2.55, 'a 与每条等高线都垂直', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-default)',
      });
    } else {
      // 第三幕：单位球上的最大值就是 ‖a‖
      p.circle(0, 0, circleRadius(p), {
        stroke: 'var(--bm-chart-outline)',
        width: 1.4,
        dash: '5 5',
      });
      arrow(p, [0, 0], A0, { color: 'var(--bm-chart-line)', width: 2.6, label: 'a' });
      const m = maximizer(A0);
      seg(p, [0, 0], m, { color: 'var(--bm-chart-line)', width: 2.2, opacity: 0.8 });
      p.dot(m.x, m.y, { r: 6, fill: 'var(--bm-chart-dot)', label: 'a/‖a‖', labelAt: 'top' });
      p.text(-2.7, -2.55, `‖f‖ = ‖a‖ = ${na.toFixed(3)}`, {
        anchor: 'start',
        size: 14,
        color: 'var(--bm-fg-strong)',
      });
    }

    reads?.norm.set(functionalNorm(A0).toFixed(3));
    reads?.max.set(functionalNorm(A0).toFixed(3));
  };

  const drawFree = (): void => {
    const p = freePlot;
    if (!p) return;
    const na = functionalNorm(a);
    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });
    p.circle(0, 0, circleRadius(p), {
      stroke: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '5 5',
    });

    for (const c of [0, na]) {
      const line = levelLine(a, c, 4.4);
      seg(p, line.from, line.to, {
        color: 'var(--bm-chart-outline)',
        width: 1.5,
        dash: '6 5',
        opacity: 0.85,
      });
      p.text(line.anchor.x, line.anchor.y, `f=${c.toFixed(2)}`, {
        anchor: 'end',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }

    arrow(p, [0, 0], a, { color: 'var(--bm-chart-line)', width: 2.8, label: 'a' });
    if (na > 1e-9) {
      const m = maximizer(a);
      p.dot(m.x, m.y, { r: 5.5, fill: 'var(--bm-chart-dot)', label: 'argmax', labelAt: 'top' });
    }
    p.text(-2.7, -2.55, na > 1e-9 ? '单位圆上 f 的最大值恰是 ‖a‖' : '零泛函：单位圆上处处取 0', {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-default)',
    });

    freeReads?.norm.set(na.toFixed(3));
    freeReads?.max.set(na.toFixed(3));
  };

  return lesson(
    {
      title: '泛函的等高线',
      intro: 'f(x)=⟨x,a⟩ 把每个点映成一个数。同一个数落在一条直线上。',
      seconds: SECONDS,
      captions: [
        '等高线是一族平行直线：f 沿着法向增大。',
        '于是所有等高线共用同一个法向 —— 那就是代表向量 a。',
        '‖f‖ 是 f 在单位球上的最大值，取在 x = a/‖a‖，正好等于 ‖a‖。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: W,
          height: H,
          padding: PAD,
          xDomain: [-3.1, 3.1],
          yDomain: [-2.9, 2.9],
          equal: true,
        });
        drawTimed(0);
      },
      mountPanel(host) {
        card(host, {
          title: 'Riesz 表示',
          body: '代表向量 a 就是泛函本身，范数相等。',
          formula: 'f(x)=\\langle x,a\\rangle,\\qquad \\|f\\|=\\|a\\|',
        });
        reads = {
          norm: readout(host, { label: '‖a‖', value: functionalNorm(A0).toFixed(3) }),
          max: readout(host, { label: '单位圆上 max f', value: functionalNorm(A0).toFixed(3) }),
        };
        hint(
          host,
          `无限维例子：$L^2[0,1]$ 上 $f(g)=\\int_0^1 t\\,g(t)\\,dt$ 的代表向量是 $h(t)=t$，范数 $1/\\sqrt{3}\\approx ${L2_NORM.toFixed(3)}$。`,
        );
      },
      update(t) {
        drawTimed(t);
      },
    },
    {
      title: '换一个泛函',
      captions: ['拖 a 的两个分量：等高线跟着转，max f 与 ‖a‖ 始终相等。'],
      columns: 1,
      mountFigure(host) {
        freePlot = new Plot(host, {
          width: W,
          height: H,
          padding: PAD,
          xDomain: [-3.1, 3.1],
          yDomain: [-2.9, 2.9],
          equal: true,
        });
        drawFree();
      },
      mountPanel(host) {
        slider(host, {
          label: 'a₁',
          min: -2,
          max: 2,
          step: 0.01,
          value: a.x,
          onInput(value) {
            a = { x: value, y: a.y };
            drawFree();
          },
        });
        slider(host, {
          label: 'a₂',
          min: -2,
          max: 2,
          step: 0.01,
          value: a.y,
          onInput(value) {
            a = { x: a.x, y: value };
            drawFree();
          },
        });
        freeReads = {
          norm: readout(host, { label: '‖a‖', value: functionalNorm(a).toFixed(3) }),
          max: readout(host, { label: '单位圆上 max f', value: functionalNorm(a).toFixed(3) }),
        };
        hint(host, '把 a 拖到原点附近，泛函就趋近于零泛函。');
      },
    },
  );
}
