/**
 * 方差分析 —— 可视化
 *
 * 一句话：每个观测离总均值的那一截，都能拆成「离自己组均值」+「组均值离总均值」，
 * 平方求和就得到 $\mathrm{SST}=\mathrm{SSA}+\mathrm{SSE}$；组间与组内一除自由度，
 * 比值 $F$ 大就说明组与组真的不一样。
 *
 * 第一节（三幕）：
 *   幕 0 三组点散在一条数轴上，总均值一根线，看不出「组」有没有用；
 *   幕 1 拆解：每点离总均值的那段先着色，再拆成组内（暖色）+ 组间（实蓝）两段；
 *   幕 2 换成「差得远」的三组，同样的拆法，组间那段一下子变长。
 * 第二节（无时间轴）：拖三个组的整体位置，实时看平方和堆叠条与 $F$、$p$。
 */
import { clamp01, phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { badge, card, hint, readout, slider } from '../kit/panel';
import { anova, groupMeans, grandMean, type Group } from './math';

/** 第一幕：三组几乎重合的数据（组间差很小） */
const FLAT: readonly Group[] = [
  [8.4, 9.2, 10.1, 9.6],
  [8.8, 9.9, 9.4, 10.3],
  [9.1, 8.6, 9.8, 10.0],
];

/** 第二幕：组间差很大（就是教材里那个 SSA=112.67、SSE=9 的例子） */
const WIDE: readonly Group[] = [
  [5, 6, 7, 6],
  [9, 10, 11, 10],
  [12, 13, 15, 14],
];

const TIMER = timing([3.4, 5.2, 4.2]);
const ENDS = TIMER.ends;

/** 数轴范围 */
const Y_DOMAIN: readonly [number, number] = [3.4, 16.4];
/** 三组在屏幕上的横向位置（世界坐标 x = 组号） */
const COL_X = [0.7, 1.5, 2.3];

const num = (v: number, d = 2): string => v.toFixed(d).replace('-', '−');

export function createViz() {
  /* ── 第一节：拆解平方和 ───────────────────────────────── */

  let plotA: Plot | null = null;
  let readA: ReturnType<typeof readout> | null = null;
  let readF: ReturnType<typeof readout> | null = null;
  let badgeA: HTMLElement | null = null;

  const drawA = (t: number): void => {
    const p = plotA;
    if (!p) return;
    const { index, local } = phaseOf(t, ENDS);

    // 幕 0/1 用 FLAT，幕 2 换成 WIDE；幕 2 开头让三组从重合位置滑开
    const groups: readonly Group[] = index < 2 ? FLAT : WIDE;
    const gm = grandMean(groups);
    const means = groupMeans(groups);

    // 幕 1 里「组内 + 组间」的拆分随进度推进；幕 2 从同一进度接着来
    const split = index === 0 ? 0 : index === 1 ? clamp01(local * 1.6) : 1;

    p.setDomain([0.25, 2.75], Y_DOMAIN);
    p.clear();
    p.axes({ xLabel: '', yLabel: '', grid: false, arrows: false, labels: false });

    const colPx = COL_X.map((x) => p.sx(x));
    const left = p.sx(0.25) + 12;
    const right = p.sx(2.75) - 12;

    /* 数轴：一条竖线，刻度在左侧 */
    p.segment([0.25, Y_DOMAIN[0] + 0.2], [0.25, Y_DOMAIN[1] - 0.2], {
      color: 'var(--bm-chart-axis)',
      width: 1.6,
    });
    for (let v = 4; v <= 16; v += 2) {
      p.segment([0.25, v], [0.29, v], { color: 'var(--bm-chart-tick)', width: 1.2 });
      p.textAt(left - 8, p.sy(v) + 4, String(v), { anchor: 'end', size: 12 });
    }

    /* 总均值：贯穿全宽的虚线 */
    p.segment([0.28, gm], [2.72, gm], { color: 'var(--bm-chart-divider)', width: 1.8, dash: '6 4' });
    p.textAt(right, p.sy(gm) - 8, `总均值 ${num(gm)}`, { anchor: 'end', size: 12 });

    /* 每组的组均值：一根短横杠 */
    COL_X.forEach((x, j) => {
      const m = means[j];
      p.segment([x - 0.13, m], [x + 0.13, m], { color: 'var(--bm-accent)', width: 2.4 });
    });

    /* 组名 */
    COL_X.forEach((_, j) => {
      p.textAt(colPx[j], p.sy(Y_DOMAIN[0]) + 22, `组 ${j + 1}`, { anchor: 'middle', size: 12 });
    });

    /* 拆解：每个点画两段 —— 组内（暖）与组间（蓝） */
    groups.forEach((g, j) => {
      const m = means[j];
      g.forEach((v, i) => {
        const x = COL_X[j] + (i - (g.length - 1) / 2) * 0.075;

        if (index === 0) {
          /* 幕 0：只画「离总均值」的整段 */
          p.segment([x, gm], [x, v], { color: 'var(--bm-chart-outline)', width: 3 });
        } else {
          /* 组内那段：从 v 到 m（暖色 = 组内误差） */
          p.segment([x, m], [x, v], { color: 'var(--bm-chart-gap)', width: 3, opacity: split });
          /* 组间那段：从 m 到总均值（实蓝） */
          p.segment([x, gm], [x, m], { color: 'var(--bm-chart-fill)', width: 3, opacity: split });
        }

        p.dot(x, v, { r: 4.5, fill: 'var(--bm-chart-dot)' });
      });
    });

    /* 读数 */
    const row = anova(groups);
    if (readA) {
      readA.set(
        `SSA ${num(row.ssa, 1)} + SSE ${num(row.sse, 1)} = ${num(row.sst, 1)}`,
      );
    }
    if (readF) readF.set(`${num(row.f, 2)}，${row.p < 1e-4 ? 'p<0.0001' : `p=${num(row.p, 4)}`}`);
    if (badgeA) {
      const big = row.p < 0.01;
      badgeA.textContent = index < 2 ? '组间差异淹没在噪声里' : big ? '组间差异非常显著' : '差异不显著';
      badgeA.className = `kit-badge kit-badge--${big && index === 2 ? 'accent' : 'warm'}`;
    }
  };

  /* ── 第二节：拖三个组 ─────────────────────────────────── */

  let plotB: Plot | null = null;
  let base: Group[] = WIDE.map((g) => [...g]);
  let shift: [number, number, number] = [0, 0, 0];
  let readSsa: ReturnType<typeof readout> | null = null;
  let readSse: ReturnType<typeof readout> | null = null;
  let readFB: ReturnType<typeof readout> | null = null;
  let badgeB: HTMLElement | null = null;

  const shifted = (): Group[] => base.map((g, j) => g.map((v) => v + shift[j]));

  const drawB = (): void => {
    const p = plotB;
    if (!p) return;
    const groups = shifted();
    const gm = grandMean(groups);
    const means = groupMeans(groups);
    const row = anova(groups);

    p.setDomain([0.25, 2.75], [3.4, 17.6]);
    p.clear();
    p.axes({ xLabel: '', yLabel: '', grid: false, arrows: false, labels: false });

    const left = p.sx(0.25) + 12;
    p.segment([0.25, 3.6], [0.25, 17.4], { color: 'var(--bm-chart-axis)', width: 1.6 });
    for (let v = 4; v <= 17; v += 2) {
      p.segment([0.25, v], [0.29, v], { color: 'var(--bm-chart-tick)', width: 1.2 });
      p.textAt(left - 8, p.sy(v) + 4, String(v), { anchor: 'end', size: 12 });
    }

    p.segment([0.28, gm], [2.72, gm], { color: 'var(--bm-chart-divider)', width: 1.8, dash: '6 4' });
    p.textAt(p.sx(2.72), p.sy(gm) - 8, `总均值 ${num(gm)}`, { anchor: 'end', size: 12 });

    groups.forEach((g, j) => {
      const x0 = COL_X[j];
      const m = means[j];
      p.segment([x0 - 0.13, m], [x0 + 0.13, m], { color: 'var(--bm-accent)', width: 2.4 });
      p.textAt(p.sx(x0), p.sy(3.4) + 22, `组 ${j + 1}`, { anchor: 'middle', size: 12 });
      g.forEach((v, i) => {
        const x = x0 + (i - (g.length - 1) / 2) * 0.075;
        p.segment([x, m], [x, v], { color: 'var(--bm-chart-gap)', width: 3 });
        p.segment([x, gm], [x, m], { color: 'var(--bm-chart-fill)', width: 3 });
        p.dot(x, v, { r: 4.5, fill: 'var(--bm-chart-dot)' });
      });
    });

    /* 右下角的堆叠条：SSA 与 SSE 的比例 */
    const barX0 = p.sx(1.32);
    const barX1 = p.sx(2.62);
    const barY = p.sy(16.55);
    const total = row.sst > 1e-9 ? row.sst : 1;
    const ssaW = ((barX1 - barX0) * row.ssa) / total;
    p.rect(1.32, 16.0, 1.3 * (row.ssa / total), 0.42, { fill: 'var(--bm-chart-fill)', rx: 2 });
    p.rect(1.32 + 1.3 * (row.ssa / total), 16.0, 1.3 * (row.sse / total), 0.42, {
      fill: 'var(--bm-chart-gap)',
      rx: 2,
    });
    p.textAt(barX0, barY, '组间', { anchor: 'start', size: 12 });
    p.textAt(barX0 + ssaW + 4, barY, '组内', { anchor: 'start', size: 12 });

    if (readSsa) readSsa.set(num(row.ssa, 1));
    if (readSse) readSse.set(num(row.sse, 1));
    if (readFB) readFB.set(`${num(row.f, 2)}，${row.p < 1e-4 ? 'p<0.0001' : `p=${num(row.p, 4)}`}`);
    if (badgeB) {
      const big = row.p < 0.01;
      badgeB.textContent = big ? 'F 很大，组间差异站得住' : 'F 接近 1，像是同一堆噪声';
      badgeB.className = `kit-badge kit-badge--${big ? 'accent' : 'warm'}`;
    }
  };

  return lesson(
    {
      title: '把总平方和拆开',
      intro: '三组数据摆在同一根数轴上，先问：它们真的不一样吗？',
      seconds: [3.4, 5.2, 4.2],
      captions: [
        '三组几乎重合，每点离总均值的那一段全是组内波动。',
        '每段拆成组内（暖色）与组间（蓝色）两截，平方和也随之拆开。',
        '换成差得远的三组：蓝色那段一下子拉长，F 跟着变大。',
      ],
      pauseAtSegments: [1, 2],
      columns: { count: 1, min: 250 },
      mountFigure(host) {
        plotA = new Plot(host, { width: 720, height: 480, xDomain: [0.25, 2.75], yDomain: Y_DOMAIN });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '平方和恒等式',
          body: '交叉项因每组内部偏差和为 0 而消失，只剩两项。',
          formula: '\\mathrm{SST}=\\mathrm{SSA}+\\mathrm{SSE}',
        });
        readA = readout(host, { label: '组间 + 组内 = 总' });
        readF = readout(host, { label: 'F 与 p' });
        badgeA = badge(host, 'warm');
        hint(host, '$F=\\dfrac{\\mathrm{SSA}/(k-1)}{\\mathrm{SSE}/(N-k)}$，自由度 2 与 9。');
        drawA(ENDS[1]);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '拖一拖三组',
      intro: '把某一组整体抬高或压低，看平方和与 F 怎么跟着动。',
      seconds: [],
      captions: ['拖动滑杆平移整组：蓝色段越长，组间平方和越大，F 越大。'],
      columns: { count: 1, min: 250 },
      mountFigure(host) {
        plotB = new Plot(host, { width: 720, height: 480, xDomain: [0.25, 2.75], yDomain: [3.4, 17.6] });
        drawB();
      },
      mountPanel(host) {
        const sliders = [0, 1, 2].map((j) =>
          slider(host, {
            label: `第 ${j + 1} 组整体平移`, min: -4, max: 4, step: 0.1, value: shift[j],
            format: (v) => num(v, 1),
            onInput(value) {
              const next: [number, number, number] = [...shift];
              next[j] = value;
              shift = next;
              drawB();
            },
          }),
        );
        readSsa = readout(host, { label: '组间平方和 SSA' });
        readSse = readout(host, { label: '组内平方和 SSE' });
        readFB = readout(host, { label: 'F 与 p' });
        badgeB = badge(host, 'warm');

        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'kit-toggle';
        resetBtn.textContent = '复位';
        resetBtn.addEventListener('click', () => {
          shift = [0, 0, 0];
          sliders.forEach((s, j) => s.set(shift[j]));
          drawB();
        });
        host.append(resetBtn);
        hint(host, '三组都同向平移时，SSA 不变 —— 组间看的是「彼此之差」。');
        drawB();
      },
      update() {
        // 无时间轴：只靠滑杆重绘
      },
    },
  );
}
