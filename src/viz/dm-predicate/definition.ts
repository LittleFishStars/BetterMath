/**
 * 一阶逻辑与量词
 *
 * 一句话：量词管住域里的每个元素，全称与存在是一对反向。
 *
 * 第一节（无时间轴，交互）：域里 4 个元素，点一下切换 P(x) 的真/假。
 *   改动的同时，∀x P(x) 与 ∃x P(x) 两个判定即时更新，
 *   假的用暖色标出，直观看到「全称」只在一个元素不满足时就塌了。
 * 第二节（播放，3 幕）：证明 ¬∀x P(x) ≡ ∃x ¬P(x)。
 *   0 先写左侧：并非所有元素都满足；
 *   1 翻成右侧：至少有一个不满足；
 *   2 结论：两个表述在每行取值下完全等价。
 */
import { el } from '../svg';
import { part, lesson } from '../kit/lesson';
import { card, hint } from '../kit/panel';
import { PALETTE, shade } from '../kit/tokens';
import { forAll, exists, negationEquivalence, type Predicate } from './math';

const W = 720;

const DOMAIN = ['a', 'b', 'c', 'd'] as const;

function text(x: number, y: number, content: string, attrs: Record<string, string | number> = {}): SVGTextElement {
  const node = el('text', { x, y, 'text-anchor': 'middle', ...attrs });
  node.textContent = content;
  return node;
}

function truthText(x: number, y: number, v: boolean, attrs: Record<string, string | number> = {}): SVGTextElement {
  return text(x, y, v ? '真' : '假', {
    'font-size': 14,
    fill: v ? PALETTE.strong : PALETTE.warm,
    'font-weight': v ? 700 : 600,
    ...attrs,
  });
}

// ── 第一节：可点选元素的量词判定（无时间轴） ─────────
function interactiveSection() {
  let layer: SVGGElement | null = null;
  const state: boolean[] = [true, true, true, true];

  const draw = (): void => {
    if (!layer) return;
    layer.replaceChildren();
    const root = layer;

    // 四个元素卡片
    const cardW = 150;
    const gap = 22;
    const x0 = (W - (cardW * 4 + gap * 3)) / 2;

    for (let i = 0; i < 4; i += 1) {
      const x = x0 + i * (cardW + gap);
      const y = 40;
      const on = state[i];
      // 高亮：满足用蓝，不满足用暖色
      root.append(
        el('rect', {
          x, y, width: cardW, height: 120, rx: 18,
          fill: on ? PALETTE.surface : shade(PALETTE.warm, 0.82),
          opacity: 0.9,
        }),
      );
      root.append(
        el('circle', {
          cx: x + cardW / 2, cy: y + 34, r: 16,
          fill: on ? PALETTE.accent : PALETTE.warm,
        }),
      );
      root.append(text(x + cardW / 2, y + 41, DOMAIN[i], { 'font-size': 16, fill: '#fff', 'font-weight': 700 }));

      // P(x) 是否成立
      root.append(
        text(x + cardW / 2, y + 74, `P(${DOMAIN[i]})`, { 'font-size': 14, fill: on ? PALETTE.strong : PALETTE.warm, 'font-weight': 600 }),
      );
      root.append(
        truthText(x + cardW / 2, y + 104, on, { 'font-size': 14 }),
      );
    }

    // 中间的判定结果
    const pred: Predicate = state;
    root.append(
        text(W / 2, 210, '对域中 4 个元素分别判定 P(x)：', { 'font-size': 14, fill: PALETTE.muted }),
    );
    const fAll = forAll(pred);
    const ex = exists(pred);

    // ∀x P(x)
    root.append(
      el('rect', { x: 80, y: 232, width: 260, height: 54, rx: 16, fill: fAll ? PALETTE.surface : shade(PALETTE.warm, 0.75) }),
    );
    root.append(text(210, 262, '∀x P(x)', { 'font-size': 16, fill: PALETTE.strong, 'font-weight': 600 }));
    root.append(truthText(210, 272, fAll));

    // ∃x P(x)
    root.append(
      el('rect', { x: 380, y: 232, width: 260, height: 54, rx: 16, fill: ex ? PALETTE.surface : shade(PALETTE.warm, 0.75) }),
    );
    root.append(text(510, 262, '∃x P(x)', { 'font-size': 16, fill: PALETTE.strong, 'font-weight': 600 }));
    root.append(truthText(510, 272, ex));

    // 恒等式行
    root.append(
      text(W / 2, 322, '恒有 ¬∀x P(x) ≡ ∃x ¬P(x)', { 'font-size': 14, fill: PALETTE.muted }),
    );
  };

  return part({
    title: '点选元素判量词',
    intro: '量词管住域里的每个元素，看 ∀ 与 ∃ 怎么翻转。',
    seconds: [],
    captions: ['点元素卡切换 P(x)。全真时 ∀ 和 ∃ 都亮；一旦有一个变假，∀x P(x) 立刻塌成假，∃x P(x) 只要还剩一个真就仍然是真。'],
    columns: 1,
    mountFigure(host) {
      const svg = el('svg', { viewBox: `0 0 ${W} 350`, role: 'img', 'aria-label': '一阶量词 ∀ 与 ∃ 的判定' });
      svg.style.width = '100%';
      svg.style.height = 'auto';
      layer = el('g', {});
      const hitArea = el('rect', { x: 0, y: 40, width: W, height: 120, fill: 'transparent' });
      hitArea.addEventListener('click', (e) => {
        if (!svg) return;
        const rect = svg.getBoundingClientRect();
        const scaleX = W / rect.width;
        const xPx = e.clientX - rect.left;
        const xWorld = xPx * scaleX;
        const cardW = 150;
        const gap = 22;
        const x0 = (W - (cardW * 4 + gap * 3)) / 2;
        for (let i = 0; i < 4; i += 1) {
          const x = x0 + i * (cardW + gap);
          if (xWorld >= x && xWorld < x + cardW) {
            state[i] = !state[i];
            draw();
            return;
          }
        }
      });
      svg.append(hitArea, layer);
      host.append(svg);
      draw();
    },
    mountPanel(host) {
      hint(host, '点任一元素卡，看它变假时下面两个判定框怎么翻转 —— ∀ 先塌，∃ 最后倒。');
      card(host, {
        title: '量词含义',
        body: '∀：每个元素都成立；∃：至少一个元素成立。',
      });
    },
    update() {
      draw();
    },
  });
}

// ── 第二节：证明 ¬∀x P(x) ≡ ∃x ¬P(x)（播放，3 幕） ───
function negationSection() {
  let fig: SVGGElement | null = null;

  const draw = (local: number) => {
    if (!fig) return;
    fig.replaceChildren();
    // 前 40%：先亮左侧（¬∀x P(x)），后亮右侧（∃x ¬P(x)）
    const stage = local < 0.45 ? local / 0.45 : 1;
    const showLeft = stage > 0.15;
    const showRight = stage > 0.6;

    fig.append(
      text(W / 2, 40, '量词的否定律：¬∀ 与 ∃¬', { 'font-size': 20, fill: PALETTE.strong, 'font-weight': 600 }),
    );

    // 左侧
    const leftOpacity = showLeft ? 1 : 0.18;
    fig.append(
      el('rect', {
        x: 90, y: 110, width: 300, height: 120, rx: 18,
        fill: PALETTE.surface, opacity: leftOpacity,
      }),
    );
    fig.append(
      text(240, 162, '¬∀x P(x)', { 'font-size': 16, fill: PALETTE.strong, 'font-weight': 700, opacity: leftOpacity }),
    );
    fig.append(
      text(240, 200, '并非所有元素都满足 P', { 'font-size': 14, fill: PALETTE.muted, opacity: leftOpacity }),
    );

    // 等号
    fig.append(text(W / 2, 190, '≡', { 'font-size': 20, fill: PALETTE.muted, 'font-weight': 700 }));

    // 右侧
    const rightOpacity = showRight ? 1 : 0.18;
    fig.append(
      el('rect', {
        x: 390, y: 110, width: 300, height: 120, rx: 18,
        fill: PALETTE.surface, opacity: rightOpacity,
      }),
    );
    fig.append(
      text(540, 162, '∃x ¬P(x)', { 'font-size': 16, fill: PALETTE.strong, 'font-weight': 700, opacity: rightOpacity }),
    );
    fig.append(
      text(540, 200, '至少有一个元素不满足 P', { 'font-size': 14, fill: PALETTE.muted, opacity: rightOpacity }),
    );

    // 下方例子：域 4 元素，一段假
    if (local > 0.55) {
      const pred = [true, true, false, true] as const;
      const eq = negationEquivalence(pred);
      fig.append(
        text(W / 2, 270, '例：P = (真, 真, 假, 真)', { 'font-size': 14, fill: PALETTE.muted }),
      );
      fig.append(
        text(W / 2, 302, `¬∀x P(x) = ${eq.left ? '真' : '假'}　，　∃x ¬P(x) = ${eq.right ? '真' : '假'}`, {
          'font-size': 14, fill: eq.left === eq.right ? PALETTE.strong : PALETTE.warm, 'font-weight': 600,
        }),
      );
    }
  };

  return part({
    title: '¬∀ 与 ∃¬',
    intro: '量词的否定等价关系：¬∀x P(x) ≡ ∃x ¬P(x)。',
    seconds: [2.4, 2.6, 3.2],
    captions: [
      '左边先亮：¬∀x P(x) 说的是「不是所有元素都满足 P」。',
      '右边跟上：∃x ¬P(x) 说的是「至少有一个元素不满足 P」。',
      '底部例子：P=(真,真,假,真)，c 不满足 —— 两边都判真，完全等价。',
    ],
    pauseAtSegments: [2],
    columns: 1,
    mountFigure(host) {
      const svg = el('svg', { viewBox: `0 0 ${W} 350`, role: 'img', 'aria-label': '量词的否定律 ¬∀ 与 ∃¬' });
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
  return lesson(interactiveSection(), negationSection());
}
