/**
 * 命题逻辑与真值表
 *
 * 一句话：A、B 各取真假两个值，五个联结词给出各自的判定。
 *
 * 第一节（无时间轴，交互）：一张真值表，有 4 行取值。
 *   用户点选任意一行，五列联结词同时亮出该组的真假；
 *   用「暖色」标出逻辑里最容易错的 →（前真后假才是假）。
 * 第二节（播放，3 幕）：专讲 p → q 的 4 种取值逐行点亮，
 *   高亮唯一的假——前件真、后件假；其余全真。
 */
import { el } from '../svg';
import { part, lesson } from '../kit/lesson';
import { card, hint } from '../kit/panel';
import { PALETTE, shade } from '../kit/tokens';
import { connectiveTruth, ROWS, isAntecedentTrueConsequentFalse, type ConnectiveLabel } from './math';

const W = 720;
const ROW_H = 66;

const COLS: Array<{ key: ConnectiveLabel; x: number; head: string }> = [
  { key: '¬p', x: 250, head: '¬p' },
  { key: 'p ∧ q', x: 330, head: 'p∧q' },
  { key: 'p ∨ q', x: 412, head: 'p∨q' },
  { key: 'p → q', x: 494, head: 'p→q' },
  { key: 'p ↔ q', x: 656, head: 'p↔q' },
];

const A_X = 60;
const B_X = 120;

function text(x: number, y: number, content: string, attrs: Record<string, string | number> = {}): SVGTextElement {
  const node = el('text', { x, y, 'text-anchor': 'middle', ...attrs });
  node.textContent = content;
  return node;
}

function truthText(x: number, cy: number, v: boolean, hot: boolean): SVGTextElement {
  const node = text(x, cy + 6, v ? '真' : '假', {
    'font-size': 14,
    fill: hot ? PALETTE.warm : v ? PALETTE.strong : PALETTE.muted,
    'font-weight': v || hot ? 700 : 400,
  });
  return node;
}

// ── 第一节：可点选的真值表（无时间轴） ─────────────────
function interactiveSection() {
  let layer: SVGGElement | null = null;
  let selected = 0;

  const draw = (): void => {
    if (!layer) return;
    layer.replaceChildren();
    const root = layer;

    // 高亮选中行
    root.append(
      el('rect', { x: 8, y: 42 + selected * ROW_H, width: W - 16, height: ROW_H - 4, rx: 16, fill: PALETTE.surface }),
    );

    // 表头
    root.append(text(A_X, 26, 'A', { 'font-size': 14, fill: PALETTE.muted, 'font-weight': 600 }));
    root.append(text(B_X, 26, 'B', { 'font-size': 14, fill: PALETTE.muted, 'font-weight': 600 }));
    for (const c of COLS) root.append(text(c.x, 26, c.head, { 'font-size': 14, fill: PALETTE.muted, 'font-weight': 600 }));
    root.append(el('line', { x1: 8, y1: 36, x2: W - 8, y2: 36, stroke: PALETTE.grid, 'stroke-width': 2 }));

    for (let i = 0; i < ROWS.length; i += 1) {
      const row = ROWS[i];
      const y0 = 42 + i * ROW_H;
      const cy = y0 + ROW_H / 2;
      const sel = i === selected;

      const paint = (v: boolean, x: number, isSel: boolean) => {
        root.append(
          el('circle', { cx: x, cy, r: isSel ? 17 : 13, fill: isSel ? PALETTE.accent : shade(PALETTE.accent, 0.55) }),
        );
        root.append(text(x, cy + 6, v ? '真' : '假', { 'font-size': 12, fill: '#fff', 'font-weight': 700 }));
      };
      paint(row[0], A_X, sel);
      paint(row[1], B_X, sel);

      for (const c of COLS) {
        const value = connectiveTruth(row[0], row[1], c.key);
        const hot = sel && c.key === 'p → q' && isAntecedentTrueConsequentFalse(row);
        root.append(truthText(c.x, cy, value, hot));
      }
    }
  };

  return part({
    title: '五个联结词',
    intro: '真值决定命题 — 每个命题要么真、要么假。',
    seconds: [],
    captions: ['点表上任一行，看该行五个联结词列的真假。比如第 3 行：p 真、q 假 —— 只有 p→q 是假，其余四个全真。'],
    columns: 1,
    mountFigure(host) {
      const svg = el('svg', { viewBox: `0 0 ${W} 320`, role: 'img', 'aria-label': '五个命题联结词的真值表' });
      svg.style.width = '100%';
      svg.style.height = 'auto';
      layer = el('g', {});
      const hitArea = el('rect', {
        x: 0, y: 42, width: W, height: 4 * ROW_H, fill: 'transparent',
      });
      hitArea.addEventListener('click', (e) => {
        if (!layer) return;
        const rect = svg.getBoundingClientRect();
        const scaleY = 320 / rect.height;
        const yPx = e.clientY - rect.top;
        const yWorld = yPx * scaleY;
        const idx = Math.floor((yWorld - 42) / ROW_H);
        if (idx >= 0 && idx < 4) {
          selected = idx;
          draw();
        }
      });
      svg.append(hitArea, layer);
      host.append(svg);
      draw();
    },
    mountPanel(host) {
      hint(host, '点表上任一行，切换 A、B 的取值组合。盯住 p→q 那列：只有 p 真、q 假那行它才亮暖色。');
      card(host, {
        title: '口诀',
        body: '“且”全真才真；“或”一真即真；“蕴涵”只有前真后假才假。',
      });
    },
    update() {
      draw();
    },
  });
}

// ── 第二节：→ 的 4 种取值逐行点亮 ─────────────────────
function implicationSection() {
  let fig: SVGGElement | null = null;

  const draw = (local: number) => {
    if (!fig) return;
    fig.replaceChildren();
    const lit = Math.max(1, Math.floor(local * 4) + 1);
    fig.append(
      text(W / 2, 30, '按行逐一看 p→q：', { 'font-size': 20, fill: PALETTE.strong, 'font-weight': 600 }),
    );

    for (let i = 0; i < 4; i += 1) {
      const row = ROWS[i];
      const active = i < lit;
      const y0 = 58 + i * 66;
      const hot = isAntecedentTrueConsequentFalse(row);
      if (active) {
        fig.append(
          el('rect', {
            x: 12, y: y0, width: W - 24, height: 56, rx: 16,
            fill: hot ? shade(PALETTE.warm, 0.68) : shade(PALETTE.accent, 0.72), opacity: 0.42,
          }),
        );
      }
      const t = text(W / 2, y0 + 36, `p=${row[0] ? '真' : '假'}，q=${row[1] ? '真' : '假'}　⇒　${hot ? '假' : '真'}`, {
        'font-size': 14,
        fill: hot && active ? PALETTE.warm : active ? PALETTE.strong : PALETTE.muted,
        opacity: active ? 1 : 0.4,
        'font-weight': active ? 600 : 400,
      });
      fig.append(t);
      if (hot && active) {
        fig.append(text(W / 2, y0 + 52, '唯一的一行：前真后假', { 'font-size': 12, fill: PALETTE.warm, 'font-weight': 700 }));
      }
    }
  };

  return part({
    title: '蕴涵 → 的判定',
    intro: 'p → q 的 4 种取值里，哪一行是假？',
    seconds: [1.8, 2.6, 3.2],
    captions: [
      'p→q 只有 p 真、q 假时才假（第 3 行暖色标出），其余三行全真。',
      '第 1、2 行：p 假时蕴涵一律为真，不看 q 是真是假。',
      '四行看完：p→q 为假只对应「p 真且 ¬q」这一行，其余三行全真。',
    ],
    pauseAtSegments: [2],
    columns: 1,
    mountFigure(host) {
      const svg = el('svg', { viewBox: `0 0 ${W} 330`, role: 'img', 'aria-label': '蕴涵联结词逐行进真值表' });
      svg.style.width = '100%';
      svg.style.height = 'auto';
      fig = el('g', {});
      svg.append(fig);
      host.append(svg);
      draw(0);
    },
    mountPanel() {},
    update(_t, phase) {
      draw(phase.local);
    },
  });
}

export function createViz() {
  return lesson(interactiveSection(), implicationSection());
}
