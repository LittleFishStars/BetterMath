/**
 * 高维 Gauss-Bonnet 定理
 *
 * 一句话：曲率怎么分布是局部的、可以随便捏，但把它积完，得到的数
 * 只由流形的拓扑决定 —— 二维是 ∫K dA = 2πχ，2n 维是 ∫Pf(Ω/2π) = χ。
 *
 * 第一节拿环面把「抵消」演出来：外套处处正曲率、贡献 +4π，
 * 内套处处负曲率、贡献 −4π，加起来 0 = 2πχ(T²)，与 R、r 完全无关。
 * 第二节把二维的 K 换成曲率形式的 Pfaffian：4×4 反对称矩阵的三种配对，
 * 符号 + − +，而 Pf² 正好等于 det。
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, toggle } from '../kit/panel';
import { Plot } from '../kit/plot';
import { preloadMath, renderMathText } from '../math-text';
import { PALETTE } from '../kit/tokens';
import { Scene3D, type V3 } from '../kit/three';
import {
  EXAMPLE,
  PAIRINGS,
  determinant,
  eulerCharacteristic,
  skew4,
  slotOf,
  torusPoint,
  torusStripIntegral,
} from './math';

const TIMER_A = timing([3.0, 3.4, 3.2]);
const TIMER_B = timing([3.6, 3.0]);
const ENDS_A = TIMER_A.ends;
const ENDS_B = TIMER_B.ends;

const OUTER = torusStripIntegral(-Math.PI / 2, Math.PI / 2); // +4π
const INNER = torusStripIntegral(Math.PI / 2, (3 * Math.PI) / 2); // −4π

const WIDTH = 760;
const HEIGHT = 460;
const CELL = 74;
const GRID_X = 118;
const GRID_Y = 92;

const piText = (value: number): string => {
  const ratio = value / Math.PI;
  return `${fmt(ratio, 0)}π`;
};

export function createViz() {
  // ── 第一节：环面上的正负抵消 ─────────────────────────────
  let scene: Scene3D | null = null;
  let lastA = 0;
  let readsA: {
    outer: ReturnType<typeof readout>;
    inner: ReturnType<typeof readout>;
    total: ReturnType<typeof readout>;
  } | null = null;

  const drawTorus = (t: number): void => {
    const view = scene;
    if (!view) return;
    lastA = t;

    const { index, local } = phaseOf(t, ENDS_A);
    const mix = (a: number, b: number, p: number): number => a + (b - a) * p;
    let outerAlpha = 0.2;
    let innerAlpha = 0.03;
    if (index === 1) {
      const p = smoothstep(0, 0.3, local);
      outerAlpha = mix(0.2, 0.055, p);
      innerAlpha = mix(0.03, 0.17, p);
    } else if (index === 2) {
      const p = smoothstep(0, 0.3, local);
      outerAlpha = mix(0.055, 0.13, p);
      innerAlpha = mix(0.17, 0.1, p);
    }
    const neutralAlpha = index === 2 ? smoothstep(0.12, 0.5, local) : 0;

    view.begin();

    // 外套（cos v > 0）：处处 K > 0
    view.surface((u, v) => torusPoint(u, v), {
      u: [0, Math.PI * 2],
      v: [-Math.PI / 2, Math.PI / 2],
      res: [40, 12],
      fill: PALETTE.accent,
      alpha: outerAlpha,
    });

    // 内套（cos v < 0）：处处 K < 0，只淡淡地铺一层 + 网格
    view.surface((u, v) => torusPoint(u, v), {
      u: [0, Math.PI * 2],
      v: [Math.PI / 2, (3 * Math.PI) / 2],
      res: [40, 12],
      fill: PALETTE.accent,
      alpha: innerAlpha,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.16,
    });

    // K = 0 的那两条中性圆：正负两块的分界
    if (neutralAlpha > 0.02) {
      for (const v of [-Math.PI / 2, Math.PI / 2]) {
        const circle: V3[] = Array.from({ length: 65 }, (_, i) => torusPoint((i / 64) * Math.PI * 2, v));
        view.curve(circle, { color: PALETTE.strong, width: 1.6, dash: '5 5', opacity: 0.75 * neutralAlpha });
      }
    }

    if (index === 0 || index === 2) view.label(torusPoint(0.9, 0), '+4π', { color: PALETTE.strong, size: 13 });
    if (index === 1 || index === 2) view.label(torusPoint(0.9, Math.PI), '−4π', { color: PALETTE.strong, size: 13 });

    view.end();

    const total = OUTER + INNER;
    readsA?.outer.set(`${piText(OUTER)} = ${fmt(OUTER, 2)}`);
    readsA?.inner.set(`${piText(INNER)} = ${fmt(INNER, 2)}`);
    readsA?.total.set(`${fmt(total, 2)} = 2π·${eulerCharacteristic(1)}`);
  };

  // ── 第二节：Pfaffian 与三种配对 ───────────────────────────
  let plot: Plot | null = null;
  let lastB = 0;
  let overlay: HTMLElement | null = null;
  let panelCtx: { setPanelColumns(n: number): void } | null = null;
  let included = [true, true, true];
  let readsB: {
    pf: ReturnType<typeof readout>;
    square: ReturnType<typeof readout>;
    det: ReturnType<typeof readout>;
  } | null = null;

  /** 屏幕坐标（左上原点、y 向下）→ Plot 的世界坐标 */
  const at = (px: number, py: number): [number, number] => [px, HEIGHT - py];

  const drawMatrix = (t: number): void => {
    const view = plot;
    if (!view) return;
    lastB = t;

    const { index, local } = phaseOf(t, ENDS_B);
    const conclude = index === 1 ? smoothstep(0.05, 0.35, local) : 0;

    view.clear();

    // 上三角的六个元素；被选中的配对用深一档的填充标出来
    const selected = PAIRINGS.map((pairing: (typeof PAIRINGS)[number], i: number) => {
      if (!included[i]) return [] as number[];
      return [slotOf(pairing.first[0], pairing.first[1]), slotOf(pairing.second[0], pairing.second[1])];
    });

    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        const x = GRID_X + col * CELL;
        const y = GRID_Y + row * CELL;
        const slot = row === col ? -1 : slotOf(row, col);
        const active = slot >= 0 && selected.some((list) => list.includes(slot));
        const [wx, wy] = at(x, y + CELL);
        view.rect(wx, wy, CELL - 6, CELL - 6, {
          fill: active ? 'var(--bm-chart-fill)' : 'var(--bm-chart-area)',
          opacity: active ? 0.75 : 0.4,
          rx: 8,
        });
        if (slot >= 0) {
          const value = EXAMPLE[slot] ?? 0;
          // 只写上三角；下三角是它的相反数，读者不必重复记
          if (row < col) {
            view.text(x + (CELL - 6) / 2, HEIGHT - (y + CELL / 2 - 5), String(value), {
              anchor: 'middle',
              size: 17,
              color: 'var(--bm-fg-strong)',
            });
          }
        } else {
          view.text(x + (CELL - 6) / 2, HEIGHT - (y + CELL / 2 - 5), '0', {
            anchor: 'middle',
            size: 15,
            color: 'var(--bm-fg-muted)',
          });
        }
      }
    }

    // 行列标号
    for (let i = 0; i < 4; i += 1) {
      view.text(GRID_X + i * CELL + (CELL - 6) / 2, HEIGHT - (GRID_Y - 16), String(i + 1), {
        anchor: 'middle',
        size: 13,
        color: 'var(--bm-fg-muted)',
      });
      view.text(GRID_X - 18, HEIGHT - (GRID_Y + i * CELL + CELL / 2), String(i + 1), {
        anchor: 'end',
        size: 13,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 三项配对
    const terms = PAIRINGS.map((_pairing, i) => (included[i] ? PAIRINGS[i].sign * termOf(i) : 0));
    const pf = terms.reduce((sum, value) => sum + value, 0);
    const signText = (value: number): string => (value < 0 ? `− ${Math.abs(value)}` : `+ ${value}`);

    for (let i = 0; i < PAIRINGS.length; i += 1) {
      const pairing = PAIRINGS[i];
      const y = 92 + CELL * 4 + 34 + i * 26;
      const label = `${pairing.name}  ${pairing.sign > 0 ? '+' : '−'}  ${termOf(i)}`;
      view.text(GRID_X, HEIGHT - y, label, {
        anchor: 'start',
        size: 14,
        color: included[i] ? 'var(--bm-fg-default)' : 'var(--bm-fg-muted)',
      });
    }

    const lineY = 92 + CELL * 4 + 34 + 3 * 26 + 12;
    const parts = terms.filter((_value, i) => included[i]).map((value) => signText(value));
    view.text(
      GRID_X,
      HEIGHT - lineY,
      `Pf = ${parts.length ? parts.join('  ').replace(/^\+ /, '') : '0'} = ${pf}`,
      { anchor: 'start', size: 15, color: 'var(--bm-fg-strong)' },
    );

    const det = determinant(skew4(EXAMPLE));
    readsB?.pf.set(String(pf));
    readsB?.square.set(String(pf * pf));
    readsB?.det.set(String(Math.round(det)));

    // 结论幕：图退成背景，卡片浮上来
    view.svg.style.opacity = String(1 - 0.55 * conclude);
    if (overlay) {
      overlay.style.opacity = String(conclude);
      overlay.style.visibility = conclude > 0.02 ? 'visible' : 'hidden';
    }
    panelCtx?.setPanelColumns(conclude > 0.5 ? 0 : 1);
  };

  const termOf = (index: number): number => {
    const pairing = PAIRINGS[index];
    if (!pairing) return 0;
    const first = EXAMPLE[slotOf(pairing.first[0], pairing.first[1])] ?? 0;
    const second = EXAMPLE[slotOf(pairing.second[0], pairing.second[1])] ?? 0;
    return first * second;
  };

  return lesson(
    {
      title: '正曲率和负曲率互相抵消',
      intro: '环面上一半在鼓、一半在凹，它们的曲率积分加起来是多少？',
      seconds: [3.0, 3.4, 3.2],
      captions: [
        '外套处处正曲率：整块积出来是 $+4\\pi$。',
        '内套处处负曲率：积出来是 $-4\\pi$，正好抵掉。',
        '两块相加为 0，恰好是 $2\\pi\\chi = 2\\pi\\cdot 0$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        scene = new Scene3D(host, { yaw: -0.62, pitch: 0.5, label: '环面上的正曲率区与负曲率区' });
        scene.onChange = () => drawTorus(lastA);
        drawTorus(0);
      },
      mountPanel(host) {
        card(host, {
          title: '环面 T²',
          body: '外套 $K>0$、内套 $K<0$，分界是 $K=0$ 的两条圆。积分的答案与大小半径 $R,r$ 无关。',
          formula: '\\int_{T^2} K\\,dA = 2\\pi\\chi(T^2) = 0',
        });
        readsA = {
          outer: readout(host, { label: '外套 ∫K dA' }),
          inner: readout(host, { label: '内套 ∫K dA' }),
          total: readout(host, { label: '合计' }),
        };
        hint(host, '同样的一整块球面只有正曲率，积出来 $4\\pi = 2\\pi\\cdot 2$ —— 拓扑不同，总数就不同。');
        drawTorus(0);
      },
      update(t) {
        drawTorus(t);
      },
    },
    {
      title: '一般维数：Pfaffian',
      intro: '高维里没有「K 乘面积元」，取而代之的是曲率形式的 Pfaffian。',
      seconds: [3.6, 3.0],
      captions: [
        '4×4 反对称矩阵的 Pfaffian 是三种配对之和，符号 $+\\,-\\,+$。',
        '而 $\\mathrm{Pf}^2 = \\det$：曲率积完剩下的就是拓扑数。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: WIDTH,
          height: HEIGHT,
          xDomain: [0, WIDTH],
          yDomain: [0, HEIGHT],
          padding: [0, 0, 0, 0],
        });
        overlay = document.createElement('div');
        overlay.className = 'kit-overlay';
        overlay.style.opacity = '0';
        overlay.style.visibility = 'hidden';
        host.append(overlay);
        const cards: readonly [string, string][] = [
          ['二维：Gauss-Bonnet', '曲率乘面积元积起来，等于 $2\\pi\\chi$。'],
          ['2n 维：Euler 形式', '把 $K\\,dA$ 换成 $\\mathrm{Pf}(\\Omega/2\\pi)$，积分仍等于 $\\chi$。'],
          ['四个例子', '$\\chi(S^2)=2$，$\\chi(S^4)=2$，$\\chi(\\mathbb{CP}^2)=3$，$\\chi(T^4)=0$。'],
        ];
        const bodies: HTMLElement[] = [];
        for (const [title, body] of cards) {
          const item = document.createElement('div');
          item.className = 'kit-card';
          const head = document.createElement('h3');
          head.className = 'kit-card__title';
          head.textContent = title;
          const text = document.createElement('p');
          text.className = 'kit-card__body';
          text.innerHTML = renderMathText(body);
          bodies.push(text);
          item.append(head, text);
          overlay.append(item);
        }
        // KaTeX 到货后补渲染一次（AGENTS 10.18）
        void preloadMath().then(() => {
          cards.forEach(([, body], i) => {
            const node = bodies[i];
            if (node) node.innerHTML = renderMathText(body);
          });
        });
        drawMatrix(0);
      },
      mountPanel(host, ctx) {
        panelCtx = ctx;
        readsB = {
          pf: readout(host, { label: 'Pf（当前配对）' }),
          square: readout(host, { label: 'Pf²' }),
          det: readout(host, { label: 'det（固定）' }),
        };
        for (let i = 0; i < PAIRINGS.length; i += 1) {
          const pairing = PAIRINGS[i];
          toggle(host, {
            label: `${pairing.name}  ${pairing.sign > 0 ? '+' : '−'}`,
            value: true,
            onChange(value) {
              included[i] = value;
              if (ctx.progress < ENDS_B[0]) ctx.setProgress(ENDS_B[0]);
              else ctx.setProgress(ctx.progress);
              drawMatrix(lastB);
            },
          });
        }
        hint(host, '关掉几项看 $\\mathrm{Pf}$ 怎么变：三项同时在，才有 $\\mathrm{Pf}^2 = \\det$。');
        drawMatrix(0);
      },
      update(t) {
        drawMatrix(t);
      },
    },
  );
}
