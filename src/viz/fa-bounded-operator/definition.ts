/**
 * 有界线性算子与算子范数
 *
 * 一句话：单位球被线性算子捏成一个椭球，最长的那根轴有多长，算子就有多「大」。
 *
 * 第一节：A 把单位圆压成椭圆；扫过所有方向，最大的伸缩比就是 ‖A‖ = σ₁。
 * 第二节：换成你自己捏的算子 —— 拖奇异值与朝向，再拖一个方向读伸缩比。
 */
import { clamp01, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import {
  apply,
  argMaxDirection,
  direction,
  fromSvd,
  imageOfUnitCircle,
  singularValues,
  stretchAt,
  type Mat2,
} from './math';

const TIMER = timing([3.0, 5.0, 3.2]);
const ENDS = TIMER.ends;

/** 一个不对称的矩阵：行和范数是 2.1，但真正的算子范数是 1.59 */
const A: Mat2 = { a: 1.2, b: 0.9, c: 0.1, d: 0.7 };
const SIGMA = singularValues(A);
const THETA_MAX = argMaxDirection(A);

const UNIT: Array<[number, number]> = Array.from({ length: 181 }, (_, i) => {
  const t = (i / 180) * Math.PI * 2;
  return [Math.cos(t), Math.sin(t)] as [number, number];
});

const PLOT_PAD: [number, number, number, number] = [26, 30, 46, 56];
const PLOT_W = 600;
const PLOT_H = 560;

function worldAt(
  clientX: number,
  clientY: number,
  svg: SVGSVGElement,
  range: readonly [number, number],
  yRange: readonly [number, number],
): { x: number; y: number } {
  const rect = svg.getBoundingClientRect();
  const vx = ((clientX - rect.left) / Math.max(1, rect.width)) * PLOT_W;
  const vy = ((clientY - rect.top) / Math.max(1, rect.height)) * PLOT_H;
  const left = PLOT_PAD[3];
  const right = PLOT_W - PLOT_PAD[1];
  const top = PLOT_PAD[0];
  const bottom = PLOT_H - PLOT_PAD[2];
  return {
    x: range[0] + clamp01((vx - left) / (right - left)) * (range[1] - range[0]),
    y: yRange[1] - clamp01((vy - top) / (bottom - top)) * (yRange[1] - yRange[0]),
  };
}

export function createViz() {
  let plotOne: Plot | null = null;
  let ratioRead: ReturnType<typeof readout> | null = null;
  let sigma1Read: ReturnType<typeof readout> | null = null;
  let sigma2Read: ReturnType<typeof readout> | null = null;

  const drawOne = (t: number): void => {
    if (!plotOne) return;
    const { index, local } = phaseOf(t, ENDS);
    const grow = index === 0 ? smoothstep(0, 0.75, local) : 1;
    const theta =
      index === 0 ? THETA_MAX : index === 1 ? local * Math.PI * 2 : THETA_MAX;

    plotOne.clear();
    plotOne.axes({ xLabel: 'x₁', yLabel: 'x₂', grid: false });

    // 单位圆：原像
    plotOne.curve(UNIT, {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '5 5',
      opacity: 0.9,
    });

    // 像：从原点一点点长大，配合「被拉成椭圆」
    const image = imageOfUnitCircle(A, 240).map(([x, y]) => [x * grow, y * grow] as [number, number]);
    plotOne.curve(image, { color: 'var(--bm-chart-line)', width: 2.8 });

    // 当前方向的伸缩
    const u = direction(theta);
    const au = apply(A, { x: u.x * grow, y: u.y * grow });
    plotOne.segment([0, 0], [u.x, u.y], {
      color: 'var(--bm-fg-a30)',
      width: 1.2,
      dash: '3 3',
    });
    plotOne.arrow([0, 0], [au.x, au.y], {
      color: 'var(--bm-accent)',
      width: 2,
      opacity: index === 0 ? grow : 1,
    });

    // 最后一幕：两根半轴
    if (index >= 2) {
      const alpha = smoothstep(0, 0.5, local);
      for (const [len, angle, name] of [
        [SIGMA[0], THETA_MAX, 'σ₁'],
        [SIGMA[1], THETA_MAX + Math.PI / 2, 'σ₂'],
      ] as const) {
        const v = direction(angle);
        plotOne.segment([-v.x * len, -v.y * len], [v.x * len, v.y * len], {
          color: 'var(--bm-chart-outline)',
          width: 1.5,
          dash: '6 5',
          opacity: alpha,
        });
        plotOne.text(v.x * len * 1.12, v.y * len * 1.12 + 0.06, name, {
          anchor: 'middle',
          size: 12,
          color: 'var(--bm-fg-strong)',
        });
      }
    }

    const ratio = stretchAt(A, theta);
    ratioRead?.set(`≈ ${ratio.toFixed(2)}`);
    sigma1Read?.set(`≈ ${SIGMA[0].toFixed(2)}`);
    sigma2Read?.set(`≈ ${SIGMA[1].toFixed(2)}`);
  };

  /* ── 第二节：自己捏一个算子 ── */
  let plotTwo: Plot | null = null;
  let s1 = 1.7;
  let s2 = 0.6;
  let phi = 0.6;
  let thetaPick = 0.9;
  let mat = fromSvd(s1, s2, phi);
  let pickRead: ReturnType<typeof readout> | null = null;
  let normRead: ReturnType<typeof readout> | null = null;

  const drawTwo = (): void => {
    if (!plotTwo) return;
    plotTwo.clear();
    plotTwo.axes({ xLabel: 'x₁', yLabel: 'x₂', grid: false });
    plotTwo.curve(UNIT, {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '5 5',
      opacity: 0.9,
    });
    plotTwo.curve(imageOfUnitCircle(mat, 240), {
      color: 'var(--bm-chart-line)',
      width: 2.8,
    });

    const u = direction(thetaPick);
    const au = apply(mat, u);
    plotTwo.segment([0, 0], [u.x, u.y], {
      color: 'var(--bm-fg-a30)',
      width: 1.2,
      dash: '3 3',
    });
    plotTwo.dot(u.x, u.y, { r: 4, fill: 'var(--bm-chart-dot)' });
    plotTwo.arrow([0, 0], [au.x, au.y], {
      color: 'var(--bm-accent)',
      width: 2.2,
    });

    const sigma = singularValues(mat);
    pickRead?.set(`≈ ${stretchAt(mat, thetaPick).toFixed(2)}`);
    normRead?.set(`≈ ${sigma[0].toFixed(2)}`);
  };

  return lesson(
    {
      title: '单位圆被捏成椭球',
      intro:
        '线性算子把整个单位球一起变形。它到底「放大了多少」，要看所有方向里伸缩比最大的那一个。',
      seconds: [3.0, 5.0, 3.2],
      captions: [
        '单位圆被 $A$ 拉成椭圆：每个方向的长度都被改了一遍。',
        '扫过一圈：伸缩比在两根轴之间来回，最大的一处就是 $\\|A\\|$。',
        '两根半轴就是奇异值 $\\sigma_1,\\sigma_2$——椭圆的两个半径，大的那个是算子范数。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotOne = new Plot(host, {
          width: PLOT_W,
          height: PLOT_H,
          xDomain: [-1.9, 1.9],
          yDomain: [-1.9, 1.9],
          padding: PLOT_PAD,
          equal: true,
        });
        drawOne(0);
      },
      mountPanel(host) {
        card(host, {
          title: '算子范数',
          body: '把单位球送出去，像里离原点最远的距离。它是有界线性算子的「大小」。',
          formula: '\\|A\\|=\\sup_{\\|x\\|\\le1}\\|Ax\\|=\\sigma_1',
        });
        ratioRead = readout(host, { label: '当前方向的伸缩比' });
        sigma1Read = readout(host, { label: 'σ₁ = ‖A‖' });
        sigma2Read = readout(host, { label: 'σ₂' });
        hint(host, '蓝色箭头扫过所有方向，最长的一次就是算子范数。');
      },
      update(t) {
        drawOne(t);
      },
    },
    {
      title: '自己捏一个算子',
      intro: '两个奇异值加一个朝向，就定下了一个线性算子。拖方向看它的伸缩比。',
      captions: ['拖动圆上的点：它的像离原点多远，就是那个方向的伸缩比。'],
      columns: 1,
      mountFigure(host) {
        const plot = new Plot(host, {
          width: PLOT_W,
          height: PLOT_H,
          xDomain: [-2.4, 2.4],
          yDomain: [-2.4, 2.4],
          padding: PLOT_PAD,
          equal: true,
        });
        plotTwo = plot;
        const svg = plot.svg;
        let dragging = false;

        const onDown = (event: PointerEvent): void => {
          dragging = true;
          svg.setPointerCapture?.(event.pointerId);
          const p = worldAt(event.clientX, event.clientY, svg, plot.xRange, plot.yRange);
          thetaPick = Math.atan2(p.y, p.x);
          drawTwo();
        };
        const onMove = (event: PointerEvent): void => {
          if (!dragging) return;
          const p = worldAt(event.clientX, event.clientY, svg, plot.xRange, plot.yRange);
          thetaPick = Math.atan2(p.y, p.x);
          drawTwo();
        };
        const onUp = (): void => {
          dragging = false;
        };
        svg.addEventListener('pointerdown', onDown);
        svg.addEventListener('pointermove', onMove);
        svg.addEventListener('pointerup', onUp);
        svg.addEventListener('pointercancel', onUp);
        svg.style.touchAction = 'none';
        svg.style.cursor = 'crosshair';

        drawTwo();
        return () => {
          svg.removeEventListener('pointerdown', onDown);
          svg.removeEventListener('pointermove', onMove);
          svg.removeEventListener('pointerup', onUp);
          svg.removeEventListener('pointercancel', onUp);
        };
      },
      mountPanel(host) {
        pickRead = readout(host, { label: '这个方向的伸缩比' });
        normRead = readout(host, { label: '‖A‖（最大伸缩比）' });

        const update = (): void => {
          mat = fromSvd(s1, s2, phi);
          drawTwo();
        };
        slider(host, {
          label: '奇异值 σ₁',
          min: 0.4,
          max: 2.2,
          step: 0.01,
          value: s1,
          onInput(value) {
            s1 = value;
            update();
          },
        });
        slider(host, {
          label: '奇异值 σ₂',
          min: 0.2,
          max: 1.8,
          step: 0.01,
          value: s2,
          onInput(value) {
            s2 = value;
            update();
          },
        });
        slider(host, {
          label: '椭圆朝向 φ',
          min: 0,
          max: 3.14,
          step: 0.01,
          value: phi,
          onInput(value) {
            phi = value;
            update();
          },
        });
        hint(host, '把 $\\sigma_2$ 拖到比 $\\sigma_1$ 大，看最长轴换一个方向。');
        drawTwo();
      },
    },
  );
}
