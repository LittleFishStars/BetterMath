/**
 * 多项式环与欧氏环
 *
 * 第一节把 F₅[x] 上的带余除法一步步演出来，次数一路下降；
 * 第二节切换系数环，看 (2, x) 在域上主、在整数上非主 —— 欧氏环 ⊆ PID ⊆ UFD。
 */
import { smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, toggle } from '../kit/panel';
import { el } from '../svg';
import { degree, divideMod, invMod, mod, polyText, type Poly } from './math';

const A: Poly = [1, 2, 3, 0, 1]; // x⁴ + 3x² + 2x + 1
const B: Poly = [1, 2, 1]; // x² + 2x + 1
const P = 5;
const DIV = divideMod(A, B, P);
const SECONDS = [2.8, 2.8, 2.8, 2.6];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;
const W = 720;
const H = 420;

function txt(
  parent: SVGElement,
  x: number,
  y: number,
  content: string,
  size = 20,
  color = 'var(--bm-fg-strong)',
  anchor: 'start' | 'middle' | 'end' = 'middle',
  opacity = 1,
): void {
  const node = el('text', {
    x,
    y,
    'text-anchor': anchor,
    'font-size': size,
    fill: color,
    opacity,
  });
  node.textContent = content;
  parent.append(node);
}

export function createViz() {
  let svg: SVGSVGElement | null = null;

  const drawDivision = (t: number): void => {
    const root = svg;
    if (!root) return;
    root.replaceChildren();
    let index = 0;
    let local = t;
    for (let i = 0; i < ENDS.length; i += 1) {
      if (t <= (ENDS[i] ?? 1) + 1e-9) {
        const start = i === 0 ? 0 : ENDS[i - 1] ?? 0;
        const span = (ENDS[i] ?? 1) - start || 1;
        index = i;
        local = Math.max(0, Math.min(1, (t - start) / span));
        break;
      }
      index = i;
      local = 1;
    }

    txt(root, 36, 42, `在 F${'₅'}[x] 上做带余除法`, 22, 'var(--bm-fg-default)', 'start');
    txt(root, 36, 82, `a = ${polyText(A, P)}　　b = ${polyText(B, P)}`, 23, 'var(--bm-fg-strong)', 'start');
    txt(root, 36, 114, '每次消掉最高次项，次数严格下降', 15, 'var(--bm-fg-muted)', 'start');

    DIV.steps.forEach((step, i) => {
      const alpha = index < i ? 0 : index === i ? smoothstep(0.05, 0.68, local) : 1;
      if (alpha <= 0.01) return;
      const y = 166 + i * 76;
      root.append(
        el('rect', { x: 36, y: y - 34, width: 648, height: 64, rx: 16, fill: 'var(--bm-brand-a05)', opacity: alpha }),
      );
      txt(root, 56, y, polyText(step.a, P), 20, 'var(--bm-fg-strong)', 'start', alpha);
      const right = 674;
      txt(root, right, y, `− ${step.term}·b`, 19, 'var(--bm-accent)', 'end', alpha);
      txt(root, 56, y + 22, `当前次数 ${step.deg}，减去后降到 ${i + 1 < DIV.steps.length ? DIV.steps[i + 1]?.deg : degree(DIV.r)}`, 13, 'var(--bm-fg-muted)', 'start', alpha * 0.9);
    });

    if (index === 3) {
      const a = smoothstep(0.08, 0.72, local);
      root.append(
        el('rect', { x: 36, y: 362, width: 648, height: 48, rx: 16, fill: 'var(--bm-brand-a08)', opacity: a }),
      );
      txt(
        root,
        360,
        393,
        `a = q·b + r，q = ${polyText(DIV.q, P)}，r = ${polyText(DIV.r, P)}`,
        19,
        'var(--bm-accent)',
        'middle',
        a,
      );
    }
  };

  // ── 第二节：欧氏环 → PID → UFD ────────────────────
  let svg2: SVGSVGElement | null = null;
  let fieldCoefficients = true;
  let pidRead: ReturnType<typeof readout> | null = null;

  const drawChain = (): void => {
    const root = svg2;
    if (!root) return;
    root.replaceChildren();

    txt(root, 36, 46, fieldCoefficients ? '系数取域 F₅：F₅[x] 有带余除法' : '系数取环 ℤ：ℤ[x] 也能做多项式环', 21, 'var(--bm-fg-default)', 'start');

    const boxes = [
      { x: 46, label: '欧氏环', sub: '有带余除法' },
      { x: 266, label: 'PID', sub: '理想单生成' },
      { x: 486, label: 'UFD', sub: '唯一分解' },
    ];
    boxes.forEach((box, i) => {
      const bad = !fieldCoefficients && i === 1;
      root.append(
        el('rect', {
          x: box.x,
          y: 88,
          width: 188,
          height: 96,
          rx: 20,
          fill: bad ? 'var(--bm-chart-gap)' : 'var(--bm-brand-a05)',
        }),
      );
      txt(root, box.x + 94, 128, box.label, 23, bad ? 'var(--bm-status-warning)' : 'var(--bm-accent)');
      txt(root, box.x + 94, 158, box.sub, 14, 'var(--bm-fg-muted)');
      if (i < 2) {
        const badEdge = !fieldCoefficients && i === 1;
        root.append(
          el('line', {
            x1: box.x + 190,
            y1: 136,
            x2: box.x + 262,
            y2: 136,
            stroke: badEdge ? 'var(--bm-chart-gap)' : 'var(--bm-accent)',
            'stroke-width': 2.5,
            'stroke-linecap': 'round',
          }),
        );
      }
    });

    root.append(
      el('rect', { x: 36, y: 232, width: 648, height: 152, rx: 20, fill: 'var(--bm-brand-a05)' }),
    );
    txt(root, 60, 268, '看理想 (2, x) 能不能由一个元素生成', 20, 'var(--bm-fg-default)', 'start');
    if (fieldCoefficients) {
      const inv = invMod(2, P);
      txt(root, 60, 310, `${inv}·2 = ${mod(inv * 2, P)} (mod ${P})，于是 2 是单位`, 19, 'var(--bm-accent)', 'start');
      txt(root, 60, 350, `(2, x) = (1) = F${'₅'}[x]，是主理想`, 21, 'var(--bm-accent)', 'start');
    } else {
      txt(root, 60, 310, '若 1 = 2u(x) + x·v(x)，令 x = 0 得 1 = 2u(0)', 18, 'var(--bm-status-warning)', 'start');
      txt(root, 60, 350, '左边奇数、右边偶数：矛盾，(2, x) 不是主理想', 18, 'var(--bm-status-warning)', 'start');
    }
    pidRead?.set(fieldCoefficients ? '是 PID' : '不是 PID');
  };

  return lesson(
    {
      title: '带余除法',
      intro: '域上的多项式可以像整数一样做除法，余式次数更低。',
      seconds: SECONDS,
      captions: [
        `先消 ${A[4] ?? 0}·x⁴：减去 $x^2\\cdot b$，次数从 4 降到 3。`,
        '再消最高次项：次数继续降。',
        '一直降下去，最后余式的次数比除式低。',
        `得到 $a=qb+r$，其中 $\\deg r<\\deg b$。`,
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '有限域上多项式的带余除法过程',
        });
        host.append(svg);
        drawDivision(0);
      },
      mountPanel(host) {
        card(host, {
          title: '欧氏函数 = 次数',
          body: '除法算法每次让次数严格下降，必然终止：这就是欧氏环的关键。',
          formula: '\\deg r<\\deg b',
        });
        hint(host, '在 $\\mathbb{F}_5$ 中 $2$ 有逆元 $3$；在 $\\mathbb{Z}$ 中 $2$ 没有逆元。');
      },
      update(t) {
        drawDivision(t);
      },
    },
    {
      title: '欧氏 ⇒ PID ⇒ UFD',
      captions: ['同样的 (2, x)，在域上主、在 ℤ[x] 上非主。'],
      columns: 1,
      mountFigure(host) {
        svg2 = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '欧氏环、主理想整环与唯一分解整环的包含链',
        });
        host.append(svg2);
        drawChain();
      },
      mountPanel(host) {
        card(host, {
          title: '三类环的包含关系',
          body: '有带余除法就能证明每个理想主生成；主理想整环里分解唯一。$F[x]$ 落在最里面一层。',
          formula: '\\text{欧氏环}\\subseteq\\mathrm{PID}\\subseteq\\mathrm{UFD}',
        });
        toggle(host, {
          label: '系数 F₅ / ℤ',
          value: true,
          onChange(on) {
            fieldCoefficients = on;
            drawChain();
          },
        });
        pidRead = readout(host, { label: '多项式环' });
        hint(host, '切换到 $\\mathbb{Z}$：暖色处是反例，$\\mathbb{Z}[x]$ 不是主理想整环。');
        drawChain();
      },
    },
  );
}
