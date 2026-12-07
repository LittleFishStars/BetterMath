/**
 * 辐角原理与零点分布
 *
 * 一句话：f 在围道上的像绕原点转了几圈，就等于围道内部「零点数 − 极点数」。
 *
 * 示例 f(z) = (z−a)(z−b)/(z−c)，围道取 |z|=1：
 *   b = −1/2（零点，在圆内）、c = 2（极点，在圆外）、a 可拖。
 *   a 在圆内 → N=2, P=0 → 像绕原点 2 圈；
 *   a 在圆外 → N=1, P=0 → 像绕原点 1 圈。
 * 第一节让像平面上的曲线绕着原点转起来；第二节把 a 拖过围道，看圈数怎么掉一层。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  circlePoints,
  countInside,
  DEFAULT_STATE,
  imagePoints,
  windingNumber,
  type ArgState,
} from './math';

const R = 1;
/** a 恰好落在围道上会让 f 在 C 上为零，绕数无定义 —— 用一个小偏移避开 */
const EPS = 0.02;

interface Ctx {
  plotZ: Plot | null;
  plotW: Plot | null;
  readWinding: ReturnType<typeof readout> | null;
  readCount: ReturnType<typeof readout> | null;
  state: ArgState;
  /** 播放时驱动的 a（用户拖动后由用户接管） */
  driven: boolean;
  last: Phase;
}
const makeCtx = (): Ctx => ({
  plotZ: null,
  plotW: null,
  readWinding: null,
  readCount: null,
  state: { ...DEFAULT_STATE },
  driven: true,
  last: { index: 0, local: 0 },
});

/** 把 a 推离围道，保证 f 在 C 上不为零 */
function safeState(ctx: Ctx): ArgState {
  const a = ctx.state.a;
  const d = Math.abs(a) - R;
  const aSafe = Math.abs(d) < EPS ? a + Math.sign(a || 1) * EPS : a;
  return { ...ctx.state, a: aSafe };
}

function draw(ctx: Ctx, phase: Phase): void {
  ctx.last = phase;
  const st = safeState(ctx);
  const wind = windingNumber(st, R);
  const counts = countInside(st, R);

  if (ctx.plotZ) {
    const p = ctx.plotZ;
    p.clear();
    p.axes({ xLabel: 'Re z', yLabel: 'Im z', grid: false });
    p.curve(circlePoints(R), { color: 'var(--bm-chart-line)', width: 2.6 });
    // 零点 a（可拖）、b
    p.dot(st.a, 0, { r: 5, fill: 'var(--bm-chart-dot)', label: 'a' });
    p.dot(st.b[0], st.b[1], { r: 5, fill: 'var(--bm-chart-dot)', label: 'b' });
    // 极点 c
    p.dot(st.c[0], st.c[1], {
      r: 5,
      fill: 'var(--bm-fg-a22)',
      label: 'c',
      labelAt: 'bottom',
    });
    p.text(0, -1.28, '|z| = 1', { anchor: 'middle', size: 12, color: 'var(--bm-fg-muted)' });
  }

  if (ctx.plotW) {
    const p = ctx.plotW;
    p.clear();
    p.axes({ xLabel: 'u', yLabel: 'v', grid: false });
    const img = imagePoints(st, R);
    p.curve(img, { color: 'var(--bm-chart-line)', width: 2.4 });
    // 原点
    p.dot(0, 0, { r: 4, fill: 'var(--bm-fg-a22)' });
    // 绕数圈数标注
    p.text(0, 2.3, `绕原点 ${Math.round(wind)} 圈`, {
      anchor: 'middle',
      size: 12,
      color: 'var(--bm-fg-strong)',
    });
  }

  if (ctx.readWinding) ctx.readWinding.set(String(Math.round(wind)));
  if (ctx.readCount) {
    ctx.readCount.set(`${counts.zeros} − ${counts.poles}`);
  }
}

export function createViz() {
  const ctx = makeCtx();

  return lesson(
    {
      title: '图像绕原点几圈',
      intro: '把围道上的 f(z) 画出来，看这条曲线绕原点转了几圈。',
      seconds: [3.0, 3.4, 3.4],
      captions: [
        '围道 |z|=1 上取点，得到一条闭合的像曲线。',
        '这条曲线绕着原点转了 2 圈 —— 围道内有 2 个零点、0 个极点。',
        '圈数就是「零点数 − 极点数」，这就是辐角原理。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        const wrap = document.createElement('div');
        wrap.style.display = 'flex';
        wrap.style.flexWrap = 'wrap';
        wrap.style.gap = 'var(--bm-space-3)';
        wrap.style.width = '100%';
        const left = document.createElement('div');
        left.style.flex = '1 1 220px';
        left.style.minWidth = '220px';
        const right = document.createElement('div');
        right.style.flex = '1 1 220px';
        right.style.minWidth = '220px';
        wrap.append(left, right);
        host.append(wrap);
        ctx.plotZ = new Plot(left, {
          xDomain: [-1.9, 2.5],
          yDomain: [-1.7, 1.7],
          equal: true,
        });
        ctx.plotW = new Plot(right, {
          xDomain: [-2.6, 2.6],
          yDomain: [-2.6, 2.8],
          equal: true,
        });
        draw(ctx, ctx.last);
      },
      mountPanel(host) {
        card(host, {
          title: '辐角原理',
          body: '像曲线绕原点的圈数，等于围道内部零点数减极点数。',
          formula: 'N-P=\\frac{1}{2\\pi}\\Delta_C\\arg f(z)',
        });
        slider(host, {
          label: '零点 a 的位置',
          min: -1.6,
          max: 1.6,
          step: 0.01,
          value: DEFAULT_STATE.a,
          format: (v) => v.toFixed(2),
          onInput(v) {
            ctx.driven = false;
            ctx.state.a = v;
            draw(ctx, ctx.last);
          },
        });
        ctx.readWinding = readout(host, { label: '绕原点圈数', hint: 'Δarg / 2π' });
        ctx.readCount = readout(host, { label: '内部 N − P' });
        hint(host, '把 a 拖出圆外，圈数立刻少一圈。');
        draw(ctx, ctx.last);
      },
      update(_t, phase) {
        // 播放时让 a 从 0.55 滑到圆外，演示圈数掉一层
        if (ctx.driven) {
          const targets = [0.55, 0.55, 1.45];
          const prev = targets[Math.max(0, phase.index - 1)];
          const cur = targets[phase.index];
          ctx.state.a = prev + (cur - prev) * smoothstep(0, 1, phase.local);
        }
        draw(ctx, phase);
      },
    },
  );
}