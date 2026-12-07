/**
 * 功效与样本量 —— 可视化
 *
 * 一句话：功效 $1-\beta$ 是「真有差异时查得出来」的概率，它随样本量增长，
 * 但增长是 $\sqrt{n}$ 的 —— 小效应要把样本加到很笨重的地步才够用。
 *
 * 第一节（三幕）把拒绝域同时套在 H₀ 与 H₁ 两条曲线上：
 *   幕 0 只看 H₀，右侧尾部面积就是 $\alpha$；
 *   幕 1 把 H₁ 滑进来，阈值左边那块琥珀色就是 $\beta$；
 *   幕 2 换个看法 —— 阈值固定，$n$ 变大时 H₁ 自己变瘦，$\beta$ 跟着缩水。
 * 第二节（两幕）画出功效曲线：先横着扫样本量看它爬升，再反解所需样本量。
 */
import { clamp01, phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { badge, card, hint, readout, slider } from '../kit/panel';
import { criticalZ, normalPdf, power, requiredSampleSize } from './math';

const TIMER_A = timing([3.2, 4.4, 4.4]);
const A_ENDS = TIMER_A.ends;
const TIMER_B = timing([4.4, 4.0]);
const B_ENDS = TIMER_B.ends;

/** α 的三档：只在少数几个值上有意义，用按钮切换 */
const ALPHAS = [0.01, 0.05, 0.1] as const;
const ALPHA_DEFAULT = 0.05;

/** 第一节固定的标准差与样本量 */
const SIGMA = 1;
const N_FIXED = 25;
/** 备用假设落在 $\mu_0+\delta$，$\delta=0.5\,\sigma$ */
const EFFECT = 0.5;

/** 横轴是「以标准误为单位」的样本均值 */
const Z_DOMAIN: readonly [number, number] = [-4.4, 7.4];
const DENS_MAX = 0.52;

const N_DOMAIN: readonly [number, number] = [2, 200];
const TARGET_POWER = 0.8;

export function createViz() {
  /* ── 第一节：拒绝域与两块面积 ─────────────────────────── */

  let plotA: Plot | null = null;
  let readAlpha: ReturnType<typeof readout> | null = null;
  let readBeta: ReturnType<typeof readout> | null = null;
  let readPower: ReturnType<typeof readout> | null = null;
  let powerBadge: HTMLElement | null = null;
  let alphaRef: number = ALPHA_DEFAULT;

  /** 第一节第三幕用到的样本量：随幕内进度连续长大 */
  const nAt = (index: number, local: number): number => {
    if (index < 2) return N_FIXED;
    // 第三幕走完一遍 4 → 100，连续、单调
    return Math.round(4 + 96 * clamp01(local));
  };

  const drawA = (t: number): void => {
    const p = plotA;
    if (!p) return;
    const { index, local } = phaseOf(t, A_ENDS);

    const n = nAt(index, local);
    const lambda = EFFECT * Math.sqrt(n); // δ√n/σ
    const zc = criticalZ(alphaRef);
    const pw = power({ delta: EFFECT, sigma: SIGMA, alpha: alphaRef, n });

    // 幕 0：H₁ 从右边渐近地滑进来；后两幕停在 zc + λ
    const slide = index === 0 ? 1 - clamp01(local / 0.8) : 0;
    const muAlt = Math.max(zc + lambda, zc + 0.4) + slide * 3.2;

    p.setDomain(Z_DOMAIN, [0, DENS_MAX]);
    p.clear();
    p.axes({ xLabel: '样本均值（以标准误计）', yLabel: '密度', grid: true });

    const d0 = (z: number): number => normalPdf(z, 0, 1);
    const d1 = (z: number): number => normalPdf(z, muAlt, 1);

    /* 拒绝域：阈值右侧的整块底纹 */
    p.area(() => DENS_MAX, { from: zc, to: Z_DOMAIN[1], baseline: 0, fill: 'var(--bm-brand-a05)', steps: 2 });

    /* α：H₀ 右尾 */
    p.area(d0, { from: zc, to: 6, baseline: 0, fill: 'var(--bm-chart-area)', steps: 80 });

    /* $\beta$：H₁ 落在阈值左侧那块（暖色只用于「漏检」这个误差） */
    if (muAlt > Z_DOMAIN[0]) {
      const betaRight = Math.min(zc, muAlt);
      const betaLeft = Math.max(Z_DOMAIN[0], muAlt - 5.5);
      if (betaRight > betaLeft) {
        p.area(d1, { from: betaLeft, to: betaRight, baseline: 0, fill: 'var(--bm-chart-gap)', steps: 80 });
      }
      /* 功效：H₁ 越过阈值的那块 */
      const pwLeft = Math.max(zc, muAlt - 5.5);
      const pwRight = Math.min(Z_DOMAIN[1], muAlt + 5.5);
      if (pwRight > pwLeft) {
        p.area(d1, { from: pwLeft, to: pwRight, baseline: 0, fill: 'var(--bm-chart-fill)', steps: 80 });
      }
    }

    /* 曲线 */
    p.curve(d0, { from: -4.2, to: 4.2, color: 'var(--bm-chart-line)', width: 2.6, steps: 180 });
    if (muAlt + 5.5 > Z_DOMAIN[0]) {
      p.curve(d1, {
        from: Math.max(Z_DOMAIN[0], muAlt - 5.5),
        to: Math.min(Z_DOMAIN[1], muAlt + 5.5),
        color: 'var(--bm-accent)',
        width: 2.6,
        steps: 180,
      });
    }

    /* 阈值竖线 */
    p.segment([zc, 0], [zc, DENS_MAX * 0.96], { color: 'var(--bm-chart-divider)', width: 2, dash: '5 4' });
    p.textAt(p.sx(zc), p.sy(DENS_MAX * 0.96) - 8, `拒绝域 z≥${zc.toFixed(2)}`, { anchor: 'middle', size: 12 });

    /* 名称：H₀ 永远在原点上方，H₁ 跟着自己走 */
    p.textAt(p.sx(0), p.sy(DENS_MAX * 0.86), 'H₀', { anchor: 'middle', size: 14 });
    if (muAlt > Z_DOMAIN[0] + 0.3 && muAlt < Z_DOMAIN[1]) {
      p.textAt(p.sx(muAlt), p.sy(DENS_MAX * 0.86), 'H₁', { anchor: 'middle', size: 14 });
    }
    p.textAt(p.sx(Z_DOMAIN[1]) - 8, p.sy(0.08), `n = ${n}`, { anchor: 'end', size: 12 });

    if (readAlpha) readAlpha.set(alphaRef.toFixed(3));
    if (readBeta) readBeta.set(index === 0 ? '—' : (1 - pw).toFixed(3));
    if (readPower) readPower.set(index === 0 ? '—' : pw.toFixed(3));
    if (powerBadge) {
      powerBadge.textContent = pw >= TARGET_POWER ? '0.8 达标' : '低于常用目标 0.8';
      powerBadge.className = `kit-badge kit-badge--${pw >= TARGET_POWER ? 'accent' : 'warm'}`;
    }
  };

  /* ── 第二节：功效曲线与反解样本量 ─────────────────────── */

  let plotB: Plot | null = null;
  let deltaB = 0.5;
  let nB = 30;
  let lastB = 0;
  let readCurrent: ReturnType<typeof readout> | null = null;
  let readNeed: ReturnType<typeof readout> | null = null;
  let syncSliders: (() => void) | null = null;

  const drawB = (t: number): void => {
    const p = plotB;
    if (!p) return;
    lastB = t;
    const { index, local } = phaseOf(t, B_ENDS);
    const sweep = index === 0 ? N_DOMAIN[0] + (N_DOMAIN[1] - N_DOMAIN[0]) * clamp01(local) : N_DOMAIN[1];

    p.setDomain(N_DOMAIN, [0, 1.04]);
    p.clear();
    p.axes({ xLabel: '样本量 n', yLabel: '功效 1−β', grid: true });

    /* 0.8 目标线 */
    p.segment([N_DOMAIN[0], TARGET_POWER], [N_DOMAIN[1], TARGET_POWER], {
      color: 'var(--bm-chart-outline)',
      width: 1.6,
      dash: '5 5',
    });
    p.textAt(p.sx(N_DOMAIN[1]) - 6, p.sy(TARGET_POWER) - 8, '常用目标 0.8', { anchor: 'end', size: 12 });

    /* 功效曲线 */
    const steps = 160;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= steps; i += 1) {
      const n = N_DOMAIN[0] + ((N_DOMAIN[1] - N_DOMAIN[0]) * i) / steps;
      if (n > sweep + 1e-9) break;
      pts.push([n, power({ delta: deltaB, sigma: SIGMA, alpha: alphaRef, n })]);
    }
    if (pts.length >= 2) p.curve(pts, { color: 'var(--bm-chart-line)', width: 3 });

    /* 反解出来的「刚好够用」的 n：一条淡色竖线 + 顶点 */
    const need = requiredSampleSize(alphaRef, TARGET_POWER, deltaB);
    if (Number.isFinite(need) && need <= N_DOMAIN[1]) {
      p.segment([need, 0], [need, TARGET_POWER], { color: 'var(--bm-chart-outline)', width: 1.4, dash: '3 4' });
      p.dot(need, TARGET_POWER, { r: 4, fill: 'var(--bm-chart-outline)' });
    }

    /* 当前 n 的读数点 */
    const pw = power({ delta: deltaB, sigma: SIGMA, alpha: alphaRef, n: nB });
    p.segment([nB, 0], [nB, pw], { color: 'var(--bm-accent)', width: 1.6, opacity: 0.45, dash: '2 4' });
    p.dot(nB, pw, { r: 6, fill: 'var(--bm-chart-dot)' });

    if (readCurrent) readCurrent.set(`${pw.toFixed(3)}（n=${nB}）`);
    if (readNeed) readNeed.set(Number.isFinite(need) ? String(need) : '—');
  };

  return lesson(
    {
      title: '拒绝域与两种错误',
      intro: '先把样本均值画成一条正态曲线：右边那一小截尾巴，就是拒绝域。',
      seconds: [3.2, 4.4, 4.4],
      captions: [
        'H₀ 为真时，落在右尾的概率恰是 $\\alpha$。',
        'H₁ 滑进来：暖色那块是漏检 $\\beta$，实色那块才是功效。',
        '样本变大，H₁ 收窄贴向真值，暖色跟着缩水。',
      ],
      pauseAtSegments: [1, 2],
      columns: { count: 1, min: 250 },
      mountFigure(host) {
        plotA = new Plot(host, { width: 720, height: 470, xDomain: Z_DOMAIN, yDomain: [0, DENS_MAX] });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '功效',
          body: '真有差异时能查出来的概率，就是 $1-\\beta$。',
          formula: '1-\\beta=1-\\Phi(z_{1-\\alpha}-\\lambda)',
        });
        readAlpha = readout(host, { label: 'α：误拒 H₀' });
        readBeta = readout(host, { label: 'β：漏检' });
        readPower = readout(host, { label: '功效 1−β' });
        powerBadge = badge(host, 'warm');

        const alphaBtn = document.createElement('button');
        alphaBtn.type = 'button';
        alphaBtn.className = 'kit-toggle';
        alphaBtn.textContent = `α = ${alphaRef}`;
        alphaBtn.addEventListener('click', () => {
          const i = ALPHAS.indexOf(alphaRef as (typeof ALPHAS)[number]);
          alphaRef = ALPHAS[(i + 1) % ALPHAS.length];
          alphaBtn.textContent = `α = ${alphaRef}`;
          drawA(A_ENDS[1]);
          syncSliders?.();
          drawB(lastB);
        });
        host.append(alphaBtn);
        hint(host, '点 $\\alpha$ 按钮换显著性水平，看 $\\alpha$、$\\beta$、功效读数一起变。');
        drawA(A_ENDS[1]);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '把功效画成曲线',
      intro: '换一个坐标看同一件事：横轴样本量，纵轴功效。',
      seconds: [4.4, 4.0],
      captions: [
        '样本量越大功效越高，但不是线性的，先是慢慢爬、再陡然上去。',
        '想稳拿 0.8 的功效，就得把样本量加到它跨过那条虚线。',
      ],
      pauseAtSegments: [0, 1],
      columns: { count: 1, min: 250 },
      mountFigure(host) {
        plotB = new Plot(host, { width: 720, height: 470, xDomain: N_DOMAIN, yDomain: [0, 1.04] });
        drawB(0);
      },
      mountPanel(host) {
        const nSlider = slider(host, {
          label: '样本量 n', min: 2, max: 200, step: 1, value: nB,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            nB = value;
            drawB(lastB);
          },
        });
        const dSlider = slider(host, {
          label: '效应量 δ/σ', min: 0.1, max: 1.5, step: 0.05, value: deltaB,
          onInput(value) {
            deltaB = value;
            drawB(lastB);
          },
        });
        syncSliders = () => {
          nSlider.set(nB);
          dSlider.set(deltaB);
        };
        readCurrent = readout(host, { label: '当前功效' });
        readNeed = readout(host, { label: '达到 0.8 所需的 n' });
        hint(host, '拖 $\\delta$，看达到 0.8 所需 $n$ 怎么变（效应减半约涨四倍）。');
        drawB(B_ENDS[0]);
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
