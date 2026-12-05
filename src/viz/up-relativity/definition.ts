/**
 * 狭义相对论时空观
 *
 * 在车厢系同时的两道闪光，在地面系并不同时：时空图上，
 * 地面系的「现在」是水平线，车厢系的「现在」是 ct=βx 的斜线。
 */
import { fmt } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { VizDefinition } from '../types';
import { EXAMPLE, gamma, timeGap, toGround, trainNow } from './math';

export function createViz(): VizDefinition {
  let plot: Plot | null = null;
  let beta: number = EXAMPLE.beta;
  let groundFrame = false;
  let lastT = 0;
  let outGap: ReturnType<typeof readout> | null = null;
  let outGamma: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    const p = plot;
    if (!p) return;
    const L = 2 * EXAMPLE.halfLength;
    const rear = toGround({ xPrime: -EXAMPLE.halfLength, ctPrime: 0 }, beta);
    const front = toGround({ xPrime: EXAMPLE.halfLength, ctPrime: 0 }, beta);

    p.setDomain([-5, 5], [-5, 5]);
    p.clear();
    p.axes({ xLabel: 'x', yLabel: 'ct（c=1）' });

    // 光锥：事件之间能否有因果联系
    p.segment([-5, -5], [5, 5], { color: 'var(--bm-chart-outline)', width: 1, dash: '3 7', opacity: 0.5 });
    p.segment([-5, 5], [5, -5], { color: 'var(--bm-chart-outline)', width: 1, dash: '3 7', opacity: 0.5 });

    // 地面系的现在：ct=0；车厢系的现在：ct=βx
    p.segment([-5, 0], [5, 0], { color: 'var(--bm-chart-outline)', width: 2, dash: '6 5' });
    p.segment([-5, trainNow(-5, beta)], [5, trainNow(5, beta)], {
      color: 'var(--bm-chart-line)', width: 2.4,
    });
    p.text(-4.7, 0.25, '地面系 现在', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
    p.text(2.0, trainNow(2, beta) + 0.35, '车厢系 现在', { size: 12, color: 'var(--bm-fg-strong)' });

    // 车厢中心的世界线 ct=x/β
    if (beta > 0.01) {
      p.segment([-5 * beta, -5], [5 * beta, 5], {
        color: 'var(--bm-chart-outline)', width: 1.4, dash: '4 6', opacity: 0.8,
      });
      p.text(5 * beta - 0.2, 4.4, '车厢', { anchor: 'end', size: 12, color: 'var(--bm-fg-muted)' });
    }

    // 两道闪光与它们在地面系时间轴上的落差
    for (const [event, name] of [[rear, '后'], [front, '前']] as const) {
      p.segment([event.x, 0], [event.x, event.ct], {
        color: 'var(--bm-chart-outline)', width: 3, opacity: 0.9,
      });
      p.dot(event.x, event.ct, { r: 6, fill: 'var(--bm-accent)' });
      p.text(event.x, event.ct + 0.38, name, { size: 13, color: 'var(--bm-fg-strong)' });
    }

    // 扫描中的「现在」：随 t 平移，切换参考系就换一族直线
    const offset = -4 + 8 * t;
    if (groundFrame) {
      if (offset >= -5 && offset <= 5) {
        p.segment([-5, offset], [5, offset], { color: 'var(--bm-accent)', width: 2, opacity: 0.55 });
      }
    } else if (beta > 1e-6) {
      const x0 = Math.max(-5, (-5 - offset) / beta);
      const x1 = Math.min(5, (5 - offset) / beta);
      if (x1 > x0) {
        p.segment([x0, trainNow(x0, beta) + offset], [x1, trainNow(x1, beta) + offset], {
          color: 'var(--bm-accent)', width: 2, opacity: 0.55,
        });
      }
    } else if (offset >= -5 && offset <= 5) {
      p.segment([-5, offset], [5, offset], { color: 'var(--bm-accent)', width: 2, opacity: 0.55 });
    }

    outGap?.set(`${fmt(timeGap(beta, L), 2)} s`);
    outGamma?.set(fmt(gamma(beta), 3));
  };

  return lesson({
    title: '同时性是相对的',
    intro: '车头与车尾同时闪光；换个参考系，这两个事件就分了先后。',
    seconds: [2.8, 3.6, 3.0],
    captions: [
      '车厢系中两道闪光同时：$t\'_{\\rm 前}=t\'_{\\rm 后}=0$。',
      '地面系 $t=\\gamma(t\'+\\beta x\'/c)$：车头更晚。',
      '同时性是相对的：$\\Delta t=\\gamma\\beta L\'/c$。',
    ],
    pauseAtSegments: [1],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, { width: 760, height: 520, xDomain: [-5, 5], yDomain: [-5, 5] });
      draw(0);
    },
    mountPanel(host) {
      slider(host, {
        label: '车厢速度 β = v/c',
        min: 0,
        max: EXAMPLE.betaMax,
        step: 0.01,
        value: beta,
        format: (v) => fmt(v, 2),
        onInput: (value) => {
          beta = value;
          draw(lastT);
        },
      });
      toggle(host, {
        label: '用地面系的「现在」',
        value: groundFrame,
        onChange: (value) => {
          groundFrame = value;
          draw(lastT);
        },
      });
      outGap = readout(host, { label: '地面系时间差 Δt' });
      outGamma = readout(host, { label: '洛伦兹因子 γ' });
      hint(host, '深色竖线是两事件在地面系的时间差；β=0.6、L′=4 光秒时为 3 s。');
      card(host, {
        title: '洛伦兹变换',
        formula: "t=\\gamma\\left(t'+\\frac{\\beta x'}{c}\\right),\\quad \\gamma=\\frac{1}{\\sqrt{1-\\beta^2}}",
      });
    },
    update(t) {
      lastT = t;
      draw(t);
    },
  });
}
