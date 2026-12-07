/**
 * 留数定理
 *
 * 一句话：不管围道长什么样，只要它包住的那些奇点不变，∮ f dz 就永远等于
 * 2πi 乘以这些奇点的留数之和。
 *
 * 示例 f(z) = (z+1)/((z-1)(z+2))，两个一阶极点：
 *   z=1 的留数 2/3，z=-2 的留数 1/3，和为 1。
 * 半径 R 从 0.5 增大到 2.6 的圆围道：
 *   R<1 → 没有极点 → ∮=0；1<R<2 → 只围住 z=1 → ∮=4πi/3；R>2 → 两个都围住 → ∮=2πi。
 * 第一节用圆半径扫过极点；第二节固定围道，逐个显示被围极点的 2πi·Res 贡献。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  circlePoints,
  contourValue,
  fmtComplex,
  POLES,
  trappedResidueSum,
} from './math';

/** 把 1/3、2/3 这类留数显示为分数，避免 0.67 这种不干净的近似 */
const fmtResidue = (v: number): string =>
  Math.abs(v - 2 / 3) < 1e-9 ? '2/3' : Math.abs(v - 1 / 3) < 1e-9 ? '1/3' : v.toFixed(2);

const R_MIN = 0.5;
const R_MAX = 2.6;
/** 各幕对应的围道半径 */
const R_BY_SCENE = [0.75, 1.55, 2.35];

interface Scene1Ctx {
  plot: Plot | null;
  last: Phase;
  readSum: ReturnType<typeof readout> | null;
  readLoop: ReturnType<typeof readout> | null;
  radius: number;
  userOverride: number | null;
}
const makeScene1 = (): Scene1Ctx => ({
  plot: null,
  last: { index: 0, local: 0 },
  readSum: null,
  readLoop: null,
  radius: R_MIN,
  userOverride: null,
});

function drawScene1(ctx: Scene1Ctx, phase: Phase): void {
  ctx.last = phase;
  if (!ctx.plot) return;
  const plot = ctx.plot;
  plot.clear();
  plot.axes({ xLabel: 'Re z', yLabel: 'Im z', grid: true });

  // 半径：幕内从上一幕的半径连续过渡到本幕的目标半径
  let r: number;
  if (ctx.userOverride !== null) {
    r = ctx.userOverride;
  } else {
    const prevIdx = Math.max(0, phase.index - 1);
    const from = R_BY_SCENE[prevIdx];
    const to = R_BY_SCENE[phase.index];
    r = from + (to - from) * smoothstep(0, 1, phase.local);
  }
  ctx.radius = r;

  // 围道（圆）
  plot.curve(circlePoints(r), { color: 'var(--bm-chart-line)', width: 2.6 });

  // 极点：× 标记
  for (const p of POLES) {
    const inside = Math.abs(p.pos[0]) < r;
    plot.dot(p.pos[0], 0, { r: 6, fill: 'none', stroke: inside ? 'var(--bm-chart-dot)' : 'var(--bm-fg-a22)' });
    plot.segment([p.pos[0] - 0.1, -0.1], [p.pos[0] + 0.1, 0.1], {
      color: inside ? 'var(--bm-chart-dot)' : 'var(--bm-fg-a22)',
      width: 2,
    });
    plot.segment([p.pos[0] - 0.1, 0.1], [p.pos[0] + 0.1, -0.1], {
      color: inside ? 'var(--bm-chart-dot)' : 'var(--bm-fg-a22)',
      width: 2,
    });
    plot.text(p.pos[0], 0.28, p.label, {
      anchor: 'middle',
      size: 12,
      color: inside ? 'var(--bm-fg-strong)' : 'var(--bm-fg-muted)',
    });
  }

  // 被围极点的留数求和
  const sum = trappedResidueSum(r);
  const loop = contourValue(r);
  if (ctx.readSum) ctx.readSum.set(fmtComplex(sum));
  if (ctx.readLoop) ctx.readLoop.set(fmtComplex(loop));
}

interface Scene2Ctx {
  plot: Plot | null;
  readLoop: ReturnType<typeof readout> | null;
}
const makeScene2 = (): Scene2Ctx => ({ plot: null, readLoop: null });

function drawScene2(ctx: Scene2Ctx, radius: number): void {
  if (!ctx.plot) return;
  const plot = ctx.plot;
  plot.clear();
  plot.axes({ xLabel: 'Re z', yLabel: 'Im z', grid: true });
  plot.curve(circlePoints(radius), { color: 'var(--bm-chart-line)', width: 2.4 });
  for (const p of POLES) {
    const inside = Math.abs(p.pos[0]) < radius;
    plot.dot(p.pos[0], 0, {
      r: 6,
      fill: 'none',
      stroke: inside ? 'var(--bm-chart-dot)' : 'var(--bm-fg-a22)',
    });
    plot.text(p.pos[0], 0.3, inside ? `Res=${fmtResidue(p.residue[0])}` : p.label, {
      anchor: 'middle',
      size: 12,
      color: inside ? 'var(--bm-fg-strong)' : 'var(--bm-fg-muted)',
    });
  }
  if (ctx.readLoop) ctx.readLoop.set(fmtComplex(contourValue(radius)));
}

export function createViz() {
  const s1 = makeScene1();
  const s2 = makeScene2();

  return lesson(
    {
      title: '围道抓住几个极点',
      intro: '把圆的半径放大，看围道积分在极点被扫入时怎么跳。',
      seconds: [3.0, 3.4, 3.6],
      captions: [
        '半径还小，圆里没有奇点，$\\oint f\\,dz = 0$。',
        '扫入 $z=1$，积分跳到 $\\frac{4\\pi}{3}i$。',
        '再扫入 $z=-2$，两个留数和为 $1$。',
      ],
      pauseAtSegments: [0, 1, 2],
      columns: 1,
      mountFigure(host) {
        s1.plot = new Plot(host, {
          xDomain: [-3.4, 3.4],
          yDomain: [-2.4, 2.4],
          equal: true,
        });
        drawScene1(s1, s1.last);
      },
      mountPanel(host) {
        card(host, {
          title: '留数定理',
          body: '闭围道内部所有奇点的留数之和乘以 $2\\pi i$，就是围道积分。',
          formula: '\\oint_{C} f(z)\\,dz = 2\\pi i\\sum_{k} \\operatorname{Res}(f,z_k)',
        });
        s1.readSum = readout(host, { label: '被围留数之和', hint: 'Σ Res' });
        s1.readLoop = readout(host, { label: '∮ f dz' });
        slider(host, {
          label: '围道半径 R',
          min: R_MIN,
          max: R_MAX,
          step: 0.02,
          value: R_BY_SCENE[0],
          format: (v) => v.toFixed(2),
          onInput(v) {
            s1.userOverride = v;
            drawScene1(s1, s1.last);
          },
        });
        hint(host, '无论多大，只被围住多少极点才决定积分值。');
        drawScene1(s1, s1.last);
      },
      update(_t, phase) {
        // 一旦播放/拖动时间轴，交还控制权给时间轴
        s1.userOverride = null;
        drawScene1(s1, phase);
      },
    },
    {
      title: '每个极点贡献 2πi·Res',
      intro: '固定住围道，逐个点亮内部的极点，看它贡献了多少。',
      seconds: [2.6, 3.6, 3.0],
      captions: [
        '只有 $z=1$ 在围道内，贡献 $\\frac{4\\pi}{3}i$。',
        '再围住 $z=-2$，贡献 $\\frac{2\\pi}{3}i$。',
        '合计 $2\\pi i$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        s2.plot = new Plot(host, {
          xDomain: [-3.4, 3.4],
          yDomain: [-2.4, 2.4],
          equal: true,
        });
        drawScene2(s2, R_MAX);
      },
      mountPanel(host) {
        card(host, {
          title: '一阶极点的留数',
          body: '若 $z_k$ 是一阶极点，$\\operatorname{Res} = \\lim_{z\\to z_k}(z-z_k)f(z)$。',
          formula: '\\operatorname{Res}(f,1)=\\tfrac{2}{3},\\quad\\operatorname{Res}(f,-2)=\\tfrac{1}{3}',
        });
        s2.readLoop = readout(host, { label: '∮ f dz（R=2.6）' });
        hint(host, '每个被围的极点各交一份 $2\\pi i\\operatorname{Res}$，互不干扰。');
        drawScene2(s2, R_MAX);
      },
      update(_t, phase) {
        drawScene2(s2, phase.index === 0 ? 1.55 : R_MAX);
      },
    },
  );
}