/**
 * 子流形与 Frobenius 定理
 *
 * 一句话：每一点给一个二维子空间，问能不能找到一族曲面（叶）处处与它相切 ——
 * 能，当且仅当这个平面场对李括号封闭。
 *
 * 取 ξ_k = span(∂x, ∂y + kx·∂z)：
 *   k = 0 时是水平平面场，叶就是 z = 常数，场可积；
 *   k ≠ 0 时 [X,Y] = k·∂z 跑出了 ξ，沿场绕单位方形一圈 z 会多出 k —— 拼不回来。
 *   想写成图像 z = u(x,y) 也不行：u_x = 0 与 u_y = −kx 推出的交叉偏导互相打架。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { PALETTE } from '../kit/tokens';
import { Scene3D, type V3 } from '../kit/three';
import { X_FIELD, bracketZ, fieldPatch, fieldY, graphCheck, loopPath, loopPoint } from './math';

const SECONDS = [3.4, 4.2, 4.0];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;
const T_ACT_LOOP = ENDS[1] + 0.004;

/** 考察区域：z = 0 平面上的方框半边长 */
const AREA = 1.7;
/** 平面场采样网格 */
const GRID_X = [-1.5, -0.75, 0, 0.75, 1.5];
const GRID_Y = [-1.2, 0, 1.2];
const PATCH = 0.52;

/** 去掉读数里多余的尾零：0.50 → 0.5 */
const fmtNum = (v: number): string => String(Number(v.toFixed(2))).replace('-', '−');

export function createViz() {
  let scene: Scene3D | null = null;
  let lastT = 0;
  let userK = 0.5;
  let reads: {
    bracket: ReturnType<typeof readout>;
    gap: ReturnType<typeof readout>;
    cross: ReturnType<typeof readout>;
  } | null = null;

  const draw = (t: number): void => {
    const view = scene;
    if (!view) return;
    lastT = t;

    const { index, local } = phaseOf(t, ENDS);
    // 第一幕固定 k = 0（可积），第二幕把它升上来，第三幕交给滑杆
    const k = index === 0 ? 0 : index === 1 ? userK * smoothstep(0.05, 0.8, local) : userK;

    view.begin();

    // 考察区域的外框（始终在，取景因此稳定）
    view.polygon(
      [
        [-AREA, -AREA, 0],
        [AREA, -AREA, 0],
        [AREA, AREA, 0],
        [-AREA, AREA, 0],
      ],
      { fill: PALETTE.accent, alpha: 0.03, outline: PALETTE.muted, outlineDash: '4 6', outlineAlpha: 0.4 },
    );

    // 第一幕：k = 0 时的叶 —— 一层层水平平面，每片都是嵌入子流形
    if (index === 0) {
      const fade = 1 - smoothstep(0.85, 1, local);
      for (const z0 of [-0.62, 0.62]) {
        view.polygon(
          [
            [-AREA, -AREA, z0],
            [AREA, -AREA, z0],
            [AREA, AREA, z0],
            [-AREA, AREA, z0],
          ],
          {
            fill: PALETTE.accent,
            alpha: 0.05 * fade,
            outline: PALETTE.accentSoft,
            outlineDash: '5 5',
            outlineAlpha: 0.45 * fade,
          },
        );
      }
    }

    // 平面场：每点一个小平行四边形，由 ∂x 与 ∂y + kx·∂z 张成
    const patchAlpha = index >= 2 ? 0.12 : 0.18;
    for (const x of GRID_X) {
      for (const y of GRID_Y) {
        view.polygon(fieldPatch(x, y, k, PATCH), {
          fill: PALETTE.accent,
          alpha: patchAlpha,
          outline: PALETTE.accentSoft,
          outlineDash: '3 4',
          outlineAlpha: 0.5,
        });
      }
    }

    // 场在原点处的两个生成向量
    view.arrow([0, 0, 0], X_FIELD, { color: PALETTE.strong, width: 2.2 });
    view.label(X_FIELD, '∂x', { size: 12, color: PALETTE.strong });
    view.arrow([0, 0, 0], fieldY(0, k), { color: PALETTE.strong, width: 2.2 });
    view.label(fieldY(0, k), '∂y + kx·∂z', { size: 11, color: PALETTE.strong });

    // 第三幕：沿场走一个方回路，回到同一 (x,y) 时多出 k 的高度
    if (index >= 2) {
      // 整条回路先淡淡地画出来
      view.curve(loopPath(k, 64), {
        color: PALETTE.strong,
        width: 1.4,
        dash: '4 5',
        opacity: 0.35,
      });

      const q = 4 * smoothstep(0.12, 0.92, local);
      const walked: V3[] = [];
      const steps = 72;
      for (let i = 0; i <= steps; i += 1) {
        const qi = (q * i) / steps;
        walked.push(loopPoint(qi, k));
      }
      view.curve(walked, { color: PALETTE.strong, width: 2.8 });

      const head = loopPoint(q, k);
      view.point(head, { color: PALETTE.strong, radius: 4.4 });

      view.point([0, 0, 0], { color: PALETTE.strong, radius: 4 });
      view.point([0, 0, k], { color: PALETTE.warm, radius: 4 });

      // 那道合不拢的缝：暖色 = 这里不对
      if (k > 0.02) {
        view.arrow([0, 0, 0], [0, 0, k], { color: PALETTE.warm, width: 2.6 });
        view.label([0, 0, k], `Δz = ${fmtNum(k)}`, { size: 12, color: PALETTE.warm });
      }
    }

    view.end();

    const g = graphCheck(k);
    reads?.bracket.set(`(0, 0, ${fmtNum(bracketZ(k))})`);
    reads?.gap.set(fmtNum(k));
    reads?.cross.set(`${fmtNum(g.uxy1)} 与 ${fmtNum(g.uxy2)}`);
  };

  return lesson({
    title: '把切平面拼成曲面',
    intro: '子流形就是一片片「局部被拉平的曲面」。反过来问：先给每点一个切平面，能拼回去吗？',
    seconds: SECONDS,
    captions: [
      '先看最简单的平面场：每点的切平面都是水平面，严丝合缝地拼成 $z=$ 常数的一族平面。',
      '把场拧一下：$\\partial_x$ 与 $\\partial_y+kx\\,\\partial_z$ 张成的平面随 $x$ 倾斜。还能拼回曲面吗？',
      '沿场绕单位方形走回原点，$z$ 却多了 $k$ —— 真实的曲面做不到这件事。',
    ],
    pauseAtSegments: [0, 1],
    columns: 1,
    mountFigure(host) {
      scene = new Scene3D(host, { yaw: -0.72, pitch: 0.44, label: '平面场与绕行一圈的高度差' });
      scene.onChange = () => draw(lastT);
      draw(0);
    },
    mountPanel(host, ctx) {
      card(host, {
        title: 'Frobenius 判据',
        body: '平面场 ξ 可积（存在处处相切的叶）当且仅当它对李括号封闭；这里 $[X,Y]=k\\,\\partial_z$ 跑出了 ξ。',
        formula: '[X,Y]=k\\,\\partial_z\\notin\\xi',
      });
      reads = {
        bracket: readout(host, { label: '[X, Y]' }),
        gap: readout(host, { label: '绕一圈的高度差 Δz', hint: '看那道暖色竖线' }),
        cross: readout(host, {
          label: 'u_xy 的两种算法',
          hint: '同一个量算出两个值',
        }),
      };
      slider(host, {
        label: '拧的程度 k',
        format: fmtNum,
        min: 0,
        max: 1,
        step: 0.01,
        value: userK,
        onInput(value) {
          userK = value;
          if (ctx.progress <= T_ACT_LOOP) ctx.setProgress(T_ACT_LOOP);
          draw(lastT);
        },
      });
      hint(host, '拖 $k$：读右侧三个数，看那道暖色缝隙随之变宽。');
      draw(0);
    },
    update(t) {
      draw(t);
    },
  });
}