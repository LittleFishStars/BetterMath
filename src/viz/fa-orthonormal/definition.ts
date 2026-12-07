/**
 * 规范正交系与傅里叶展开
 *
 * 一句话：把 f 一项一项地往正交系上投影，部分和在 $(-\pi,\pi)$ 内逐点逼近 f；
 * 端点 $x=\pm\pi$ 处周期延拓的左右极限平均为 0，部分和也收敛到 0；
 * 同时「已捕获的能量」单调上升，Bessel 不等式的缺口趋于 0，变成 Parseval 等式。
 *
 * 第一节（播放）三幕：一项差得远 → 项数增加贴合 → 能量视角看缺口；
 * 第二节（交互）拖项数，并可显示残差。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { ENERGY_TOTAL, PI, besselGap, energyPartial, partialSum } from './math';

const PAD = [30, 36, 46, 56] as const;
const W = 620;
const H = 460;
const SECONDS = [2.4, 5.2, 3.6] as const;
const ENDS = timing(SECONDS).ends;

const sampleCurve = (n: number, from = -PI, to = PI, steps = 400) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const x = from + ((to - from) * i) / steps;
    return [x, partialSum(x, n)] as const;
  });

export function createViz() {
  let plot: Plot | null = null;
  let freePlot: Plot | null = null;
  let freeN = 12;
  let showResidual = false;
  let reads: {
    n: ReturnType<typeof readout>;
    energy: ReturnType<typeof readout>;
    gap: ReturnType<typeof readout>;
  } | null = null;
  let freeReads: {
    n: ReturnType<typeof readout>;
    energy: ReturnType<typeof readout>;
    gap: ReturnType<typeof readout>;
  } | null = null;

  const drawTimed = (t: number): void => {
    const p = plot;
    if (!p) return;
    const { index, local } = phaseOf(t, ENDS);
    const n = index === 0 ? 1 : index === 1 ? Math.round(1 + 14 * smoothstep(0.05, 0.95, local)) : 15;

    if (index < 2) {
      p.setDomain([-Math.PI, Math.PI], [-4.4, 4.4]);
      p.clear();
      p.axes({ xLabel: 'x', yLabel: 'y' });
      p.curve((x) => x, {
        from: -PI + 0.02,
        to: PI - 0.02,
        color: 'var(--bm-chart-outline)',
        width: 1.6,
        dash: '6 5',
        opacity: 0.85,
      });
      p.curve(sampleCurve(n), { color: 'var(--bm-chart-line)', width: 2.6 });
      p.text(-3.0, 3.7, `S_${n}（${n} 项）`, { anchor: 'start', size: 12, color: 'var(--bm-fg-strong)' });
      p.text(3.05, 3.7, 'f(x)=x', { anchor: 'end', size: 12, color: 'var(--bm-fg-muted)' });
      reads?.n.set(String(n));
    } else {
      const energy = energyPartial(n);
      const gap = ENERGY_TOTAL - energy;
      p.setDomain([0, 6], [0, 7.6]);
      p.clear();
      p.axes({ xLabel: '能量', yLabel: '', xTicks: 3, yTicks: 4 });
      p.rect(0.6, 0, 2.0, energy, { fill: 'var(--bm-chart-fill)', opacity: 0.9, rx: 6 });
      p.rect(0.6, energy, 2.0, gap, { fill: 'var(--bm-chart-gap)', opacity: 0.9, rx: 6 });
      p.segment([0.4, ENERGY_TOTAL], [5.4, ENERGY_TOTAL], {
        color: 'var(--bm-chart-line)',
        width: 1.8,
        dash: '6 5',
      });
      p.text(1.6, ENERGY_TOTAL + 0.3, `‖f‖² = ${ENERGY_TOTAL.toFixed(3)}`, {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-fg-default)',
      });
      p.text(1.6, energy / 2, `已捕获 ${energy.toFixed(2)}`, {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
      p.text(1.6, energy + gap / 2, `缺口 ${gap.toFixed(2)}`, {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-status-warning)',
      });
      reads?.n.set(String(n));
    }

    const energy = energyPartial(n);
    reads?.energy.set(`≈ ${energy.toFixed(2)}`);
    reads?.gap.set(`≈ ${(ENERGY_TOTAL - energy).toFixed(2)}`);
  };

  const drawFree = (): void => {
    const p = freePlot;
    if (!p) return;
    p.clear();
    p.axes({ xLabel: 'x', yLabel: 'y' });
    p.curve((x) => x, {
      from: -PI + 0.02,
      to: PI - 0.02,
      color: 'var(--bm-chart-outline)',
      width: 1.6,
      dash: '6 5',
      opacity: 0.85,
    });
    if (showResidual) {
      p.area(
        (x) => x - partialSum(x, freeN),
        { from: -PI + 0.02, to: PI - 0.02, fill: 'var(--bm-chart-gap)', opacity: 0.55 },
      );
    }
    p.curve(sampleCurve(freeN), { color: 'var(--bm-chart-line)', width: 2.6 });
    freeReads?.n.set(String(freeN));
    const energy = energyPartial(freeN);
    freeReads?.energy.set(`≈ ${energy.toFixed(2)}`);
    freeReads?.gap.set(`≈ ${(ENERGY_TOTAL - energy).toFixed(2)}`);
  };

  return lesson(
    {
      title: '一项一项地投影',
      intro: '把 f(x)=x 投影到 sin x, sin 2x, … 上。先看只取一项时差多少。',
      seconds: SECONDS,
      captions: [
        '只留第一项 $2\\sin x$：形状对了一点点，还差得远。',
        '逐项加上去，部分和在中间段迅速贴合 f(x)=x。',
        '换能量视角：已捕获的 $\\sum b_n^2$ 顶到 $\\|f\\|^2$，缺口趋于 0。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: W,
          height: H,
          padding: PAD,
          xDomain: [-PI, PI],
          yDomain: [-4.4, 4.4],
        });
        drawTimed(0);
      },
      mountPanel(host) {
        card(host, {
          title: 'Fourier 系数',
          body: '每个系数就是把 f 投影到基函数上。',
          formula: 'b_n=\\langle x,\\sin nx\\rangle=\\frac{2(-1)^{n+1}}{n}',
        });
        reads = {
          n: readout(host, { label: '项数 N', value: '1' }),
          energy: readout(host, { label: 'Σ bₙ²（已捕获）', value: `≈ ${energyPartial(1).toFixed(2)}` }),
          gap: readout(host, { label: 'Bessel 缺口', value: `≈ ${besselGap(1).toFixed(2)}` }),
        };
        hint(host, '拖进度条看项数增加：曲线一点点贴上 f(x)=x，右侧两个读数此消彼长。');
      },
      update(t) {
        drawTimed(t);
      },
    },
    {
      title: '自己调项数',
      captions: ['拖项数 n，打开「显示残差」看误差集中在哪些位置。'],
      columns: 1,
      mountFigure(host) {
        freePlot = new Plot(host, {
          width: W,
          height: H,
          padding: PAD,
          xDomain: [-PI, PI],
          yDomain: [-4.4, 4.4],
        });
        drawFree();
      },
      mountPanel(host) {
        slider(host, {
          label: '项数 n',
          min: 1,
          max: 40,
          step: 1,
          value: freeN,
          onInput(value) {
            freeN = Math.round(value);
            drawFree();
          },
        });
        toggle(host, {
          label: '显示残差 f − Sₙ',
          value: showResidual,
          onChange(value) {
            showResidual = value;
            drawFree();
          },
        });
        freeReads = {
          n: readout(host, { label: '项数 N', value: String(freeN) }),
          energy: readout(host, { label: 'Σ bₙ²', value: `≈ ${energyPartial(freeN).toFixed(2)}` }),
          gap: readout(host, { label: 'Bessel 缺口', value: `≈ ${besselGap(freeN).toFixed(2)}` }),
        };
        hint(host, '拖 n 看蓝色面积变大、暖色缺口变小；打开残差看误差集中在端点附近。');
      },
    },
  );
}
