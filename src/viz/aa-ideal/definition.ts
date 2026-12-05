/**
 * 理想与商环
 *
 * 第一节动画展示吸收性 rI ⊆ I 与主理想；
 * 第二节让读者切换商环 Z/nZ，亲手验证「最大 ⇔ 域」「素 ⇔ 整环」。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, toggle } from '../kit/panel';
import { el } from '../svg';
import {
  absorb,
  absorbsAll,
  hasZeroDivisor,
  idealElements,
  isFieldZn,
  isMaximalIdealZ,
  isPrimeIdealZ,
  mod,
  quotientMul,
} from './math';

const SECONDS = [2.6, 3.4, 2.8, 2.8];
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
  const M = 4;
  const R = 3;
  const KS = [-2, -1, 0, 1, 2];
  const ELEMENTS = idealElements(M, 5);
  const IMAGES = absorb(M, R, KS);
  const OK = absorbsAll(M, R, KS);

  const xOf = (v: number): number => 360 + v * 29;
  const yOf = (v: number): number => 246 + v * 34;

  const drawAbsorb = (t: number): void => {
    const root = svg;
    if (!root) return;
    const { index, local } = phaseOf(t, ENDS);
    root.replaceChildren();

    const p1 = index === 0 ? smoothstep(0.02, 0.46, local) : 1;
    const p2 = index === 1 ? smoothstep(0.08, 0.72, local) : index === 0 ? 0 : 1;
    const p3 = index === 2 ? smoothstep(0.06, 0.7, local) : index <= 1 ? 0 : 1;
    const p4 = index === 3 ? smoothstep(0.1, 0.8, local) : index <= 2 ? 0 : 1;

    txt(root, 36, 42, `理想 I = ${M}ℤ：所有 ${M} 的倍数`, 22, 'var(--bm-fg-default)', 'start', p1);
    txt(root, 36, 80, `取环中任意元素 r = ${R}`, 18, 'var(--bm-fg-muted)', 'start', p1);

    if (index >= 1) {
      // 数轴：理想里的点
      root.append(
        el('line', {
          x1: 60,
          y1: 246,
          x2: 660,
          y2: 246,
          stroke: 'var(--bm-chart-axis)',
          'stroke-width': 1.6,
          opacity: p2,
        }),
      );
      for (const v of ELEMENTS) {
        const x = xOf(v);
        if (x < 60 || x > 660) continue;
        root.append(el('circle', { cx: x, cy: 246, r: 7, fill: 'var(--bm-accent)', opacity: p2 }));
      }
      txt(root, 64, 232, `I = ${M}ℤ`, 16, 'var(--bm-accent)', 'start', p2);

      // r·(m·k) 的落点：仍在 I 里
      IMAGES.forEach((value, i) => {
        const k = KS[i] ?? 0;
        const alpha = clampAlpha(p2 * smoothstep(i / (IMAGES.length + 1), (i + 1) / (IMAGES.length + 1), local));
        if (alpha <= 0.01) return;
        const sx = xOf(M * k);
        // 乘积放大了 R 倍，按原来的 k 对齐，避免落点跑出画布
        const tx = sx;
        const sy = 246;
        const ty = yOf(i - 2) + 60;
        root.append(
          el('line', {
            x1: sx,
            y1: sy,
            x2: tx,
            y2: ty,
            stroke: 'var(--bm-brand-a30)',
            'stroke-width': 1.4,
            'stroke-dasharray': '4 5',
            opacity: alpha,
          }),
        );
        const inI = mod(value, M) === 0;
        root.append(
          el('circle', {
            cx: tx,
            cy: ty,
            r: 6,
            fill: inI ? 'var(--bm-accent)' : 'var(--bm-chart-gap)',
            opacity: alpha,
          }),
        );
        if (i === 2) txt(root, tx + 14, ty + 5, `${R}×${M * k}=${value}`, 14, 'var(--bm-fg-muted)', 'start', alpha);
      });
    }

    if (p3 > 0.01) {
      txt(root, 40, 376, `I 由 ${M} 一个元素生成：I = (${M})，叫主理想`, 20, 'var(--bm-accent)', 'start', p3);
    }
    if (p4 > 0.01) {
      root.append(
        el('rect', { x: 40, y: 26, width: 300, height: 46, rx: 16, fill: 'var(--bm-brand-a05)', opacity: p4 }),
      );
      txt(root, 190, 56, OK ? '吸收性成立：rI ⊆ I' : '吸收性不成立', 19, 'var(--bm-accent)', 'middle', p4);
    }
  };

  // ── 第二节：商环 ───────────────────────────────────
  let svg2: SVGSVGElement | null = null;
  let quotientN = 5;
  let fieldRead: ReturnType<typeof readout> | null = null;
  let domainRead: ReturnType<typeof readout> | null = null;
  let verdictRead: ReturnType<typeof readout> | null = null;

  const drawQuotient = (): void => {
    const root = svg2;
    if (!root) return;
    root.replaceChildren();
    const table = quotientMul(quotientN);
    const size = 46;
    const ox = 232;
    const oy = 110;

    txt(root, 36, 46, `商环 R/I = Z/${quotientN}Z`, 22, 'var(--bm-fg-default)', 'start');
    txt(root, 36, 82, `把相差 ${quotientN} 倍的数看成同一个`, 16, 'var(--bm-fg-muted)', 'start');

    for (let j = 0; j < quotientN; j += 1) {
      txt(root, ox + j * size + size / 2, oy - 12, String(j), 14, 'var(--bm-fg-muted)');
      txt(root, ox - 14, oy + j * size + size / 2 + 5, String(j), 14, 'var(--bm-fg-muted)', 'end');
    }
    for (let i = 0; i < quotientN; i += 1) {
      for (let j = 0; j < quotientN; j += 1) {
        const v = (table[i] ?? [])[j] ?? 0;
        const zero = i > 0 && j > 0 && v === 0;
        root.append(
          el('rect', {
            x: ox + j * size + 3,
            y: oy + i * size + 3,
            width: size - 6,
            height: size - 6,
            rx: 8,
            fill: zero ? 'var(--bm-brand-a24)' : v === 0 ? 'var(--bm-brand-a05)' : 'var(--bm-brand-a08)',
          }),
        );
        txt(root, ox + j * size + size / 2, oy + i * size + size / 2 + 5, String(v), 15);
      }
    }
    const isField = isFieldZn(quotientN);
    const isDomain = !hasZeroDivisor(quotientN);
    fieldRead?.set(isField ? '是域' : '不是域');
    domainRead?.set(isDomain ? '是整环' : '有零因子');
    verdictRead?.set(
      `(${quotientN})：${isMaximalIdealZ(quotientN) ? '最大理想' : '非最大'}，${isPrimeIdealZ(quotientN) ? '素理想' : '非素理想'}`,
    );
    txt(root, 36, 176, '商环是域？', 16, 'var(--bm-fg-muted)', 'start');
    txt(root, 36, 210, isField ? '是' : '否', 22, 'var(--bm-accent)', 'start');
    txt(root, 36, 256, '商环是整环？', 16, 'var(--bm-fg-muted)', 'start');
    txt(root, 36, 290, isDomain ? '是' : '否', 22, 'var(--bm-accent)', 'start');
    txt(root, 36, 348, '最大 ⇔ 商环是域', 17, 'var(--bm-fg-default)', 'start');
    txt(root, 36, 380, '素 ⇔ 商环是整环', 17, 'var(--bm-fg-default)', 'start');
  };

  return lesson(
    {
      title: '吸收乘法',
      intro: '子环只要求自己关起门来运算，理想还要能被环中任何元素乘。',
      seconds: SECONDS,
      captions: [
        `理想 I = ${M}ℤ 是数轴上一排 ${M} 的倍数。`,
        `拿 r = ${R} 去乘 I 中每个元素，落点仍留在 I 里。`,
        `整个 I 由 ${M} 生成：I = (${M})，称为主理想。`,
        '这就是吸收性 $rI\\subseteq I$ —— 理想的定义。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '理想对乘法封闭的吸收性动画',
        });
        host.append(svg);
        drawAbsorb(0);
      },
      mountPanel(host) {
        card(host, {
          title: '理想',
          body: '$I$ 是加法子群，且对任意 $r\\in R$ 有 $rI\\subseteq I$。整数环的每个理想都是主理想。',
          formula: 'r\\cdot(mk)=(rm)k\\in m\\mathbb{Z}',
        });
        hint(host, '正是因为能被任意元素吸收，商环的乘法才定义得起来。');
      },
      update(t) {
        drawAbsorb(t);
      },
    },
    {
      title: '商环与两个判定',
      captions: ['切换模数：商环是域时理想最大，是整环时理想为素。'],
      columns: 1,
      mountFigure(host) {
        svg2 = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '商环 Z/nZ 的乘法表与理想判定',
        });
        host.append(svg2);
        drawQuotient();
      },
      mountPanel(host) {
        card(host, {
          title: '商环 R/I',
          body: '把理想里的元素整体压成 $0$，剩下的陪集组成新的环。$R/I$ 是域当且仅当 $I$ 极大；是整环当且仅当 $I$ 为素理想。',
          formula: 'R/I\\ \\text{是域}\\iff I\\ \\text{极大}',
        });
        toggle(host, {
          label: '模数 5 / 模数 4',
          value: false,
          onChange(on) {
            quotientN = on ? 4 : 5;
            drawQuotient();
          },
        });
        fieldRead = readout(host, { label: '商环' });
        domainRead = readout(host, { label: '零因子' });
        verdictRead = readout(host, { label: '理想类型' });
        hint(host, '模 $4$ 时 $2\\times2=0$，商环不是整环，$(4)$ 也不是素理想。');
        drawQuotient();
      },
    },
  );
}

function clampAlpha(v: number): number {
  return Math.max(0, Math.min(1, v));
}
