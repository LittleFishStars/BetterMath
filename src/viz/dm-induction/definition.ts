/**
 * 形式证明与推理
 *
 * 一句话：前提成立时，推理规则把结论一条一条推出。
 *
 * 第一节（无时间轴，交互）：假言推理与拒取式。
 *   用开关切换 P→Q 与 ¬Q 的真假，推理链上的判定与结论即时更新，
 *   顺势看到「P 真且 P→Q 真 → Q 真」与「¬Q 真且 P→Q 真 → ¬P 真」。
 * 第二节（播放，3 幕）：归纳推理的推理链。
 *   0 起手：给 P(1) 为真这一「基础步」；
 *   1 递推：对任意 k，P(k)→P(k+1) 恒真；
 *   2 结论：由 1 到 n 逐级推出，P(k) 对每个 k 都成立。
 */
import { el } from '../svg';
import { part, lesson } from '../kit/lesson';
import { card, hint, toggle } from '../kit/panel';
import { PALETTE } from '../kit/tokens';
import { modusPonens, modusTollens } from './math';

const W = 720;

function text(x: number, y: number, content: string, attrs: Record<string, string | number> = {}): SVGTextElement {
  const node = el('text', { x, y, 'text-anchor': 'middle', ...attrs });
  node.textContent = content;
  return node;
}

/** 判定结果圆：真=蓝，假=暖色（表达「不成立」的反例） */
function flag(root: SVGGElement, x: number, y: number, v: boolean): void {
  root.append(
    el('circle', {
      cx: x, cy: y, r: 15,
      fill: v ? PALETTE.accent : PALETTE.warm,
    }),
  );
  root.append(text(x, y + 6, v ? 'T' : 'F', { 'font-size': 14, fill: '#fff', 'font-weight': 700 }));
}

// ── 第一节：假言推理 / 拒取式（交互，无时间轴） ──────
function modusSection() {
  let layer: SVGGElement | null = null;
  const P = true; // 前提 P 固定为真（作为展示）
  let pImpliesQ = true; // P → Q
  let notQ = false; // ¬Q

  const draw = (): void => {
    if (!layer) return;
    layer.replaceChildren();
    const root = layer;

    root.append(text(W / 2, 30, '从前提推出结论', { 'font-size': 20, fill: PALETTE.strong, 'font-weight': 600 }));

    // ── 假言推理：P, P→Q ⊢ Q ──
    const y1 = 96;
    root.append(text(220, y1 - 14, '假言推理', { 'font-size': 15, fill: PALETTE.muted, 'font-weight': 600 }));
    root.append(text(220, y1 + 22, 'P', { 'font-size': 20, fill: PALETTE.strong, 'font-weight': 700 }));
    flag(root, 220, y1 + 50, P);

    root.append(text(420, y1 - 14, 'P → Q', { 'font-size': 15, fill: PALETTE.muted, 'font-weight': 600 }));
    root.append(text(420, y1 + 22, 'P→Q', { 'font-size': 20, fill: pImpliesQ ? PALETTE.strong : PALETTE.muted, 'font-weight': 700 }));
    flag(root, 420, y1 + 50, pImpliesQ);

    root.append(text(600, y1 - 14, '结论 Q', { 'font-size': 15, fill: PALETTE.muted, 'font-weight': 600 }));
    root.append(text(600, y1 + 22, 'Q', { 'font-size': 20, fill: PALETTE.strong, 'font-weight': 700 }));
    flag(root, 600, y1 + 50, modusPonens(P, pImpliesQ));

    // 推理箭头（两个前提汇入结论）
    root.append(
      el('line', { x1: 240, y1: y1 + 52, x2: 395, y2: y1 + 52, stroke: PALETTE.grid, 'stroke-width': 3, 'marker-end': 'url(#arrow1)' }),
    );
    root.append(
      el('line', { x1: 445, y1: y1 + 52, x2: 578, y2: y1 + 52, stroke: PALETTE.grid, 'stroke-width': 3, 'marker-end': 'url(#arrow1)' }),
    );
    root.append(text(320, y1 + 70, '前提', { 'font-size': 12, fill: PALETTE.muted }));
    root.append(text(510, y1 + 70, '前提', { 'font-size': 12, fill: PALETTE.muted }));

    // ── 拒取式：¬Q, P→Q ⊢ ¬P ──
    const y2 = 240;
    root.append(text(220, y2 - 14, '拒取式', { 'font-size': 15, fill: PALETTE.muted, 'font-weight': 600 }));
    root.append(text(220, y2 + 22, '¬Q', { 'font-size': 20, fill: PALETTE.strong, 'font-weight': 700 }));
    flag(root, 220, y2 + 50, notQ);

    root.append(text(420, y2 - 14, 'P → Q', { 'font-size': 15, fill: PALETTE.muted, 'font-weight': 600 }));
    root.append(text(420, y2 + 22, 'P→Q', { 'font-size': 20, fill: pImpliesQ ? PALETTE.strong : PALETTE.muted, 'font-weight': 700 }));
    flag(root, 420, y2 + 50, pImpliesQ);

    root.append(text(600, y2 - 14, '结论 ¬P', { 'font-size': 15, fill: PALETTE.muted, 'font-weight': 600 }));
    root.append(text(600, y2 + 22, '¬P', { 'font-size': 20, fill: PALETTE.strong, 'font-weight': 700 }));
    flag(root, 600, y2 + 50, modusTollens(notQ, pImpliesQ));

    root.append(
      el('line', { x1: 240, y1: y2 + 52, x2: 395, y2: y2 + 52, stroke: PALETTE.grid, 'stroke-width': 3, 'marker-end': 'url(#arrow1)' }),
    );
    root.append(
      el('line', { x1: 445, y1: y2 + 52, x2: 578, y2: y2 + 52, stroke: PALETTE.grid, 'stroke-width': 3, 'marker-end': 'url(#arrow1)' }),
    );
    root.append(text(320, y2 + 70, '前提', { 'font-size': 12, fill: PALETTE.muted }));
    root.append(text(510, y2 + 70, '前提', { 'font-size': 12, fill: PALETTE.muted }));
  };

  return part({
    title: '两条推理规则',
    intro: '前提成立时，规则把结论一条一条推出。',
    seconds: [],
    captions: ['切换两个前提的真假，看规则推出的结论对不对。'],
    columns: 1,
    mountFigure(host) {
      const svg = el('svg', { viewBox: `0 0 ${W} 360`, role: 'img', 'aria-label': '假言推理与拒取式的推理链' });
      svg.style.width = '100%';
      svg.style.height = 'auto';
      const defs = el('defs', {});
      const marker = el('marker', {
        id: 'arrow1', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse',
      });
      marker.append(el('path', { d: 'M0,0 L10,5 L0,10 Z', fill: PALETTE.muted }));
      defs.append(marker);
      svg.append(defs);
      layer = el('g', {});
      svg.append(layer);
      host.append(svg);
      draw();
    },
    mountPanel(host) {
      hint(host, '两个开关切换 P→Q 与 ¬Q 的真假。');
      card(host, {
        title: '两条规则',
        body: '假言推理：P 且 P→Q 推出 Q；拒取式：¬Q 且 P→Q 推出 ¬P。',
      });
      toggle(host, {
        label: 'P → Q 为真',
        value: pImpliesQ,
        onChange: (v) => {
          pImpliesQ = v;
          draw();
        },
      });
      toggle(host, {
        label: '¬Q 为真',
        value: notQ,
        onChange: (v) => {
          notQ = v;
          draw();
        },
      });
    },
    update() {
      draw();
    },
  });
}

// ── 第二节：归纳推理链（播放，3 幕） ──────────────────
function inductionSection() {
  let fig: SVGGElement | null = null;

  const draw = (local: number) => {
    if (!fig) return;
    fig.replaceChildren();

    // 归纳推理：P(1) 真，且 P(k)→P(k+1) 恒真，推出 P(2)...P(n)
    const n = 5;
    const baseOn = local > 0.12;
    const inductOn = local > 0.35;
    const revealCount = local > 0.5 ? Math.floor((local - 0.5) / 0.5 * n) : 0;
    const shown = Math.max(0, Math.min(n, baseOn ? Math.max(1, revealCount) : 0));

    fig.append(text(W / 2, 32, '归纳推理：由第 1 步推到第 5 步', { 'font-size': 20, fill: PALETTE.strong, 'font-weight': 600 }));

    const cardW = 104;
    const gap = 26;
    const x0 = (W - (cardW * n + gap * (n - 1))) / 2;
    const y = 96;
    for (let i = 0; i < n; i += 1) {
      const x = x0 + i * (cardW + gap);
      const active = i < shown;
      fig.append(el('rect', {
        x, y, width: cardW, height: 96, rx: 16,
        fill: active ? PALETTE.surface : 'transparent',
        opacity: active ? 1 : 0.35,
      }));
      fig.append(text(x + cardW / 2, y + 38, `P(${i + 1})`, {
        'font-size': 17, fill: active ? PALETTE.strong : PALETTE.muted, 'font-weight': active ? 700 : 400,
      }));
      fig.append(text(x + cardW / 2, y + 68, active ? '成立' : '待推', {
        'font-size': 14, fill: active ? PALETTE.strong : PALETTE.muted,
      }));
      if (i < n - 1 && inductOn) {
        fig.append(el('line', {
          x1: x + cardW + 4, y1: y + 48, x2: x + cardW + gap - 4, y2: y + 48,
          stroke: PALETTE.accent, 'stroke-width': 3, 'marker-end': 'url(#arrow2)',
        }));
      }
    }

    if (inductOn) {
      fig.append(text(W / 2, 230, '递推关系：对任意 k，P(k) → P(k+1) 恒真', { 'font-size': 16, fill: PALETTE.muted }));
    }
    if (local > 0.75) {
      fig.append(text(W / 2, 272, '结论：由 P(1) 与递推，P(k) 对每个 k 都成立', {
        'font-size': 17, fill: PALETTE.strong, 'font-weight': 600,
      }));
    }
  };

  return part({
    title: '归纳推理链',
    intro: '基础步 + 递推式，把结论从第 1 步推到第 5 步。',
    seconds: [2.2, 3.0, 3.2],
    captions: [
      '基础步：P(1) 成立，作为归纳的起点。',
      '递推式：P(k) → P(k+1) 恒真，让结论一步步前推。',
      '由二者，P(k) 对每个 k 都成立——这就是数学归纳法。',
    ],
    pauseAtSegments: [2],
    columns: 1,
    mountFigure(host) {
      const svg = el('svg', { viewBox: `0 0 ${W} 320`, role: 'img', 'aria-label': '归纳推理链' });
      svg.style.width = '100%';
      svg.style.height = 'auto';
      const defs = el('defs', {});
      const marker = el('marker', {
        id: 'arrow2', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse',
      });
      marker.append(el('path', { d: 'M0,0 L10,5 L0,10 Z', fill: PALETTE.accent }));
      defs.append(marker);
      svg.append(defs);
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
  return lesson(modusSection(), inductionSection());
}