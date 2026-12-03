/**
 * 微分流形的定义
 *
 * 一句话：一个「每点附近都像 ℝⁿ」的集合就是流形 —— 用坐标卡把弯曲的集合
 * 局部摊平成平面坐标，两张卡在重叠区靠光滑的转移映射接起来。
 *
 * 第一节（圆 S¹）：从两极做球极投影，u = tan(π/4+θ/2)、v = tan(π/4−θ/2)。
 *   单张卡总在极点爆掉，两张卡的读数恒满足 u·v = 1，于是转移映射就是 u ↦ 1/u。
 * 第二节（球 S²）：把同一件事抬到三维，赤道平面接住两张卡，
 *   约束变成 |u|·|v| = 1，转移映射是 u ↦ u/|u|²。
 */
import { clamp, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { PALETTE } from '../kit/tokens';
import { Scene3D, type V3 } from '../kit/three';
import {
  TAU,
  circlePoint,
  northImage,
  northU,
  southImage,
  southV,
  sphereOnMeridian,
  type P2,
} from './math';

/** 圆上的点，取 θ ∈ [−THETA_MAX, THETA_MAX]：过界 u 就飞出画面了 */
const THETA_MAX = 1.15;

const CIRCLE_SECONDS = [2.8, 4.0, 3.4];
const CIRCLE_TIMER = timing(CIRCLE_SECONDS);
const CIRCLE_ENDS = CIRCLE_TIMER.ends;

const SPHERE_SECONDS = [3.4, 4.2, 3.6];
const SPHERE_TIMER = timing(SPHERE_SECONDS);
const SPHERE_ENDS = SPHERE_TIMER.ends;

/** 球面点的高度上限 / 赤道平面的半边长 */
const Z_MAX = 0.74;
const PLANE_R = 2.7;

function circleRing(count: number): P2[] {
  return Array.from({ length: count }, (_, i) => circlePoint((i / count) * TAU));
}

export function createViz() {
  // ── 第一节：圆 ────────────────────────────────────────────
  let plotCircle: Plot | null = null;
  let circleReads: { u: ReturnType<typeof readout>; v: ReturnType<typeof readout>; uv: ReturnType<typeof readout> } | null =
    null;

  const drawCircle = (t: number): void => {
    const plot = plotCircle;
    if (!plot) return;

    const { index, local } = phaseOf(t, CIRCLE_ENDS);
    const theta =
      index === 0
        ? lerp(-THETA_MAX, THETA_MAX, smoothstep(0, 1, local))
        : index === 1
          ? lerp(THETA_MAX, -THETA_MAX, smoothstep(0, 1, local))
          : lerp(-THETA_MAX, 1.0, smoothstep(0, 1, local));

    const [px, py] = circlePoint(theta);
    const u = northU(theta);
    const v = southV(theta);
    const uClamped = clamp(u, -4.95, 4.95);
    const vClamped = clamp(v, -4.95, 4.95);
    const showSouth = index >= 1;

    plot.clear();
    plot.axes({ grid: false, xLabel: 'ℝ' });

    // 被摊平的圆
    plot.curve(circleRing(160), { color: 'var(--bm-chart-line)', width: 2.6 });

    // 两极
    for (const [x, y, name] of [
      [0, 1, 'N'],
      [0, -1, 'S'],
    ] as const) {
      plot.dot(x, y, { r: 4.2, fill: 'var(--bm-fg-muted)', label: name, labelAt: y > 0 ? 'top' : 'bottom' });
    }

    // 从北极的光线：交 y=0 于 u
    plot.segment([0, 1], [uClamped, 0], {
      color: 'var(--bm-accent)',
      width: 1.6,
      dash: '6 5',
      opacity: 0.9,
    });
    // 从南极的光线：交 y=0 于 v
    if (showSouth) {
      plot.segment([0, -1], [vClamped, 0], {
        color: 'var(--bm-chart-outline)',
        width: 1.6,
        dash: '2 4',
        opacity: 0.95,
      });
    }

    // 曲线上的点 p 与两个读数
    plot.dot(px, py, { r: 5.5, fill: 'var(--bm-chart-dot)' });
    plot.text(px + 0.22, py + 0.3, 'p', { anchor: 'start', size: 16, color: 'var(--bm-fg-strong)' });

    plot.dot(uClamped, 0, { r: 4.6, fill: 'var(--bm-accent)' });
    plot.text(uClamped, -0.34, 'u', { size: 16, color: 'var(--bm-accent)' });
    if (showSouth) {
      plot.dot(vClamped, 0, { r: 4.6, fill: 'var(--bm-fg-muted)' });
      plot.text(vClamped, 0.42, 'v', { size: 16, color: 'var(--bm-fg-muted)' });
    }

    // u 越靠近极点越远：给它一个「跑向无穷」的提示
    if (Math.abs(u) > 3.4) {
      plot.text(uClamped, 0.64, 'u → ∞', {
        anchor: u > 0 ? 'end' : 'start',
        size: 15,
        color: 'var(--bm-accent)',
      });
    }
    if (showSouth && Math.abs(v) > 3.4) {
      plot.text(vClamped, -0.74, 'v → ∞', {
        anchor: v > 0 ? 'end' : 'start',
        size: 15,
        color: 'var(--bm-fg-muted)',
      });
    }

    if (index >= 1) {
      plot.text(0, 2.15, `u·v = ${(u * v).toFixed(3)}`, {
        size: 17,
        color: 'var(--bm-fg-strong)',
      });
    }

    circleReads?.u.set(u.toFixed(2));
    circleReads?.v.set(v.toFixed(2));
    circleReads?.uv.set((u * v).toFixed(3));
  };

  // ── 第二节：球面 ──────────────────────────────────────────
  let sceneSphere: Scene3D | null = null;
  let sphereReads: { u: ReturnType<typeof readout>; v: ReturnType<typeof readout>; uv: ReturnType<typeof readout> } | null =
    null;
  let lastSphereT = 0;
  let userZ = -Z_MAX;

  const drawSphere = (t: number): void => {
    const scene = sceneSphere;
    if (!scene) return;
    lastSphereT = t;

    const { index, local } = phaseOf(t, SPHERE_ENDS);
    const z =
      index === 0
        ? lerp(-0.3, Z_MAX, smoothstep(0, 1, local))
        : index === 1
          ? lerp(Z_MAX, -Z_MAX, smoothstep(0, 1, local))
          : userZ;

    const p = sphereOnMeridian(z);
    const u = northImage(p);
    const v = southImage(p);
    const showSouth = index >= 1;

    scene.begin();

    // 赤道平面：两张卡的靶。辅助面只描边，填充压到极淡
    scene.polygon(
      [
        [-PLANE_R, -PLANE_R, 0],
        [PLANE_R, -PLANE_R, 0],
        [PLANE_R, PLANE_R, 0],
        [-PLANE_R, PLANE_R, 0],
      ],
      { fill: PALETTE.accent, alpha: 0.05, outline: PALETTE.muted, outlineDash: '5 5', outlineAlpha: 0.5 },
    );
    scene.curve(
      [
        [-PLANE_R, 0, 0],
        [PLANE_R, 0, 0],
      ],
      { color: PALETTE.muted, width: 1, opacity: 0.35 },
    );
    scene.curve(
      [
        [0, -PLANE_R, 0],
        [0, PLANE_R, 0],
      ],
      { color: PALETTE.muted, width: 1, opacity: 0.35 },
    );
    // 平面上的单位圆：|u|=1 时 |v| 也是 1
    scene.curve(
      Array.from({ length: 72 }, (_, i): V3 => [Math.cos((i / 72) * TAU), Math.sin((i / 72) * TAU), 0]),
      { color: PALETTE.muted, width: 1, dash: '3 4', opacity: 0.5 },
    );

    // 球面
    scene.surface(
      (a, b): V3 => [Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), Math.cos(b)],
      {
        u: [0, TAU],
        v: [0, Math.PI],
        res: [30, 16],
        fill: PALETTE.accent,
        alpha: 0.12,
        wire: PALETTE.accentSoft,
        wireAlpha: 0.14,
      },
    );

    // 两条光线：都穿过 p，落到赤道平面上
    scene.curve([[0, 0, 1], [u[0], u[1], 0]], {
      color: PALETTE.accent,
      width: 1.5,
      dash: '6 5',
      opacity: 0.9,
    });
    if (showSouth) {
      scene.curve([[0, 0, -1], [v[0], v[1], 0]], {
        color: PALETTE.line,
        width: 1.5,
        dash: '2 4',
        opacity: 0.9,
      });
    }

    scene.point([0, 0, 1], { color: PALETTE.muted, radius: 3 });
    scene.label([0, 0, 1], 'N', { size: 13, color: PALETTE.muted });
    if (showSouth) {
      scene.point([0, 0, -1], { color: PALETTE.muted, radius: 3 });
      scene.label([0, 0, -1], 'S', { size: 13, color: PALETTE.muted });
    }

    scene.point(p, { color: PALETTE.strong, radius: 4.5 });
    scene.label(p, 'p', { size: 14, color: PALETTE.strong });

    scene.point([u[0], u[1], 0], { color: PALETTE.accent, radius: 4 });
    scene.label([u[0], u[1], 0], 'u', { size: 14, color: PALETTE.accent });
    if (showSouth) {
      scene.point([v[0], v[1], 0], { color: PALETTE.line, radius: 4 });
      scene.label([v[0], v[1], 0], 'v', { size: 14, color: PALETTE.line });
    }

    scene.end();

    const nu = Math.hypot(u[0], u[1]);
    sphereReads?.u.set(nu.toFixed(2));
    sphereReads?.v.set(Math.hypot(v[0], v[1]).toFixed(2));
    sphereReads?.uv.set((nu * Math.hypot(v[0], v[1])).toFixed(3));
  };

  return lesson(
    {
      title: '两张卡才能盖住一个圆',
      intro: '把弯曲的圆摊平成一条直线，是最小规模的「坐标卡」。先看它在哪里失效。',
      seconds: CIRCLE_SECONDS,
      captions: [
        '从北极 N 连一条线穿过 p，交 ℝ 于 u —— 这一整条直线就是一张坐标卡。',
        '$p$ 越靠近 N，$u$ 跑得越远；到了 N 本身 $u$ 根本不存在。一张卡盖不住整个圆。',
        '换从南极 S 投影得到 v。两张卡各缺一个极点，重叠区上 $u\\cdot v=1$，转移映射光滑：相容。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotCircle = new Plot(host, {
          width: 760,
          height: 440,
          xDomain: [-5.2, 5.2],
          yDomain: [-2.4, 2.4],
          equal: true,
          padding: [34, 40, 54, 56],
        });
        drawCircle(0);
      },
      mountPanel(host) {
        card(host, {
          title: '同一张卡的两个读数',
          body: '从两极各连一条直线，穿过球面（这里是圆）上的同一点 p。',
          formula: 'u=\\tan\\!\\left(\\frac{\\pi}{4}+\\frac{\\theta}{2}\\right),\\ v=\\tan\\!\\left(\\frac{\\pi}{4}-\\frac{\\theta}{2}\\right)',
        });
        circleReads = {
          u: readout(host, { label: 'u（北极卡）' }),
          v: readout(host, { label: 'v（南极卡）' }),
          uv: readout(host, { label: 'u · v', hint: '恒等于 1：这就是转移映射 v = 1/u' }),
        };
        hint(host, '重叠区是 $\\mathbb{R}\\setminus\\{0\\}$：$v=1/u$ 在那里光滑，所以两张卡相容。');
        drawCircle(0);
      },
      update(t) {
        drawCircle(t);
      },
    },
    {
      title: '抬到球面：u ↦ u/|u|²',
      intro: '球面 S² 每点附近都像平面。两张卡用赤道平面接起来，拖一下滑杆试试。',
      seconds: SPHERE_SECONDS,
      captions: [
        '从北极 N 向赤道平面投影：$p$ 越低像 $u$ 越靠里；$p$ 越接近 N，$u$ 越往外跑。',
        '再加一张南极的卡：像 $v$ 落在同一条射线上，长度恰好是 $|u|$ 的倒数。',
        '两张卡覆盖整个球面：重叠区 $|u|\\neq0$，换卡就是 $u\\mapsto u/|u|^2$，光滑。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        sceneSphere = new Scene3D(host, { yaw: -0.72, pitch: 0.34, label: '球面与赤道平面上的球极投影' });
        sceneSphere.onChange = () => drawSphere(lastSphereT);
        drawSphere(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: 'S² 的图册',
          body: '两张卡各缺一个极点；重叠区上 |u|·|v| = 1，换卡 = 关于单位圆作反演。',
          formula: 'v=\\frac{u}{|u|^{2}}',
        });
        sphereReads = {
          u: readout(host, { label: '|u|（北极卡）' }),
          v: readout(host, { label: '|v|（南极卡）' }),
          uv: readout(host, { label: '|u| · |v|', hint: '恒等于 1' }),
        };
        slider(host, {
          label: 'p 的高度 z',
          min: -Z_MAX,
          max: Z_MAX,
          step: 0.01,
          value: userZ,
          onInput(value) {
            userZ = value;
            if (ctx.progress <= SPHERE_ENDS[1] + 1e-9) ctx.setProgress(SPHERE_ENDS[1]);
            drawSphere(lastSphereT);
          },
        });
        hint(host, 'z → 1 时北极卡失效、南极卡趋于 0；转折点就在 $|u|=|v|=1$ 的赤道上。');
        drawSphere(0);
      },
      update(t) {
        drawSphere(t);
      },
    },
  );
}
