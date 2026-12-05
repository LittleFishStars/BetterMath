/**
 * 留数算实积分
 *
 * 一句话：实轴上的积分算不出来时，把它「抬」到复平面——围道积分绕一圈，
 * 只需要数一数被围住的极点和它们的留数。
 *
 * ① 三角积分 ∫_0^{2π} dθ/(a+cosθ)：换 z=e^{iθ}，变成单位圆上的围道积分，
 *    只有 z₊=−a+√(a²−1) 在圆内，结果 = 2π/√(a²−1)。a=2 时约 3.628。
 * ② 无穷积分 ∫_{-∞}^{∞} dx/(1+x⁴)：用半圆围道，取上半平面两个极点的留数，
 *    结果 = π/√2 ≈ 2.221。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  QUARTIC_POLES,
  QUARTIC_VALUE,
  quarticNumeric,
  quarticResidue,
  quarticContourValue,
  trigIntegral,
  trigPoles,
  type Point,
} from './math';

const TAU = Math.PI * 2;

// ── 第 1 节：三角积分 → 单位圆 ───────────────────────────
interface TrigCtx {
  plotUnit: Plot | null;
  plotTheta: Plot | null;
  readClosed: ReturnType<typeof readout> | null;
  readPole: ReturnType<typeof readout> | null;
  a: number;
  driven: boolean;
  last: Phase;
}
const makeTrig = (): TrigCtx => ({
  plotUnit: null,
  plotTheta: null,
  readClosed: null,
  readPole: null,
  a: 1.5,
  driven: true,
  last: { index: 0, local: 0 },
});

function drawTrig(ctx: TrigCtx, phase: Phase): void {
  ctx.last = phase;
  const a = ctx.a;
  const pole = trigPoles(a);

  if (ctx.plotUnit) {
    const p = ctx.plotUnit;
    p.clear();
    p.axes({ xLabel: 'Re z', yLabel: 'Im z', grid: false });
    // 单位圆
    const circle: Point[] = [];
    for (let k = 0; k <= 160; k += 1) {
      const t = (TAU * k) / 160;
      circle.push([Math.cos(t), Math.sin(t)]);
    }
    p.curve(circle, { color: 'var(--bm-chart-line)', width: 2.6 });
    // 圆内/外极点
    p.dot(pole.inside, 0, { r: 5, fill: 'var(--bm-chart-dot)', label: 'z₊' });
    if (Math.abs(pole.outside) < 3.5) {
      p.dot(pole.outside, 0, {
        r: 5,
        fill: 'var(--bm-fg-a22)',
        label: 'z₋',
        labelAt: 'bottom',
      });
    }
    if (ctx.readPole) ctx.readPole.set(pole.inside.toFixed(3));
  }

  if (ctx.plotTheta) {
    const p = ctx.plotTheta;
    p.clear();
    p.axes({ xLabel: 'θ', yLabel: '1/(a+cosθ)', grid: true });
    p.curve((t) => 1 / (a + Math.cos(t)), {
      from: 0,
      to: TAU,
      steps: 220,
      color: 'var(--bm-chart-line)',
      width: 2.4,
    });
    // 面积（积分值）填色
    p.area((t) => 1 / (a + Math.cos(t)), {
      from: 0,
      to: TAU,
      steps: 220,
      fill: 'var(--bm-chart-area)',
    });
  }

  if (ctx.readClosed) ctx.readClosed.set(trigIntegral(a).toFixed(3));
}

// ── 第 2 节：无穷积分 → 上半平面 ─────────────────────────
interface HalfCtx {
  plot: Plot | null;
  readClosed: ReturnType<typeof readout> | null;
  readResidue: ReturnType<typeof readout> | null;
  radius: number;
  last: Phase;
}
const makeHalf = (): HalfCtx => ({
  plot: null,
  readClosed: null,
  readResidue: null,
  radius: 2.6,
  last: { index: 0, local: 0 },
});

function drawHalf(ctx: HalfCtx, phase: Phase): void {
  ctx.last = phase;
  if (!ctx.plot) return;
  const p = ctx.plot;
  p.clear();
  p.axes({ xLabel: 'Re z', yLabel: 'Im z', grid: false });

  // 围道：实轴 [-R, R] + 上半大圆弧
  const R = ctx.radius;
  p.segment([-R, 0], [R, 0], { color: 'var(--bm-chart-line)', width: 2.6 });
  const arc: Point[] = [];
  for (let k = 0; k <= 120; k += 1) {
    const t = Math.PI * (k / 120);
    arc.push([R * Math.cos(t), R * Math.sin(t)]);
  }
  p.curve(arc, { color: 'var(--bm-chart-line)', width: 2.6 });

  // 四个极点：上半亮、下半暗
  for (const z of QUARTIC_POLES) {
    const up = z[1] > 0;
    p.dot(z[0], z[1], {
      r: 5,
      fill: up ? 'var(--bm-chart-dot)' : 'var(--bm-fg-a22)',
    });
    if (up) {
      const res = quarticResidue(z);
      p.text(z[0], z[1] + 0.34, `Res=${res[1].toFixed(2)}i`, {
        anchor: 'middle',
        size: 11,
        color: 'var(--bm-fg-strong)',
      });
    }
  }

  if (ctx.readClosed) ctx.readClosed.set(QUARTIC_VALUE.toFixed(4));
  if (ctx.readResidue) {
    const cu = quarticContourValue();
    ctx.readResidue.set(cu.toFixed(4));
  }
}

export function createViz() {
  const trig = makeTrig();
  const half = makeHalf();

  return lesson(
    {
      title: '三角积分 → 单位圆',
      intro: '把 θ 换成 z=e^{iθ}，θ 走一圈正好是单位圆绕一周。',
      seconds: [3.0, 3.6, 3.4],
      captions: [
        '换 $z=e^{i\\theta}$，单位圆上的围道积分只剩圆内的一个极点。',
        '$a$ 越大，圆内极点越靠近 $0$，积分越小。',
        '$a=2$ 时积分约 $3.628$。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        const wrap = document.createElement('div');
        wrap.style.display = 'flex';
        wrap.style.flexWrap = 'wrap';
        wrap.style.gap = '10px';
        wrap.style.width = '100%';
        const left = document.createElement('div');
        left.style.flex = '1 1 220px';
        left.style.minWidth = '220px';
        const right = document.createElement('div');
        right.style.flex = '1 1 220px';
        right.style.minWidth = '220px';
        wrap.append(left, right);
        host.append(wrap);
        trig.plotUnit = new Plot(left, {
          xDomain: [-1.4, 1.4],
          yDomain: [-1.4, 1.4],
          equal: true,
        });
        trig.plotTheta = new Plot(right, {
          xDomain: [0, TAU],
          yDomain: [0, 2.2],
        });
        drawTrig(trig, trig.last);
      },
      mountPanel(host) {
        card(host, {
          title: '换元',
          body: '令 $z=e^{i\\theta}$，$\\cos\\theta=(z+z^{-1})/2$，$d\\theta=dz/(iz)$。',
          formula: '\\int_0^{2\\pi}\\frac{d\\theta}{a+\\cos\\theta}=\\frac{2\\pi}{\\sqrt{a^2-1}}',
        });
        trig.a = 1.5;
        slider(host, {
          label: '参数 a',
          min: 1.05,
          max: 3.5,
          step: 0.01,
          value: 1.5,
          format: (v) => v.toFixed(2),
          onInput(v) {
            trig.driven = false;
            trig.a = v;
            drawTrig(trig, trig.last);
          },
        });
        trig.readClosed = readout(host, { label: '积分值' });
        trig.readPole = readout(host, { label: '圆内极点 z₊' });
        hint(host, '圆外那个极点不贡献，这是留数定理的关键。');
        drawTrig(trig, trig.last);
      },
      update(_t, phase) {
        // 播放时让 a 在幕间连续变化：1.5 → 2 → 3；用户拖过滑杆后由用户接管
        if (!trig.driven) { drawTrig(trig, phase); return; }
        const targets = [1.5, 2.0, 3.0];
        const prev = targets[Math.max(0, phase.index - 1)];
        const cur = targets[phase.index];
        trig.a = prev + (cur - prev) * smoothstep(0, 1, phase.local);
        drawTrig(trig, phase);
      },
    },
    {
      title: '无穷积分 → 上半平面',
      intro: '把实轴补成上半大圆弧，弧上的积分在 R→∞ 时消失。',
      seconds: [3.0, 3.6, 3.0],
      captions: [
        '围道 = 实轴 + 上半圆弧，弧上积分趋于 $0$。',
        '上半平面两个极点，留数和 $-i\\sqrt2/4$。',
        '积分 $= \\pi/\\sqrt2 \\approx 2.221$。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        half.plot = new Plot(host, {
          xDomain: [-3.2, 3.2],
          yDomain: [-1.6, 3.0],
          equal: true,
        });
        drawHalf(half, half.last);
      },
      mountPanel(host) {
        card(host, {
          title: '半圆围道',
          body: '实轴积分加上上半大圆弧的积分 = 上半平面留数和 × $2\\pi i$。',
          formula: '\\int_{-\\infty}^{\\infty}\\frac{dx}{1+x^4}=\\frac{\\pi}{\\sqrt2}\\approx 2.221',
        });
        slider(host, {
          label: '围道半径 R',
          min: 1.2,
          max: 3.4,
          step: 0.02,
          value: 2.6,
          format: (v) => v.toFixed(2),
          onInput(v) {
            half.radius = v;
            drawHalf(half, half.last);
          },
        });
        half.readClosed = readout(host, { label: '闭式值 π/√2' });
        half.readResidue = readout(host, { label: '2πi·Σ上半留数' });
        hint(host, `数值积分核对：${quarticNumeric().toFixed(4)}。`);
        drawHalf(half, half.last);
      },
      update(_t, phase) {
        drawHalf(half, phase);
      },
    },
  );
}