/**
 * 测地法坐标与指数映射
 *
 * 一句话：把切平面平铺上去 —— 沿每条射线按弧长量出去，就得到指数映射；用这套
 * 「直角坐标」当坐标，原点处 Christoffel 符号必然为零，而曲率退到二阶才现身。
 *
 * 第一节：切平面的射线 → 球面上的大圆；同心圆 → 纬圈。ρ = π 时整圈射线压到南极。
 * 第二节：把切平面的直角网格整体铺到球面上：原点处严丝合缝，往外就开始歪。
 * 第三节：歪多少？同一半径的测地圆比平面圆短 πρ³/3 —— 曲率就藏在这个二阶项里。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { PALETTE } from '../kit/tokens';
import { Scene3D } from '../kit/three';
import {
  TAU,
  expCircle,
  expLineX,
  expLineY,
  expRay,
  flatCircle,
  geodesicCircle,
  metricDefect,
  normalMetric,
  planeDisc,
  planeLineX,
  planeLineY,
  planePoint,
  planeRay,
  planeRing,
  spherePoint,
  type V3,
} from './math';

const ONE_SECONDS = [3.2, 4.4, 4.2];
const ONE_TIMER = timing(ONE_SECONDS);
const ONE_ENDS = ONE_TIMER.ends;

const TWO_SECONDS = [3.4, 4.4, 3.8];
const TWO_TIMER = timing(TWO_SECONDS);
const TWO_ENDS = TWO_TIMER.ends;

const THREE_SECONDS = [3.6, 4.4, 4.0];
const THREE_TIMER = timing(THREE_SECONDS);
const THREE_ENDS = THREE_TIMER.ends;

const T_ONE_USER = ONE_ENDS[1] + 0.7 * (1 - ONE_ENDS[1]);
const T_TWO_USER = TWO_ENDS[1] + 0.7 * (1 - TWO_ENDS[1]);
const T_THREE_USER = THREE_ENDS[1] + 0.6 * (1 - THREE_ENDS[1]);

/** 切平面圆盘的半径：比球面略大，方便看清它在球外 */
const DISC = 1.16;
/** 展开的射线族角度 */
const RAYS = [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4, Math.PI, (5 * Math.PI) / 4, (3 * Math.PI) / 2, (7 * Math.PI) / 4];

function paintSphere(scene: Scene3D): void {
  scene.surface((u, v) => spherePoint(v, u), {
    u: [0, TAU],
    v: [0, Math.PI],
    res: [36, 18],
    fill: PALETTE.accent,
    alpha: 0.07,
    wire: PALETTE.accentSoft,
    wireAlpha: 0.1,
  });
}

/** 贴在北极处的那张切平面 */
function paintPlane(scene: Scene3D, alpha = 1): void {
  scene.polygon(planeDisc(DISC), {
    fill: PALETTE.accent,
    alpha: 0.06 * alpha,
    outline: PALETTE.accentSoft,
    outlineDash: '5 5',
    outlineAlpha: 0.55 * alpha,
  });
}

export function createViz() {
  /* ── 第一节：卷 ─────────────────────────────────────── */
  let sceneOne: Scene3D | null = null;
  let lastOne = 0;
  let userRho = 0.9;
  let rhoRead: ReturnType<typeof readout> | null = null;

  const drawOne = (t: number): void => {
    const scene = sceneOne;
    if (!scene) return;
    lastOne = t;
    const { index, local } = phaseOf(t, ONE_ENDS);

    scene.begin();
    paintSphere(scene);
    paintPlane(scene);

    // 平面上的两条坐标轴（它们就是法坐标的 x¹、x² 方向）
    const axisFade = smoothstep(0.02, 0.4, local);
    scene.curve(planeRay(0, DISC * 0.92, 24), {
      color: PALETTE.accentSoft,
      width: 1.2,
      opacity: 0.7 * axisFade,
    });
    scene.curve(planeRay(Math.PI / 2, DISC * 0.92, 24), {
      color: PALETTE.accentSoft,
      width: 1.2,
      opacity: 0.7 * axisFade,
    });
    scene.label(planePoint(DISC * 0.95, 0), 'x¹', { color: PALETTE.muted, size: 12 });
    scene.label(planePoint(DISC * 0.95, Math.PI / 2), 'x²', { color: PALETTE.muted, size: 12 });
    scene.point([0, 0, 1], { color: PALETTE.strong, radius: 4 });
    scene.label([0, 0, 1], 'p', { color: PALETTE.strong, size: 12 });

    if (index === 1) {
      // 一整族射线同时长出，球面上对应的大圆弧跟着长
      const reach = smoothstep(0.06, 0.9, local) * DISC * 0.94;
      for (const a of RAYS) {
        scene.curve(planeRay(a, Math.max(reach, 0.001), 20), {
          color: PALETTE.accent,
          width: 1.6,
          opacity: 0.85,
        });
        scene.curve(expRay(a, Math.max(reach, 0.001), 26), {
          color: PALETTE.line,
          width: 2.2,
          opacity: 0.95,
        });
      }
    }

    if (index === 2) {
      const rho = userRho;
      const alpha = 0.62;
      const grow = smoothstep(0.02, 0.35, local);
      const rr = rho * grow;

      // 平面上的射线与球面上的大圆弧
      scene.curve(planeRay(alpha, Math.max(rr, 0.001), 24), {
        color: PALETTE.accent,
        width: 2.2,
        opacity: 0.9,
      });
      scene.curve(expRay(alpha, Math.max(rr, 0.001), 30), {
        color: PALETTE.line,
        width: 2.6,
        opacity: 0.95,
      });

      // 平面上的同心圆与球面上的测地圆
      scene.curve(planeRing(rr, 72), {
        color: PALETTE.accentSoft,
        width: 1.4,
        opacity: 0.55,
        dash: '5 4',
      });
      scene.curve(expCircle(rr, 72), {
        color: PALETTE.accentSoft,
        width: 1.2,
        opacity: 0.42,
        dash: '5 4',
      });

      // 平面上的点与它的像
      const pl = planePoint(rr, alpha);
      const im = spherePoint(rr, alpha);
      scene.point(pl, { color: PALETTE.accent, radius: 4.2 });
      scene.label(pl, 'exp⁻¹', { color: PALETTE.accent, size: 11 });
      scene.point(im, { color: PALETTE.strong, radius: 4.2 });
      scene.label(im, 'q', { color: PALETTE.strong, size: 12 });
      // 把两点连起来，看得出「垂下去」
      scene.curve([pl, im], { color: PALETTE.muted, width: 1, opacity: 0.4, dash: '3 4' });

      rhoRead?.set(`${rho.toFixed(2)}（余纬也是 ${rho.toFixed(2)}）`);
    }

    scene.end();
  };

  /* ── 第二节：法坐标网格 ─────────────────────────────── */
  let sceneTwo: Scene3D | null = null;
  let lastTwo = 0;
  let userGrid = 1.0;
  let gramRead: ReturnType<typeof readout> | null = null;
  let defectRead: ReturnType<typeof readout> | null = null;

  const drawTwo = (t: number): void => {
    const scene = sceneTwo;
    if (!scene) return;
    lastTwo = t;
    const { index, local } = phaseOf(t, TWO_ENDS);

    const grid =
      index === 0 ? smoothstep(0.1, 0.75, local) * 0.75 : index === 1 ? 0.75 + smoothstep(0.05, 0.95, local) * 0.45 : userGrid;

    scene.begin();
    paintSphere(scene);
    paintPlane(scene);

    const L = Math.max(grid, 0.05);
    const marks = [-1, -2 / 3, -1 / 3, 1 / 3, 2 / 3, 1];

    for (const m of marks) {
      const a = m * L;
      // 平面上的直线
      scene.curve(planeLineX(a, -L, L, 20), {
        color: PALETTE.accent,
        width: 1.2,
        opacity: 0.6,
      });
      scene.curve(planeLineY(a, -L, L, 20), {
        color: PALETTE.accent,
        width: 1.2,
        opacity: 0.6,
      });
      // 球面上的像
      scene.curve(expLineX(a, -L, L, 40), {
        color: PALETTE.line,
        width: 1.6,
        opacity: 0.9,
      });
      scene.curve(expLineY(a, -L, L, 40), {
        color: PALETTE.line,
        width: 1.6,
        opacity: 0.9,
      });
    }

    // 原点：两个网格在这里严丝合缝
    scene.point([0, 0, 1], { color: PALETTE.strong, radius: 4 });
    scene.label([0, 0, 1], 'p', { color: PALETTE.strong, size: 12 });

    // 取 (L, 0) 这一点，比较它与平面上的差别
    const g = normalMetric(L);
    gramRead?.set(g.toFixed(3));
    defectRead?.set(metricDefect(L).toFixed(3));

    scene.end();
  };

  /* ── 第三节：二阶偏差 ───────────────────────────────── */
  let sceneThree: Scene3D | null = null;
  let lastThree = 0;
  let userR3 = 1.0;
  let geodesicRead: ReturnType<typeof readout> | null = null;
  let gapRead: ReturnType<typeof readout> | null = null;

  const drawThree = (t: number): void => {
    const scene = sceneThree;
    if (!scene) return;
    lastThree = t;
    const { index, local } = phaseOf(t, THREE_ENDS);

    scene.begin();
    paintSphere(scene);
    paintPlane(scene);

    if (index <= 1) {
      const rho = index === 0 ? 0.45 + smoothstep(0.05, 0.9, local) * 0.85 : userR3;
      // 平面上的圆与球面上的测地圆，同一个半径
      scene.curve(planeRing(rho, 90), {
        color: PALETTE.accent,
        width: 2.2,
        opacity: 0.9,
      });
      scene.curve(expCircle(rho, 90), {
        color: PALETTE.line,
        width: 2.4,
        opacity: 0.95,
      });
      // 一条半径把两者对上
      scene.curve(planeRay(0, rho, 24), {
        color: PALETTE.accentSoft,
        width: 1.2,
        opacity: 0.6,
        dash: '4 4',
      });
      scene.curve(expRay(0, rho, 30), {
        color: PALETTE.accentSoft,
        width: 1.2,
        opacity: 0.6,
        dash: '4 4',
      });
      scene.point(planePoint(rho, 0), { color: PALETTE.accent, radius: 4 });
      scene.point(spherePoint(rho, 0), { color: PALETTE.strong, radius: 4 });

      geodesicRead?.set(`${geodesicCircle(rho).toFixed(2)} / ${flatCircle(rho).toFixed(2)}`);
      gapRead?.set((flatCircle(rho) - geodesicCircle(rho)).toFixed(3));
    } else {
      // exp 在 ρ = π 处退化：沿同一条经线走 ρ，ρ = π 时到南极，再走就折回来
      const rho = userR3;
      const south: V3 = [0, 0, -1];
      const bigCircle = Array.from({ length: 145 }, (_, i) => spherePoint((TAU * i) / 144, 0));
      scene.curve(bigCircle, {
        color: PALETTE.accentSoft,
        width: 1.2,
        opacity: 0.55,
        dash: '5 5',
      });
      // 走过的弧：从北极沿这条大圆量出 ρ
      scene.curve(expRay(0, Math.max(rho, 0.001), 72), {
        color: PALETTE.line,
        width: 2.6,
        opacity: 0.95,
      });
      scene.curve(planeRay(0, Math.min(rho, DISC * 0.94), 24), {
        color: PALETTE.accent,
        width: 1.6,
        opacity: 0.7,
      });
      scene.point(south, { color: PALETTE.muted, radius: 3.6 });
      scene.label(south, 'ρ = π', { color: PALETTE.muted, size: 11 });
      scene.point(spherePoint(rho, 0), { color: PALETTE.strong, radius: 4.4 });
      scene.label([0, 0, 1], 'p', { color: PALETTE.strong, size: 12 });

      const near = Math.min(rho % TAU, TAU - (rho % TAU));
      geodesicRead?.set(`ρ = ${rho.toFixed(2)}`);
      gapRead?.set(`${near.toFixed(2)}（实际距离）`);
    }

    scene.end();
  };

  return lesson(
    {
      title: '把切平面卷上去',
      intro: '切平面是平的，球面是弯的；指数映射负责把前者按弧长铺到后者上。',
      seconds: ONE_SECONDS,
      captions: [
        '在 $p$ 点铺一张切平面，它就是这一点的「法坐标」图纸。',
        '图纸上的每条射线按弧长量出去，落到球面上就是一条大圆弧 —— 测地线。',
        '同心圆落到球面上成了纬圈；$\\rho=\\pi$ 时整圈射线全挤到南极。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        sceneOne = new Scene3D(host, { yaw: -0.7, pitch: 0.46, label: '切平面与球面之间的指数映射' });
        sceneOne.onChange = () => drawOne(lastOne);
        drawOne(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '指数映射',
          body: '从 $p$ 点出发、初速为 $v$ 的测地线走 1 秒落到的点，就是 $\\exp_p(v)$。',
          formula: '\\exp_p:T_pM\\to M,\\qquad \\exp_p(\\rho\\,v)=\\gamma_v(\\rho)',
        });
        rhoRead = readout(host, { label: '平面距离 ρ', value: '—', hint: '球面上的弧长也是它' });
        slider(host, {
          label: '切平面上走出去多远 ρ',
          min: 0.02,
          max: Math.PI,
          step: 0.01,
          value: userRho,
          format: (v) => v.toFixed(2),
          onInput(value) {
            userRho = value;
            if (ctx.progress < T_ONE_USER) ctx.setProgress(T_ONE_USER);
            drawOne(lastOne);
          },
        });
        hint(host, '拖到 $\\pi$ 试试：不管往哪个方向走 $\\pi$，落到球面上的都是同一个点。');
        drawOne(0);
      },
      update(t) {
        drawOne(t);
      },
    },
    {
      title: '法坐标：格子被弯了',
      intro: '把切平面的直角网格整体铺上去：原点处严丝合缝，往外就慢慢歪。',
      seconds: TWO_SECONDS,
      captions: [
        '图纸上的直角格子，一格一格落到球面上。',
        '格子越铺越大，球面上的线开始往里收 —— 可原点附近还看不出差别。',
        '$p$ 点处两套格子一阶一致，所以法坐标下 $\\Gamma^{k}_{ij}(p)=0$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        sceneTwo = new Scene3D(host, { yaw: -0.62, pitch: 0.62, label: '法坐标网格铺到球面上' });
        sceneTwo.onChange = () => drawTwo(lastTwo);
        drawTwo(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '法坐标下 Γ 为零',
          body: '测地线在法坐标里就是过原点的直线，于是 $\\ddot x^k=0$ 对每条射线都成立，$\\Gamma$ 在 $p$ 处只能全为零。',
          formula: '\\Gamma^{k}_{ij}(p)=0,\\qquad g_{ij}(p)=\\delta_{ij}',
        });
        gramRead = readout(host, { label: 'g_yy 在 (ρ, 0)', value: '—', hint: '精确值 (sinρ/ρ)²' });
        defectRead = readout(host, { label: '偏差领头项 ρ²/3', value: '—', hint: '曲率的二阶项' });
        slider(host, {
          label: '格子半径 ρ',
          min: 0.25,
          max: 1.15,
          step: 0.01,
          value: userGrid,
          format: (v) => v.toFixed(2),
          onInput(value) {
            userGrid = value;
            if (ctx.progress < T_TWO_USER) ctx.setProgress(T_TWO_USER);
            drawTwo(lastTwo);
          },
        });
        hint(host, '$\\rho=0.3$ 时 $g_{yy}$ 只差 $0.03$；$\\rho=1$ 时已经差到 $0.29$ —— 二阶项开始说话。');
        drawTwo(0);
      },
      update(t) {
        drawTwo(t);
      },
    },
    {
      title: '歪多少：周长短了一截',
      intro: '同样半径，球面上的测地圆比平面上的短 —— 短多少，正好量出曲率。',
      seconds: THREE_SECONDS,
      captions: [
        '半径相同时，球面上的圆比图纸上的圆短一点。',
        '半径越小差得越少：差值约等于 $\\pi\\rho^{3}/3$，是三阶的量。',
        '$\\rho=\\pi$ 之外指数映射开始折回，同一个点有了两个原像。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        sceneThree = new Scene3D(host, { yaw: -0.66, pitch: 0.5, label: '测地圆与平面圆' });
        sceneThree.onChange = () => drawThree(lastThree);
        drawThree(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '周长差就是曲率',
          body: '欧氏圆周长 $2\\pi\\rho$，球面上是 $2\\pi\\sin\\rho$；差的第一项与曲率成正比。',
          formula: '2\\pi\\rho-2\\pi\\sin\\rho=\\tfrac{\\pi}{3}\\rho^{3}+O(\\rho^{5})',
        });
        geodesicRead = readout(host, { label: '球面 / 平面 周长', value: '—' });
        gapRead = readout(host, { label: '差', value: '—', hint: '≈ πρ³/3' });
        slider(host, {
          label: '半径 ρ',
          min: 0.15,
          max: Math.PI * 1.4,
          step: 0.01,
          value: userR3,
          format: (v) => v.toFixed(2),
          onInput(value) {
            userR3 = value;
            if (ctx.progress < T_THREE_USER) ctx.setProgress(T_THREE_USER);
            drawThree(lastThree);
          },
        });
        hint(host, '第三幕把 ρ 拖过 $\\pi$：球面上的点开始往回走，指数映射不再是一对一的。');
        drawThree(0);
      },
      update(t) {
        drawThree(t);
      },
    },
  );
}
