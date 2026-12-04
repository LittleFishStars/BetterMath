/**
 * 洛必达法则与不定式
 *
 * 一句话：0/0 型不定式的极限，等于分子分母在交点处两条切线的斜率之比。
 *
 * 第一节：sin x / x 在 0 处分子分母同时为 0，直接代入得到 0/0 没有意义；
 * 第二节：在 0 处各画一条切线，切线斜率之比 1/1 就是答案；
 * 第三节：拖滑杆让 x 从两侧逼近 0，看比值 f/g 如何稳定到极限，并换例子验证。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { CASES, ratio, tangent, type LHRCase } from './math';

const TIMER = timing([2.6, 3.4, 4.4]);
const T_ENDS = TIMER.ends;

export function createViz() {
  let plot: Plot | null = null;
  let caseIdx = 0;
  let userX = 0.8;
  let lastT = 0;
  let ratioRead: ReturnType<typeof readout> | null = null;
  let slopeRead: ReturnType<typeof readout> | null = null;
  let xSlider: ReturnType<typeof slider> | null = null;

  const currentCase = (): LHRCase => CASES[caseIdx];

  const draw = (t: number): void => {
    if (!plot) return;
    const { index, local } = phaseOf(t, T_ENDS);
    const c = currentCase();

    // 第二幕：探测点从远处滑到 0；第三幕由滑杆接管 userX
    const approach = index === 0 ? 0 : index === 1 ? smoothstep(0, 0.9, local) : 1;
    const x = index === 2 ? Math.min(userX, c.xMax) : (1 - approach) * c.xMax * 0.6;

    plot.clear();
    plot.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // 分子 f（实线）与分母 g（虚线）
    plot.curve(c.f, { from: c.xMin, to: c.xMax, color: 'var(--bm-chart-line)', width: 2.6 });
    plot.curve(c.g, { from: c.xMin, to: c.xMax, color: 'var(--bm-chart-outline)', width: 2.2, dash: '5 4' });

    // 第二幕起：在 0 处画两条切线
    const tanAlpha = index === 1 ? smoothstep(0.1, 0.75, local) : index >= 2 ? 1 : 0;
    // 分母在 0 处的导数也为 0（如 (1−cos x)/x²）：两条切线都水平，一阶洛必达不够用
    const degenerate = Math.abs(c.dg(0)) < 1e-9;
    if (tanAlpha > 0.01 && degenerate) {
      plot.text(0.18, c.yMax - 0.28, '两条切线都水平：要再用一次洛必达', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
    } else if (tanAlpha > 0.01) {
      const tf = tangent(c, 0, 'f');
      const tg = tangent(c, 0, 'g');
      const span = c.xMax * 0.72;
      plot.curve(tf, { from: -span, to: span, color: 'var(--bm-accent)', width: 1.6, opacity: tanAlpha });
      plot.curve(tg, { from: -span, to: span, color: 'var(--bm-accent)', width: 1.6, opacity: tanAlpha * 0.7, dash: '4 4' });
    }

    // 第三幕：探测点处标出分子分母高度与比值
    if (index >= 2) {
      const fx = c.f(x);
      const gx = c.g(x);
      const r = ratio(c, x);

      plot.dot(x, fx, { r: 5, fill: 'var(--bm-chart-dot)' });
      plot.dot(x, gx, { r: 4, fill: 'var(--bm-chart-outline)', opacity: 0.9 });
      plot.segment([x, 0], [x, fx], { color: 'var(--bm-chart-line)', width: 1.4, opacity: 0.6 });
      plot.segment([x, 0], [x, gx], { color: 'var(--bm-chart-outline)', width: 1.4, opacity: 0.6, dash: '4 3' });

      ratioRead?.set(Number.isFinite(r) ? r.toFixed(4) : '仍是 0/0');
      // 一阶导之比；分母导数为 0 时（二阶不定式）要给的是该例真正的极限值
      const ratio0 = Math.abs(c.dg(0)) > 1e-9 ? c.df(0) / c.dg(0) : Number.NaN;
      slopeRead?.set(
        Number.isFinite(ratio0) ? ratio0.toFixed(4) : `${c.limit.toFixed(4)}（二阶）`,
      );
    }
  };

  return lesson({
    title: '0/0 到底是多少',
    intro: '直接代入，分子分母都是 0，得到一个「0/0」——它没有意义。',
    seconds: [2.6, 3.4, 4.4],
    captions: [
      '$x\\to 0$ 时 $\\sin x$ 和 $x$ 同时趋于 0，比值成了 $0/0$。',
      '在 0 处各作一条切线，两条切线斜率之比就是极限的线索。',
      '拖动 $x$ 逼近 0，看比值 $f/g$ 稳定到 $\\cos 0/1=1$。',
    ],
    pauseAtSegments: [2],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 620,
        height: 460,
        xDomain: [CASES[0].xMin, CASES[0].xMax],
        yDomain: [CASES[0].yMin, CASES[0].yMax],
      });
      draw(0);
    },
    mountPanel(host, ctx) {
      card(host, {
        title: '三个例子',
        body: '分子分母同趋于 0，但极限可能各不相同。',
      });
      ratioRead = readout(host, { label: 'f(x)/g(x) 当前值', value: '—' });
      slopeRead = readout(host, { label: '洛必达给出的极限', value: '—' });

      slider(host, {
        label: '例子', min: 0, max: 2, step: 1, value: 0,
        format: (v) => ['sin x / x', 'sin(3x)/x', '(1−cos x)/x²'][v],
        onInput: (v) => {
          caseIdx = Math.round(v);
          const c = CASES[caseIdx];
          plot?.setDomain([c.xMin, c.xMax], [c.yMin, c.yMax]);
          userX = c.xMax * 0.5;
          xSlider?.set(userX);
          if (ctx.progress < T_ENDS[2]) ctx.setProgress(T_ENDS[2]);
          draw(lastT);
        },
      });

      xSlider = slider(host, {
        label: '探测点 x', min: 0.001, max: 3.5, step: 0.001, value: userX,
        onInput: (v) => {
          userX = v;
          if (ctx.progress < T_ENDS[2]) ctx.setProgress(T_ENDS[2]);
          draw(lastT);
        },
      });

      hint(host, '洛必达法则：$\\lim\\dfrac{f}{g}=\\lim\\dfrac{f\'}{g\'}$（当 $0/0$ 且导数比存在时）。');
    },
    update(t) {
      lastT = t;
      draw(t);
    },
  });
}
