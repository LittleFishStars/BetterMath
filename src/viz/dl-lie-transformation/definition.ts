/**
 * 李氏变换群（单参数变换群）
 *
 * 一句话：一族变换 φ_t 满足 φ_0=id、φ_{s+t}=φ_s∘φ_t；每点都沿自己的
 * 流线被推着走，速度场 X 就是无穷小生成元。
 *
 * 第一节用旋转群看「点沿流线流动 + 群性质」；第二节把 4 种单参数群
 * 交给读者：切换种类、拖 t、叠加生成元向量场。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { FLOWS, flow, generator, groupLawError, orbit, type FlowKind } from './math';

const TAU = Math.PI * 2;

/** 第一节里同时流动的起点集合（散开分布，避开原点奇点） */
const SEEDS: readonly [number, number][] = [
  [1.7, 0],
  [0, 1.7],
  [-1.4, 0.9],
  [0.9, -1.3],
  [-0.7, -1.5],
  [1.2, 1.2],
];

export function createViz() {
  // ── 第一节：旋转群的流线与群性质 ─────────────────────
  let plotA: Plot | null = null;
  let lastPhaseA: Phase = { index: 0, local: 0 };
  let readsA: {
    law: ReturnType<typeof readout>;
  } | null = null;

  const drawA = (phase: Phase): void => {
    lastPhaseA = phase;
    if (!plotA) return;
    const { index, local } = phase;

    // 群参数 s、t：第一幕里 t 从 0 走到一圈，第二幕演示 φ_s∘φ_t
    const span = index === 0 ? smoothstep(0.04, 0.96, local) * TAU : TAU * 0.85;
    const s = index === 0 ? 0 : 1.1;
    const tNow = span;

    plotA.clear();
    plotA.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // 几条参考流线（轨道）：以原点为心的同心圆
    for (const r of [0.6, 1.2, 1.9]) {
      plotA.curve(orbit([r, 0], 'rotate', 0, TAU, 120), {
        color: 'var(--bm-chart-fill)',
        width: 1,
        opacity: 0.55,
      });
    }

    // 起点标记（淡灰）
    for (const seed of SEEDS) {
      plotA.dot(seed[0], seed[1], {
        r: 2.6,
        fill: 'var(--bm-fg-a22)',
        opacity: 0.8,
      });
    }

    // 每点沿流线推进到当前位置
    for (const seed of SEEDS) {
      const pos = flow(tNow, seed, 'rotate');
      plotA.dot(pos[0], pos[1], { r: 4.6, fill: 'var(--bm-chart-dot)' });
      // 走过的弧（从起点到现在）
      plotA.curve(orbit(seed, 'rotate', 0, tNow, 40), {
        color: 'var(--bm-chart-outline)',
        width: 1.3,
        dash: '3 4',
        opacity: 0.7,
      });
    }

    // 第二幕：额外演示 φ_s ∘ φ_t = φ_{s+t}：一个点先走 t 再走 s
    if (index === 1) {
      const probe: [number, number] = [1.7, 0];
      const mid = flow(tNow, probe, 'rotate');
      const end = flow(s, mid, 'rotate');
      plotA.dot(mid[0], mid[1], { r: 3.4, fill: 'var(--bm-chart-line)', opacity: 0.7 });
      plotA.arrow(mid, end, { color: 'var(--bm-accent)', width: 2.2 });
      plotA.text(end[0] + 0.22, end[1] + 0.22, 'φ_s∘φ_t', {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
    }

    // 群性质误差读数（始终保持一致的定义）
    const err = groupLawError(s, tNow, [1.7, 0], 'rotate');
    readsA?.law.set(err.toExponential(1));
  };

  // ── 第二节：四种单参数群交互 ─────────────────────────
  let plotB: Plot | null = null;
  const params = { kind: 'rotate' as FlowKind, t: 1.0, showField: true };

  const drawB = (): void => {
    if (!plotB) return;
    const { kind, t, showField } = params;
    const meta = FLOWS.find((f) => f.id === kind)!;

    plotB.clear();
    plotB.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // 参考流线（几条不同起点的轨道）
    for (const seed of SEEDS) {
      const track = orbit(seed, kind, -t, t, 160);
      plotB.curve(track, { color: 'var(--bm-chart-fill)', width: 1, opacity: 0.5 });
    }

    // 生成元向量场：网格点上的速度方向
    if (showField) {
      const step = 0.7;
      for (let gx = -2.1; gx <= 2.1; gx += step) {
        for (let gy = -2.1; gy <= 2.1; gy += step) {
          if (Math.abs(gx) < 1e-9 && Math.abs(gy) < 1e-9) continue;
          const g = generator([gx, gy], kind);
          const len = Math.hypot(g[0], g[1]);
          if (len < 1e-6) continue;
          const ux = g[0] / len;
          const uy = g[1] / len;
          plotB.arrow([gx - ux * 0.24, gy - uy * 0.24], [gx + ux * 0.24, gy + uy * 0.24], {
            color: 'var(--bm-fg-a22)',
            width: 1.3,
            head: 5,
            opacity: 0.6,
          });
        }
      }
    }

    // 当前 t 下各点的位置
    for (const seed of SEEDS) {
      const pos = flow(t, seed, kind);
      plotB.dot(pos[0], pos[1], { r: 4.4, fill: 'var(--bm-chart-dot)' });
    }

    // 生成元公式放在图上角（走 KaTeX 由面板 card 处理，这里只画名称）
    plotB.text(0, 2.35, meta.name, { size: 12, color: 'var(--bm-fg-muted)' });
  };

  return lesson(
    {
      title: '一族变换，把点推着走',
      intro: '单参数变换群 $\\varphi_t$ 满足 $\\varphi_0=\\mathrm{id}$ 与 $\\varphi_{s+t}=\\varphi_s\\circ\\varphi_t$。先看旋转群。',
      seconds: [4.4, 4.6],
      captions: [
        '旋转群把每个点沿以原点为心的圆周推着走，一圈正好回到原位。',
        '先走 $t$ 再走 $s$，等于直接走 $s+t$：这就是群性质。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 620,
          height: 620,
          xDomain: [-2.6, 2.6],
          yDomain: [-2.6, 2.6],
          equal: true,
        });
        drawA(lastPhaseA);
      },
      mountPanel(host) {
        card(host, {
          title: '单参数变换群',
          body: '旋转 $\\varphi_t(x,y)=(x\\cos t-y\\sin t, x\\sin t+y\\cos t)$。',
          formula: '\\varphi_{s+t}=\\varphi_s\\circ\\varphi_t',
        });
        readsA = {
          law: readout(host, { label: 'φ_{s+t} 与 φ_s∘φ_t 的距离', value: '0.0e+0' }),
        };
        hint(host, '拖动进度看两条走法的终点重合；右侧读数是两者之差。');
      },
      update(t, phase) {
        void t;
        drawA(phase);
      },
    },
    {
      title: '四种群，自己拖',
      intro: '切换单参数群、拖动 $t$，看流线怎么变；打开向量场看生成元。',
      captions: ['拖动 $t$ 与滑杆：流线、生成元与群种类同步变化。'],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, {
          width: 620,
          height: 620,
          xDomain: [-2.6, 2.6],
          yDomain: [-2.6, 2.6],
          equal: true,
        });
        drawB();
      },
      mountPanel(host) {
        const kinds: { label: string; value: FlowKind }[] = FLOWS.map((f) => ({
          label: f.name,
          value: f.id,
        }));

        // 群种类：一排胶囊按钮（复用 kit-toggle 的样式做单选组）
        const group = document.createElement('div');
        group.className = 'kit-legend';
        group.setAttribute('role', 'radiogroup');
        group.setAttribute('aria-label', '选择单参数群');

        const fieldRead = readout(host, {
          label: '无穷小生成元',
          value: FLOWS.find((f) => f.id === params.kind)!.generator,
        });

        for (const k of kinds) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'kit-toggle';
          btn.textContent = k.label;
          btn.setAttribute('role', 'radio');
          btn.setAttribute('aria-checked', String(k.value === params.kind));
          btn.classList.toggle('is-on', k.value === params.kind);
          btn.addEventListener('click', () => {
            params.kind = k.value;
            group.querySelectorAll('button').forEach((b) => {
              const active = b === btn;
              b.setAttribute('aria-checked', String(active));
              b.classList.toggle('is-on', active);
            });
            fieldRead.set(FLOWS.find((f) => f.id === params.kind)!.generator);
            drawB();
          });
          group.append(btn);
        }
        host.append(group);

        slider(host, {
          label: '群参数 t',
          min: 0,
          max: Math.PI,
          step: 0.02,
          value: params.t,
          format: (v) => v.toFixed(2),
          onInput(value) {
            params.t = value;
            drawB();
          },
        });

        const showField = document.createElement('button');
        showField.type = 'button';
        showField.className = 'kit-toggle';
        showField.textContent = '显示生成元向量场';
        showField.setAttribute('aria-pressed', String(params.showField));
        showField.classList.toggle('is-on', params.showField);
        showField.addEventListener('click', () => {
          params.showField = !params.showField;
          showField.setAttribute('aria-pressed', String(params.showField));
          showField.classList.toggle('is-on', params.showField);
          drawB();
        });
        host.append(showField);
        hint(host, '拖 $t$、切换群种类，打开向量场看生成元 $X$。');
        drawB();
      },
      update() {
        /* 无时间轴：交互驱动 */
      },
    },
  );
}
