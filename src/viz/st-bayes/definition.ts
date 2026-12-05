/**
 * Bayes 估计与后验 —— 可视化
 *
 * 一句话：后验 ∝ 先验 × 似然；Beta 先验配上二项似然时，后验还是 Beta，
 * 参数就是把观测直接加进先验 —— $\alpha=\alpha_0+k$，$\beta=\beta_0+n-k$。
 *
 * 第一节（三幕）：先验、似然、后验三张图分开看，再叠到一张上；
 * 第二节（无时间轴）：拖样本量 n 与成功数 k，看后验怎么被数据「推走」。
 */
import { clamp01, phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { badge, card, hint, readout, slider } from '../kit/panel';
import {
  betaMean,
  betaPdf,
  betaVariance,
  binomialSe,
  likelihood,
  likelihoodScale,
  posterior,
  type BetaParams,
} from './math';

const PRIOR: BetaParams = { alpha: 2, beta: 2 };

/** 观测：12 次里 9 次成功 */
const N_OBS = 12;
const K_OBS = 9;

const TIMER = timing([3.0, 4.6, 4.0]);
const ENDS = TIMER.ends;

/** θ 的取值范围与纵向上限 */
const T_DOMAIN: readonly [number, number] = [0, 1];
const Y_MAX = 5.2;

/** 曲线采样点（固定，避免每帧重算抖动） */
const THETAS: readonly number[] = Array.from({ length: 121 }, (_, i) => i / 120);

const num = (v: number, d = 3): string => v.toFixed(d).replace('-', '−');

export function createViz() {
  /* ── 第一节：三张图 ─────────────────────────────────── */

  let plotA: Plot | null = null;
  let readPrior: ReturnType<typeof readout> | null = null;
  let readPost: ReturnType<typeof readout> | null = null;
  let readMean: ReturnType<typeof readout> | null = null;
  let badgeA: HTMLElement | null = null;

  const drawA = (t: number): void => {
    const p = plotA;
    if (!p) return;
    const { index, local } = phaseOf(t, ENDS);

    const post = posterior(PRIOR, N_OBS, K_OBS);
    const scale = likelihoodScale(PRIOR, N_OBS, K_OBS);
    // 幕 1：似然从左往右扫出来；幕 2：后验从先验「长」成最终形状
    const sweep = index < 1 ? 0 : index === 1 ? clamp01(local * 1.4) : 1;
    const mix = index < 2 ? 0 : clamp01(local);

    p.setDomain(T_DOMAIN, [0, Y_MAX]);
    p.clear();
    p.axes({ xLabel: 'θ', yLabel: '密度', grid: true });

    const priorPts = THETAS.map((th) => [th, betaPdf(th, PRIOR)] as [number, number]);
    const likePts = THETAS.map(
      (th) => [th, likelihood(th, N_OBS, K_OBS) * scale] as [number, number],
    );

    /* 先验：幕 0 的主角，之后淡下去当背景 */
    const priorOpacity = index === 0 ? 1 : 0.42;
    p.area(priorPts, { baseline: 0, fill: 'var(--bm-chart-area)', opacity: priorOpacity * 0.8 });
    p.curve(priorPts, { color: 'var(--bm-chart-outline)', width: 2.2, dash: '6 4', opacity: priorOpacity });
    p.textAt(p.sx(0.5), p.sy(betaPdf(0.5, PRIOR)) - 10, '先验 Beta(2,2)', {
      anchor: 'middle',
      size: 12,
    });

    /* 似然：从观测频率向两侧铺开 */
    if (index >= 1) {
      const shown = likePts.filter(([th]) => Math.abs(th - K_OBS / N_OBS) <= sweep * 0.6 + 0.02);
      if (shown.length > 1) {
        p.area(shown, { baseline: 0, fill: 'var(--bm-brand-a08)' });
        p.curve(shown, { color: 'var(--bm-chart-line)', width: 2.4 });
      }
      p.textAt(p.sx(K_OBS / N_OBS), p.sy(scale * 0.92), '似然', { anchor: 'middle', size: 12 });
    }

    /* 后验：幕 2 从先验插值到最终参数 */
    if (index >= 2) {
      const shaped: BetaParams = {
        alpha: PRIOR.alpha + (post.alpha - PRIOR.alpha) * mix,
        beta: PRIOR.beta + (post.beta - PRIOR.beta) * mix,
      };
      const pts = THETAS.map((th) => [th, betaPdf(th, shaped)] as [number, number]);
      p.area(pts, { baseline: 0, fill: 'var(--bm-chart-fill)', opacity: 0.55 });
      p.curve(pts, { color: 'var(--bm-accent)', width: 3 });
      p.textAt(p.sx(betaMean(shaped)), p.sy(betaPdf(betaMean(shaped), shaped)) - 12, '后验', {
        anchor: 'middle',
        size: 14,
      });
    }

    /* 观测频率：一根竖线，提醒「后验不是它，但被它拉过去」 */
    if (index >= 1) {
      p.segment([K_OBS / N_OBS, 0], [K_OBS / N_OBS, Y_MAX * 0.94], {
        color: 'var(--bm-chart-divider)',
        width: 1.4,
        dash: '4 4',
        opacity: 0.8,
      });
    }

    if (readPrior) readPrior.set(`Beta(${PRIOR.alpha}, ${PRIOR.beta})，均值 ${num(betaMean(PRIOR), 2)}`);
    if (readPost) {
      readPost.set(index < 2 ? '—' : `Beta(${post.alpha}, ${post.beta})`);
    }
    if (readMean) {
      readMean.set(index < 2 ? '—' : num(betaMean(post), 3));
    }
    if (badgeA) {
      const sd = Math.sqrt(betaVariance(index < 2 ? PRIOR : post));
      badgeA.textContent = `后验标准差 ${num(sd, 3)}`;
      badgeA.className = 'kit-badge kit-badge--accent';
    }
  };

  /* ── 第二节：拖 n 与 k ───────────────────────────────── */

  let plotB: Plot | null = null;
  let nB = N_OBS;
  let kB = K_OBS;
  let readPostB: ReturnType<typeof readout> | null = null;
  let readMeanB: ReturnType<typeof readout> | null = null;
  let readShare: ReturnType<typeof readout> | null = null;
  let badgeB: HTMLElement | null = null;
  let syncK: (() => void) | null = null;

  const drawB = (): void => {
    const p = plotB;
    if (!p) return;
    const post = posterior(PRIOR, nB, kB);

    p.setDomain(T_DOMAIN, [0, Y_MAX]);
    p.clear();
    p.axes({ xLabel: 'θ', yLabel: '密度', grid: true });

    /* 先验 */
    const priorPts = THETAS.map((th) => [th, betaPdf(th, PRIOR)] as [number, number]);
    p.area(priorPts, { baseline: 0, fill: 'var(--bm-chart-area)', opacity: 0.7 });
    p.curve(priorPts, { color: 'var(--bm-chart-outline)', width: 2, dash: '6 4' });
    p.textAt(p.sx(0.5), p.sy(betaPdf(0.5, PRIOR)) - 10, '先验', { anchor: 'middle', size: 12 });

    /* 似然（缩放后与先验同高） */
    if (nB > 0) {
      const scale = likelihoodScale(PRIOR, nB, kB);
      const likePts = THETAS.map((th) => [th, likelihood(th, nB, kB) * scale] as [number, number]);
      p.area(likePts, { baseline: 0, fill: 'var(--bm-brand-a08)' });
      p.curve(likePts, { color: 'var(--bm-chart-line)', width: 2 });
      // 观测频率与标准误
      const f = kB / nB;
      const se = binomialSe(nB, kB);
      p.segment([f, 0], [f, Y_MAX * 0.9], { color: 'var(--bm-chart-divider)', width: 1.4, dash: '4 4' });
      p.segment([Math.max(0, f - se), Y_MAX * 0.9], [Math.min(1, f + se), Y_MAX * 0.9], {
        color: 'var(--bm-chart-divider)',
        width: 2.4,
      });
    }

    /* 后验 */
    const postPts = THETAS.map((th) => [th, betaPdf(th, post)] as [number, number]);
    p.area(postPts, { baseline: 0, fill: 'var(--bm-chart-fill)', opacity: 0.5 });
    p.curve(postPts, { color: 'var(--bm-accent)', width: 3 });
    const m = betaMean(post);
    p.dot(m, betaPdf(m, post), { r: 5, fill: 'var(--bm-chart-dot)' });
    p.textAt(p.sx(m), p.sy(betaPdf(m, post)) - 12, '后验', { anchor: 'middle', size: 14 });

    if (readPostB) readPostB.set(`Beta(${post.alpha}, ${post.beta})`);
    if (readMeanB) readMeanB.set(num(m, 3));
    if (readShare) {
      const w = (PRIOR.alpha + PRIOR.beta) / (PRIOR.alpha + PRIOR.beta + nB);
      readShare.set(`${num(w * 100, 0)}%`);
    }
    if (badgeB) {
      const pull = Math.abs(m - betaMean(PRIOR));
      badgeB.textContent = pull < 0.05 ? '数据还没把先验拉走' : '后验被数据拉向频率';
      badgeB.className = `kit-badge kit-badge--${pull < 0.05 ? 'warm' : 'accent'}`;
    }
  };

  return lesson(
    {
      title: '先验、似然、后验',
      intro: '参数 θ 未知，先给它一个看法；看到数据后，把这个看法修正一次。',
      seconds: [3.0, 4.6, 4.0],
      captions: [
        '先验 $\mathrm{Beta}(2,2)$：偏向 0.5，但很宽。',
        '似然只看数据：12 次里成功 9 次，峰在 0.75 附近。',
        '两者相乘再归一化，后验仍是 Beta，均值被拉向 0.75。',
      ],
      pauseAtSegments: [1, 2],
      columns: { count: 1, min: 250 },
      mountFigure(host) {
        plotA = new Plot(host, { width: 720, height: 470, xDomain: T_DOMAIN, yDomain: [0, Y_MAX] });
        drawA(0);
      },
      mountPanel(host) {
        card(host, {
          title: '共轭',
          body: 'Beta 先验配二项似然，后验还是 Beta，参数直接相加。',
          formula: '\\alpha=\\alpha_0+k,\\quad \\beta=\\beta_0+n-k',
        });
        readPrior = readout(host, { label: '先验' });
        readPost = readout(host, { label: '后验' });
        readMean = readout(host, { label: '后验均值' });
        badgeA = badge(host, 'accent');
        hint(host, '后验 $\\propto$ 先验 $\\times$ 似然；分母只负责归一化。');
        drawA(ENDS[1]);
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '数据把后验推到哪',
      intro: '拖样本量与成功次数：先验的份量会被数据一点点稀释。',
      seconds: [],
      captions: ['先验相当于 4 次虚拟观测；n 越大，它在后验里的份量越小。'],
      columns: { count: 1, min: 250 },
      mountFigure(host) {
        plotB = new Plot(host, { width: 720, height: 470, xDomain: T_DOMAIN, yDomain: [0, Y_MAX] });
        drawB();
      },
      mountPanel(host) {
        slider(host, {
          label: '样本量 n', min: 0, max: 60, step: 1, value: nB,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            nB = value;
            if (kB > nB) {
              kB = nB;
              syncK?.();
            }
            drawB();
          },
        });
        const kSlider = slider(host, {
          label: '成功次数 k', min: 0, max: nB, step: 1, value: kB,
          format: (v) => String(Math.round(v)),
          onInput(value) {
            kB = value;
            drawB();
          },
        });
        syncK = () => {
          kSlider.input.max = String(Math.max(0, nB));
          kSlider.set(kB);
        };
        readPostB = readout(host, { label: '后验' });
        readMeanB = readout(host, { label: '后验均值' });
        readShare = readout(host, { label: '先验在后验里的权重' });
        badgeB = badge(host, 'warm');
        hint(host, 'k 不能超过 n；把 n 调小会自动压低 k。');
        drawB();
      },
      update() {
        // 无时间轴：只靠滑杆重绘
      },
    },
  );
}
