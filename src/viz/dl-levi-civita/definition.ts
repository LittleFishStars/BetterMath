/**
 * Levi-Civita 联络
 *
 * 一句话：无挠 + 度量相容这两个条件加起来，恰好把 6 个 Christoffel 符号钉死；
 * 但它们钉住的是「坐标怎么转」，不是「空间弯不弯」。
 *
 * 全页用同一个例子：**平面上的极坐标**。度量是欧氏的（曲率 0），可 ∂θ 自己绕原点转，
 * 于是 Γ 不为零 —— 这是把「联络」和「曲率」分开看的最佳舞台。
 *
 * 第一节：∂θ 绕原点转，差商 = −r∂r ⇒ Γ^r_{θθ} = −r。
 * 第二节：6 个未知量、6 个方程：无挠 + 度量相容 ⇒ Koszul ⇒ 公式唯一。
 * 第三节：沿圆周平行移动一整圈，向量原样回来 —— 联络非零，和乐仍为 0。
 */
import { clamp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import {
  TAU,
  basisR,
  basisTh,
  christoffel,
  circleHolonomy,
  koszulTerms,
  toCart,
  transportAroundCircle,
} from './math';

const ONE_SECONDS = [3.2, 4.2, 3.8];
const ONE_TIMER = timing(ONE_SECONDS);
const ONE_ENDS = ONE_TIMER.ends;

const TWO_SECONDS = [3.4, 4.4, 4.2];
const TWO_TIMER = timing(TWO_SECONDS);
const TWO_ENDS = TWO_TIMER.ends;

const THREE_SECONDS = [3.4, 4.0, 3.6];
const THREE_TIMER = timing(THREE_SECONDS);
const THREE_ENDS = THREE_TIMER.ends;

const T_ONE_USER = ONE_ENDS[1] + 0.6 * (1 - ONE_ENDS[1]);
const T_THREE_USER = THREE_ENDS[1] + 0.5 * (1 - THREE_ENDS[1]);

const TH0 = 0.62;

/** 第二节的推导阶梯：一行一件事，逐行点亮 */
const LADDER = [
  ['① 无挠', 'Γ 关于两个下指标对称：6 个分量变 3 个自由'],
  ['② 度量相容', '∇g = 0：又把 3 个方程压上去'],
  ['③ Koszul', '二式相减，Γ 被 g 的导数算出来'],
  ['④ 唯一', '两套都满足？差 S 满足 ⟨S⟩ = −⟨S⟩'],
  ['⑤ 于是', 'S = 0：6 个方程，6 个未知量，解只有一个'],
] as const;

/** 把屏幕 y（向下）换成绘图纵坐标（向上） */
const LADDER_W = 720;
const LADDER_H = 440;
const up = (y: number): number => LADDER_H - y;

export function createViz() {
  /* ── 第一节 ─────────────────────────────────────────── */
  let plotOne: Plot | null = null;
  let lastOne = 0;
  let userR = 1.5;
  let gammaRead: ReturnType<typeof readout> | null = null;

  const drawOne = (t: number): void => {
    const plot = plotOne;
    if (!plot) return;
    lastOne = t;
    const { index, local } = phaseOf(t, ONE_ENDS);
    const r = index === 2 ? userR : 1.5;
    const appear = smoothstep(0.02, 0.3, local);

    plot.clear();

    // 极坐标网格
    for (let k = 1; k <= 4; k += 1) {
      const rad = k * 0.55;
      const pts = Array.from({ length: 97 }, (_, i) => toCart(rad, (i / 96) * TAU));
      plot.curve(pts, {
        color: 'var(--bm-chart-grid)',
        width: 1,
        opacity: 0.9 * appear,
        ...(k % 2 === 0 ? { dash: '4 5' } : {}),
      });
    }
    for (let k = 0; k < 12; k += 1) {
      const a = (k / 12) * TAU;
      plot.segment([0, 0], toCart(2.25, a), {
        color: 'var(--bm-chart-grid)',
        width: 1,
        opacity: 0.75 * appear,
      });
    }

    const p = toCart(r, TH0);
    const er = basisR(TH0);
    const et = basisTh(r, TH0);

    // ∂r（长 1）与 ∂θ（长 r）
    plot.arrow([0, 0], [er[0], er[1]], {
      color: 'var(--bm-chart-outline)',
      width: 1.6,
      opacity: appear,
    });
    plot.arrow([0, 0], p, {
      color: 'var(--bm-chart-outline)',
      width: 1.6,
      opacity: appear,
    });
    plot.dot(0, 0, { r: 3.5, fill: 'var(--bm-chart-dot)' });
    plot.dot(p[0], p[1], { r: 5, fill: 'var(--bm-chart-dot)' });

    plot.arrow(p, [p[0] + er[0], p[1] + er[1]], {
      color: 'var(--bm-accent)',
      width: 2.4,
      opacity: appear,
    });
    plot.text(p[0] + er[0] * 1.16, p[1] + er[1] * 1.16, '∂r', {
      size: 14,
      color: 'var(--bm-accent)',
    });

    if (index >= 1) {
      const grow = index === 1 ? smoothstep(0.05, 0.55, local) : 1;
      const th1 = TH0 + 0.46 * grow;
      const p2 = toCart(r, th1);
      const et2 = basisTh(r, th1);

      // ∂θ（长 r）在 P 与 P′
      plot.arrow(p, [p[0] + et[0], p[1] + et[1]], {
        color: 'var(--bm-chart-line)',
        width: 2.6,
      });
      plot.text(p[0] + et[0] * 1.04, p[1] + et[1] * 1.04, '∂θ', {
        size: 14,
        color: 'var(--bm-chart-line)',
      });
      plot.arrow(p2, [p2[0] + et2[0], p2[1] + et2[1]], {
        color: 'var(--bm-chart-outline)',
        width: 1.8,
        opacity: 0.9,
      });
      plot.dot(p2[0], p2[1], { r: 4, fill: 'var(--bm-chart-dot)', opacity: 0.9 });

      // 硬碰硬的差：从 ∂θ(P) 的尖到 ∂θ(P′) 的尖
      plot.segment([p[0] + et[0], p[1] + et[1]], [p2[0] + et2[0], p2[1] + et2[1]], {
        color: 'var(--bm-fg-a22)',
        width: 1.4,
        dash: '4 4',
        opacity: 0.95,
      });

      // 差商本身：−r ∂r（长度 r，指向原点）
      const arrowLen = r * 0.92;
      plot.arrow(p, [p[0] - er[0] * arrowLen, p[1] - er[1] * arrowLen], {
        color: 'var(--bm-accent)',
        width: 2.8,
      });
      plot.text(p[0] - er[0] * arrowLen * 1.18, p[1] - er[1] * arrowLen * 1.18 - 0.12, '−r ∂r', {
        size: 14,
        color: 'var(--bm-accent)',
      });
    }

    const g = christoffel(r);
    gammaRead?.set(`Γ^r_θθ = ${g.rThTh.toFixed(2)}`);
    plot.textAt(28, 34, `r = ${r.toFixed(2)}`, { size: 13, color: 'var(--bm-fg-muted)' });
    plot.textAt(28, 54, 'd∂θ/dθ = −r ∂r', { size: 12, color: 'var(--bm-fg-muted)' });
  };

  /* ── 第二节：推导阶梯 ───────────────────────────────── */
  let plotTwo: Plot | null = null;
  let countRead: ReturnType<typeof readout> | null = null;

  const drawTwo = (t: number): void => {
    const plot = plotTwo;
    if (!plot) return;
    const { index, local } = phaseOf(t, TWO_ENDS);

    /** 第几行已经出现 */
    const shown = index === 0 ? 1 + (local > 0.55 ? 1 : 0) : index === 1 ? 3 : LADDER.length;
    const focus = index === 0 ? (local > 0.55 ? 1 : 0) : index === 1 ? 2 : 4;

    plot.clear();
    const rowH = 62;
    const top = 42;

    for (let i = 0; i < LADDER.length; i += 1) {
      if (i >= shown) break;
      const y = top + i * rowH;
      const isFocus = i === focus;

      if (isFocus) {
        plot.rect(20, up(y + rowH - 10), LADDER_W - 40, rowH - 12, {
          fill: 'var(--bm-chart-area)',
          opacity: 0.9,
          rx: 12,
        });
      }
      plot.dot(46, up(y + 18), { r: 4.5, fill: isFocus ? 'var(--bm-accent)' : 'var(--bm-chart-outline)' });
      plot.textAt(64, y + 22, LADDER[i][0], {
        size: 16,
        weight: 600,
        color: isFocus ? 'var(--bm-fg-strong)' : 'var(--bm-fg-default)',
      });
      plot.textAt(64, y + 42, LADDER[i][1], {
        size: 13,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 第三行的数值代入：0 + 0 − 2r = −2r
    if (index >= 1) {
      const terms = koszulTerms(1.5);
      const y = top + 2 * rowH + 18;
      const k = index === 1 ? smoothstep(0.1, 0.8, local) : 1;
      plot.textAt(
        64,
        y + 44,
        `2⟨∇∂θ∂θ, ∂r⟩ = 0 + 0 − ${Math.abs(terms.zXy).toFixed(1)} = ${terms.twice.toFixed(1)}`,
        { size: 13, color: 'var(--bm-accent)' },
      );
      plot.segment([64, up(y + 56)], [64 + 300 * k, up(y + 56)], {
        color: 'var(--bm-accent)',
        width: 2,
        opacity: 0.55,
      });
      plot.textAt(64, y + 76, `⇒ ⟨∇∂θ∂θ, ∂r⟩ = ${terms.half.toFixed(1)} = −r`, {
        size: 13,
        color: 'var(--bm-fg-default)',
      });
    }

    countRead?.set(index === 0 ? '6 未知 / 3 方程' : index === 1 ? '6 未知 / 6 方程' : '解唯一');
  };

  /* ── 第三节：和乐为零 ───────────────────────────────── */
  let plotThree: Plot | null = null;
  let lastThree = 0;
  let userR3 = 1.5;
  let driftRead: ReturnType<typeof readout> | null = null;

  const drawThree = (t: number): void => {
    const plot = plotThree;
    if (!plot) return;
    lastThree = t;
    const { index, local } = phaseOf(t, THREE_ENDS);
    const r = index >= 1 ? userR3 : 1.5;

    const sweep = index === 0 ? clamp(local / 0.8, 0, 1) * TAU : TAU;
    const vs = transportAroundCircle(r, [0, 1 / r], 0, Math.max(sweep, 1e-3), 360);
    const last = vs[vs.length - 1];

    plot.clear();

    // 圆
    const circle = Array.from({ length: 145 }, (_, i) => toCart(r, (i / 144) * TAU));
    plot.curve(circle, { color: 'var(--bm-chart-outline)', width: 1.6, dash: '5 5', opacity: 0.9 });
    plot.dot(0, 0, { r: 3.5, fill: 'var(--bm-chart-dot)' });

    // 已走过的弧
    if (sweep > 0.02) {
      const arc = Array.from({ length: 97 }, (_, i) => toCart(r, (i / 96) * sweep));
      plot.curve(arc, { color: 'var(--bm-chart-line)', width: 2.6 });
    }

    // 向量：c = a·∂r + b·∂θ
    const drawVec = (
      theta: number,
      a: number,
      b: number,
      color: string,
      width: number,
      opacity: number,
      dash?: string,
    ): void => {
      const er = basisR(theta);
      const et = basisTh(r, theta);
      const p = toCart(r, theta);
      const dirX = a * er[0] + b * et[0];
      const dirY = a * er[1] + b * et[1];
      const len = Math.hypot(dirX, dirY) || 1;
      const k = 0.72 / len;
      plot.arrow([p[0], p[1]], [p[0] + dirX * k, p[1] + dirY * k], {
        color,
        width,
        opacity,
        ...(dash ? { dash } : {}),
      });
    };

    drawVec(0, 0, 1 / r, 'var(--bm-fg-muted)', 1.6, 0.75, '4 4');
    if (sweep > 0.02) drawVec(sweep, last[0], last[1], 'var(--bm-accent)', 2.8, 1);

    // 沿途淡淡的副本
    for (let k = 1; k <= 8; k += 1) {
      const th = (k * TAU) / 8;
      if (th > sweep) break;
      const i = Math.round((th / sweep) * (vs.length - 1));
      drawVec(th, vs[i][0], vs[i][1], 'var(--bm-accent)', 1.3, 0.3);
    }

    driftRead?.set(Math.abs(circleHolonomy(r)).toFixed(3));
    plot.textAt(28, 34, `r = ${r.toFixed(2)}`, { size: 13, color: 'var(--bm-fg-muted)' });
  };

  return lesson(
    {
      title: '动静最大的一对符号',
      intro: '平面上换成极坐标，度量的记号变了 —— 联络立刻不为零，可空间一点都不弯。',
      seconds: ONE_SECONDS,
      captions: [
        '极坐标里 $\\partial_\\theta$ 的长度是 $r$，方向还绕原点转：它不是常向量场。',
        '沿 $\\theta$ 挪一点，$\\partial_\\theta$ 的差商是 $-r\\,\\partial_r$ —— 这就是 $\\Gamma^r_{\\theta\\theta}=-r$。',
        '$r$ 越大转得越狠。可平面是平的：联络非零，不等于空间弯。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotOne = new Plot(host, {
          width: 720,
          height: 440,
          xDomain: [-2.5, 2.6],
          yDomain: [-2.3, 2.3],
          equal: true,
          padding: [20, 24, 28, 28],
        });
        drawOne(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '度量与符号',
          body: '极坐标的度量是 $g_{rr}=1$、$g_{\\theta\\theta}=r^2$；非零的 Christoffel 符号只有两个。',
          formula: 'ds^{2}=dr^{2}+r^{2}d\\theta^{2},\\qquad \\Gamma^{r}_{\\theta\\theta}=-r,\\ \\Gamma^{\\theta}_{r\\theta}=\\tfrac{1}{r}',
        });
        gammaRead = readout(host, { label: 'Γ^r_θθ', value: '—', hint: '= −r，随滑杆变' });
        slider(host, {
          label: '半径 r',
          min: 0.6,
          max: 2.2,
          step: 0.01,
          value: userR,
          format: (v) => v.toFixed(2),
          onInput(value) {
            userR = value;
            if (ctx.progress < T_ONE_USER) ctx.setProgress(T_ONE_USER);
            drawOne(lastOne);
          },
        });
        hint(host, '把 $r$ 拖到 $0.6$：转得慢了，可 $\\Gamma$ 永远不会变成 0 —— 除非把直角坐标请回来。');
        drawOne(0);
      },
      update(t) {
        drawOne(t);
      },
    },
    {
      title: '两个条件怎么把它钉死',
      intro: '6 个未知量，6 个方程：无挠 3 个、度量相容 3 个，正好解出来。',
      seconds: TWO_SECONDS,
      captions: [
        '无挠让 $\\Gamma$ 关于两个下指标对称，6 个未知量只剩 3 个。',
        '度量相容再给 3 个方程；两式相减就是 Koszul 公式，$\\Gamma$ 直接被算出来。',
        '换一套也满足条件的联络？差值的自伴性逼它满足 $a=-a$，只能为零。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotTwo = new Plot(host, {
          width: LADDER_W,
          height: LADDER_H,
          xDomain: [0, LADDER_W],
          yDomain: [0, LADDER_H],
          padding: [0, 0, 0, 0],
        });
        drawTwo(0);
      },
      mountPanel(host) {
        card(host, {
          title: '无挠 + 度量相容',
          body: '两条要求写成坐标式，就是右边这两行；它们对 $\\Gamma$ 是线性的。',
          formula: '\\Gamma^{k}_{ij}=\\Gamma^{k}_{ji},\\qquad \\partial_{k}g_{ij}=\\Gamma^{l}_{ki}g_{lj}+\\Gamma^{l}_{kj}g_{il}',
        });
        card(host, {
          title: 'Koszul 公式',
          body: '不需要先猜 $\\Gamma$：内积 $\\langle\\nabla_XY,Z\\rangle$ 直接由度量算出来，这就是唯一性。',
          formula: '\\Gamma^{k}_{ij}=\\tfrac{1}{2}g^{kl}\\bigl(\\partial_{i}g_{jl}+\\partial_{j}g_{il}-\\partial_{l}g_{ij}\\bigr)',
        });
        countRead = readout(host, { label: '未知量 / 方程', value: '—', hint: '恰好配平' });
        hint(host, '「无挠」管的是对称，「度量相容」管的是长度；两个方向互补，所以解只有一个。');
        drawTwo(0);
      },
      update(t) {
        drawTwo(t);
      },
    },
    {
      title: '联络非零，和乐为零',
      intro: '沿圆周平行移动一整圈：向量原样回来。联络一直在动，曲率却始终是零。',
      seconds: THREE_SECONDS,
      captions: [
        '沿这个圆搬一圈，向量回到起点时和出发时一模一样。',
        '换个半径也一样：偏差始终是 $0.000$ —— 平面没有曲率。',
        '所以 $\\Gamma\\neq0$ 只说明坐标在转；弯曲要看绕一圈有没有偏差。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotThree = new Plot(host, {
          width: 720,
          height: 440,
          xDomain: [-2.6, 2.6],
          yDomain: [-2.4, 2.4],
          equal: true,
          padding: [20, 24, 28, 28],
        });
        drawThree(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '两种「转」要分清',
          body: '$\\Gamma$ 记的是坐标基怎么转，$\\oint\\omega$ 记的是向量绕一圈差多少。平面上前者不为零，后者恒为零。',
          formula: '\\mathrm{curv}=0\\ \\Longleftrightarrow\\ \\oint\\omega^{1}_{\\,2}=0',
        });
        driftRead = readout(host, { label: '回到原点的偏差', value: '—', hint: '任何 r 都是 0' });
        slider(host, {
          label: '圆圈半径 r',
          min: 0.5,
          max: 2.3,
          step: 0.01,
          value: userR3,
          format: (v) => v.toFixed(2),
          onInput(value) {
            userR3 = value;
            if (ctx.progress < T_THREE_USER) ctx.setProgress(T_THREE_USER);
            drawThree(lastThree);
          },
        });
        hint(host, '球面上同样的试验会差出一个和乐角；平面上不会 —— 这就是曲率。');
        drawThree(0);
      },
      update(t) {
        drawThree(t);
      },
    },
  );
}
