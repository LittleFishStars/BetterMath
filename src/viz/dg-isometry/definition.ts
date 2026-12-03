/**
 * 等距变换与内蕴几何
 *
 * 一句话：把一张纸弯成柱面，纸上每一小段的长度、每一个夹角都没变 ——
 * 变的只是它在空间里的样子。
 *
 * 第一节：纸上的两点与一个圆，卷起来之后长度原封不动，空间里的直线却变短了。
 * 第二节：那条「空间直线」缩短的规律是 sinc(θ/2)，而曲面上的居民永远量不到它 ——
 * 由此把「内蕴」与「外蕴」分开。
 */
import { smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { Scene3D, type V3 } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  CHORD_HALF,
  KAPPA_MAX,
  PAPER,
  PAPER_SPAN,
  bendPoint,
  chordLength,
  circleOnSurface,
  polylineLength,
  shrinkRatio,
} from './math';

const TAU = Math.PI * 2;
const TIMER = timing([3.4, 5.0, 4.2]);

/** 圆周长（按曲面上的折线量） */
const perimeterOn = (kappa: number): number => polylineLength(circleOnSurface(kappa), true);

/** 4:3 的舞台；canvas 绝对定位，别让它把容器撑高 */
function stage(host: HTMLElement, label: string): { scene: Scene3D; destroy: () => void } {
  const box = document.createElement('div');
  box.style.width = '100%';
  box.style.aspectRatio = '4 / 3';
  box.style.maxHeight = '440px';
  box.style.position = 'relative';
  host.append(box);
  const scene = new Scene3D(box, { yaw: -0.66, pitch: 0.5, padding: 0.2, label });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

export function createViz() {
  // ── 第一节：把纸卷起来 ─────────────────────────────────
  let scene: Scene3D | null = null;
  let phase = { index: 0, local: 0 };
  let reads: {
    paper: ReturnType<typeof readout>;
    space: ReturnType<typeof readout>;
    perimeter: ReturnType<typeof readout>;
  } | null = null;

  const kappaAt = (index: number, local: number): number => {
    if (index <= 0) return 0;
    if (index === 1) return KAPPA_MAX * smoothstep(0.08, 0.9, local);
    return KAPPA_MAX;
  };

  const draw = (index: number, local: number): void => {
    phase = { index, local };
    if (!scene) return;

    const kappa = kappaAt(index, local);
    const chordAlpha = index >= 2 ? smoothstep(0.1, 0.5, local) : 0;
    const left = bendPoint(-CHORD_HALF, 0, kappa);
    const right = bendPoint(CHORD_HALF, 0, kappa);

    scene.begin();

    // 纸条：网格的格子是 0.05 × 0.05 的正方形 —— 卷起来之后仍然是正方形
    scene.surface((s, v) => bendPoint(s, v, kappa), {
      u: [-PAPER.halfS, PAPER.halfS],
      v: [-PAPER.halfV, PAPER.halfV],
      res: [34, 24],
      fill: PALETTE.accent,
      alpha: 0.14,
      wire: PALETTE.accentSoft,
      wireAlpha: 0.26,
    });

    // 纸上画的一个圆：周长 2π·0.5 = 3.14，弯前弯后一样
    scene.curve(circleOnSurface(kappa), { color: PALETTE.strong, width: 2.4 });

    // 两个定点
    scene.point(left, { color: PALETTE.strong, radius: 4.2 });
    scene.point(right, { color: PALETTE.strong, radius: 4.2 });
    scene.label([left[0], left[1], left[2] + 0.09], 'A', { color: PALETTE.strong });
    scene.label([right[0], right[1], right[2] + 0.09], 'B', { color: PALETTE.strong });

    // 空间里的直线：弦
    if (chordAlpha > 0.01) {
      scene.curve([left, right], {
        color: PALETTE.muted,
        width: 2,
        dash: '6 5',
        opacity: chordAlpha,
      });
      const mid: V3 = [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2, left[2] - 0.16];
      scene.label(mid, chordLength(kappa).toFixed(2), {
        color: PALETTE.muted,
        size: 12,
      });
    }

    scene.end();

    const perimeter = perimeterOn(kappa);
    reads?.space.set(chordLength(kappa).toFixed(2));
    reads?.perimeter.set(perimeter.toFixed(2));
    reads?.paper.set(PAPER_SPAN.toFixed(2));
  };

  // ── 第二节：弦长缩小的规律（交互，无时间轴）─────────────
  const MAX_TURN = TAU + Math.PI / 2;
  const params = { turn: KAPPA_MAX * PAPER_SPAN };
  let plot: Plot | null = null;
  let readsB: {
    arc: ReturnType<typeof readout>;
    chord: ReturnType<typeof readout>;
    ratio: ReturnType<typeof readout>;
  } | null = null;

  const drawB = (): void => {
    if (!plot) return;
    const turn = params.turn;
    const ratio = shrinkRatio(turn);

    plot.clear();
    plot.axes({ xLabel: 'θ = κL（纸卷过的角）', yLabel: '弦长 / 弧长' });

    // 参考线：弦长 = 弧长（完全没弯）
    plot.segment([0, 1], [MAX_TURN, 1], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '5 5',
      opacity: 0.85,
    });

    // sinc(θ/2)：一条只会往下掉的曲线
    plot.curve((x) => shrinkRatio(x), {
      from: 1e-4,
      to: MAX_TURN,
      color: 'var(--bm-chart-line)',
      width: 3,
    });

    plot.segment([turn, 0], [turn, ratio], {
      color: 'var(--bm-chart-divider)',
      width: 1.2,
      dash: '3 4',
      opacity: 0.8,
    });
    plot.dot(turn, ratio, { r: 5.5, fill: 'var(--bm-chart-dot)' });

    // 两处端点读数，省得读者去猜
    plot.text(MAX_TURN - 0.2, 0.06, 'θ=2π：两点重合', {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    readsB?.arc.set(PAPER_SPAN.toFixed(2));
    readsB?.chord.set((PAPER_SPAN * ratio).toFixed(2));
    readsB?.ratio.set(ratio.toFixed(3));
  };

  return lesson(
    {
      title: '把纸卷起来',
      intro: '纸上画了一个圆和两个点。弯成柱面之后，这些东西的长度会变吗？先看一遍。',
      seconds: [3.4, 5.0, 4.2],
      captions: [
        '平铺时 $A$、$B$ 相距 1.40，纸上的圆周长 3.14 —— 都是量在纸上的长度。',
        '卷成柱面：网格的每个小格仍是 0.05 见方，圆周长还是 3.14，一点没变。',
        '可 $A$、$B$ 在空间里的直线短了 —— 这是站在纸外面才看得见的量。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stage(host, '纸条从平面卷成柱面，纸上的圆与两点');
        scene = built.scene;
        scene.onChange = () => draw(phase.index, phase.local);
        draw(phase.index, phase.local);
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: '第一基本形式',
          body: '纸的每一小段都按弧长坐标量：$E$、$F$、$G$ 从头到尾没变。',
          formula: 'E=1,\\; F=0,\\; G=1 \\;\\Longrightarrow\\; \\mathrm{d}s^2=\\mathrm{d}u^2+\\mathrm{d}v^2',
        });
        reads = {
          paper: readout(host, { label: '纸上弧长 AB', value: '1.40' }),
          space: readout(host, { label: '空间直线 AB', value: '1.40' }),
          perimeter: readout(host, { label: '圆周长（沿面量）', value: '3.14' }),
        };
        hint(
          host,
          '三个数就是全部：$E\\,\\mathrm{d}u^2+2F\\,\\mathrm{d}u\\,\\mathrm{d}v+G\\,\\mathrm{d}v^2$ 决定曲面上的长度、夹角与面积。',
        );
        draw(phase.index, phase.local);
      },
      update(t) {
        // 用 timing 的段边界换算，别手写字面量
        const { ends } = TIMER;
        let index = ends.length - 1;
        let local = 1;
        for (let i = 0; i < ends.length; i += 1) {
          if (t <= ends[i] + 1e-9) {
            index = i;
            const start = i === 0 ? 0 : ends[i - 1];
            local = (t - start) / (ends[i] - start || 1);
            break;
          }
        }
        draw(index, local);
      },
    },
    {
      title: '量不到的「变短」',
      intro: '弦长按 $\\sin(\\theta/2)/(\\theta/2)$ 缩短 —— 拖一下，看它怎么掉下去。',
      captions: ['弧长一直是 1.40；空间里的弦可以短到 0，可这与纸上的几何无关。'],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 760,
          height: 470,
          xDomain: [0, MAX_TURN],
          yDomain: [-0.34, 1.12],
        });
        drawB();
      },
      mountPanel(host) {
        readsB = {
          arc: readout(host, { label: '纸上的弧长 L' }),
          chord: readout(host, { label: '空间弦长' }),
          ratio: readout(host, { label: '弦长 / 弧长' }),
        };
        slider(host, {
          label: '卷角 θ',
          min: 0,
          max: MAX_TURN,
          step: 0.01,
          value: params.turn,
          format: (v) => `${v.toFixed(2)}`,
          onInput(value) {
            params.turn = value;
            drawB();
          },
        });
        hint(
          host,
          'θ = 2π 时纸条首尾相接，$A$、$B$ 在空间里重合，弦长归零 —— 但纸上的 1.40 始终是 1.40。',
        );
        drawB();
      },
    },
  );
}
