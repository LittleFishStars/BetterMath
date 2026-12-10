/**
 * 函数与鸽巢原理
 *
 * 一句话：函数要求「一个输入只给一个输出」；鸽巢原理说「笼子比鸽子少时，
 * 一定有一个笼子挤了两只」—— 所以从 5 个输入到 4 个输出，不可能是单射。
 *
 * 三幕：
 *   0  函数是什么：4 个输入、4 个输出，一一对应（既单射又满射）
 *   1  换成 5 只鸽子 4 个笼子：一只一只放，最后一只必然撞笼（暖色）
 *   2  结论：有限集上 |A|>|B| 就一定不单射；|A|=|B| 时单射 ⇔ 满射
 *
 * 抽象结构，不画坐标轴：左右两列点靠位置表达「定义域 / 值域」。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout } from '../kit/panel';
import type { VizDefinition } from '../types';
import { BIJECTION, COLLISION, isInjective, isSurjective, PIGEONS } from './math';

const TIMER = timing([3.8, 6.2, 4.2]);
const ENDS = TIMER.ends;

const LEFT_X = 1.4;
const RIGHT_X = 5.6;
/** 输入按 0..n-1 自上而下排：第 0 个在 5.6，最后一个在 1.0 */
const rowOf = (i: number, count: number): number =>
  count === 1 ? 3.3 : 5.6 - (4.6 * i) / (count - 1);

export function createViz(): VizDefinition {
  let plot: Plot | null = null;
  let outInj: ReturnType<typeof readout> | null = null;
  let outSur: ReturnType<typeof readout> | null = null;
  let outWhy: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    const p = plot;
    if (!p) return;

    const { index, local } = phaseOf(t, ENDS);
    const pigeons = index >= 1;
    const pairs = pigeons ? PIGEONS : BIJECTION;
    const inputs = pairs.length;
    const outputs = 4;

    // 幕 1 一只一只放；幕 2 已经放满
    const shown = index === 1 ? Math.round(smoothstep(0.08, 0.95, local) * inputs) : inputs;
    const collided = pigeons && shown >= inputs;

    p.clear();

    // ── 两列的标题 ──
    p.text(LEFT_X, 6.12, pigeons ? '鸽子' : '输入', { size: 13, color: 'var(--bm-fg-muted)' });
    p.text(RIGHT_X, 6.12, pigeons ? '笼子' : '输出', { size: 13, color: 'var(--bm-fg-muted)' });

    // ── 定义域的点 ──
    for (let i = 0; i < inputs; i += 1) {
      const y = rowOf(i, inputs);
      const visible = i < shown;
      p.dot(LEFT_X, y, {
        r: 8,
        fill: visible ? 'var(--bm-accent)' : 'var(--bm-chart-outline)',
        opacity: visible ? 1 : 0.35,
      });
      p.text(LEFT_X - 0.55, y + 0.1, String(i), { size: 12, color: 'var(--bm-fg-muted)' });
    }

    // ── 值域的点 ──
    for (let j = 0; j < outputs; j += 1) {
      const y = rowOf(j, outputs);
      p.dot(RIGHT_X, y, { r: 8, fill: 'var(--bm-chart-dot)' });
      p.text(RIGHT_X + 0.55, y + 0.1, String(j), { size: 12, color: 'var(--bm-fg-muted)' });
    }

    // ── 箭头 ──
    pairs.forEach(([x, y], i) => {
      if (i >= shown) return;
      const from = rowOf(x, inputs);
      const to = rowOf(y, outputs);
      const isCollision = collided && COLLISION.includes(x);
      p.arrow([LEFT_X + 0.22, from], [RIGHT_X - 0.22, to], {
        color: isCollision ? 'var(--bm-chart-gap)' : 'var(--bm-chart-line)',
        width: isCollision ? 2.6 : 2,
        ...(isCollision ? { dash: '6 4' } : {}),
      });
    });

    // 撞笼时把那个笼子圈出来
    if (collided) {
      p.circle(RIGHT_X, rowOf(COLLISION[0], outputs), 20, {
        stroke: 'var(--bm-status-warning)',
        width: 1.8,
        dash: '4 4',
      });
      p.textAt(20, 386, '2 号与 4 号都落到 2 号笼 —— 挤上了', {
        anchor: 'start',
        size: 13,
        weight: 500,
        color: 'var(--bm-status-warning)',
      });
    }

    const inj = isInjective(pairs);
    const sur = isSurjective([0, 1, 2, 3], pairs);
    outInj?.set(inj ? '是' : '否');
    outSur?.set(sur ? '是' : '否');
    outWhy?.set(
      pigeons
        ? collided
          ? '5 只进 4 笼：必有两只同笼'
          : '一只一只放进去…'
        : '4 进 4：既单射又满射（双射）',
    );
  };

  return lesson({
    title: '一、函数与鸽巢原理',
    intro:
      '函数的要求只有一条：每个输入，恰好给一个输出。可如果输入比输出多，就一定会挤 —— 这就是鸽巢原理。',
    seconds: [3.8, 6.2, 4.2],
    captions: [
      '4 个输入、4 个输出，每个输入一条箭头：不同的输入给了不同的输出，这叫单射。',
      '换成 5 只鸽子、4 个笼子：一只一只放，第 5 只无论放哪儿，都和前面某只同笼。',
      '所以「从 5 个元素到 4 个元素」不可能是单射 —— 有限的集合里，输入多于输出就一定撞。',
    ],
    pauseAtSegments: [0, 1],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 620,
        height: 400,
        xDomain: [0, 7],
        yDomain: [0.6, 6.5],
        padding: [28, 28, 32, 34],
      });
      draw(0);
    },
    mountPanel(host) {
      card(host, {
        title: '鸽巢原理',
        body: '把 n+1 只鸽子放进 n 个笼子，至少有一个笼子里有 2 只或更多。',
        formula: '|A| > |B| \\Rightarrow \\text{不存在单射}',
      });
      outInj = readout(host, { label: '单射' });
      outSur = readout(host, { label: '满射' });
      outWhy = readout(host, { label: '当前情形' });
      hint(host, '输入和输出一样多时，单射和满射是同一件事：都等价于双射。');
    },
    update(t) {
      draw(t);
    },
  });
}
