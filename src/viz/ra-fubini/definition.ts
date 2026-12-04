/**
 * 富比尼定理
 *
 * 一句话：二重积分可以拆成两次单积分，先沿哪个方向切都行。
 *
 * 第一节三幕：
 *   ① 一整块密度 f(x,y)=1+x²y 摊在单位方块上，先只切一条：这条的质量是 A(x)；
 *   ② 竖切片从左扫到右，A(x) 的曲线在下面那张图上长出来，面积累加到 7/6；
 *   ③ 换成横切片：B(y) 形状不同，累加出来的仍是 7/6 —— 顺序无关。
 * 第二节把等分数交给读者：格子越细，两种顺序的和一起逼近 7/6。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { TOTAL, density, leftSum, partial, partialY, sliceX, sliceY } from './math';

const TIMER = timing([3.0, 5.2, 3.8]);
const ENDS = TIMER.ends;

const GRID = 8;

export function createViz() {
  let square: Plot | null = null;
  let profile: Plot | null = null;
  let accRead: ReturnType<typeof readout> | null = null;
  let sliceRead: ReturnType<typeof readout> | null = null;

  const drawSquare = (n: number, mode: 'x' | 'y', cut: number): void => {
    const plot = square;
    if (!plot) return;
    plot.clear();
    plot.axes({ grid: false });

    for (let i = 0; i < n; i += 1) {
      for (let j = 0; j < n; j += 1) {
        const cx = (i + 0.5) / n;
        const cy = (j + 0.5) / n;
        const v = density(cx, cy);
        const base = 0.08 + 0.4 * (v - 1);
        const done = mode === 'x' ? i / n < cut - 1e-9 : j / n < cut - 1e-9;
        plot.rect(i / n, j / n, 1 / n, 1 / n, {
          fill: 'var(--bm-chart-fill)',
          opacity: done ? base + 0.3 : base,
          rx: 0,
        });
      }
    }

    // 正在切的那一条
    if (mode === 'x') {
      plot.segment([cut, 0], [cut, 1], { color: 'var(--bm-accent)', width: 2.4 });
      plot.text(cut, 1.06, 'x', { size: 12, color: 'var(--bm-fg-muted)' });
    } else {
      plot.segment([0, cut], [1, cut], { color: 'var(--bm-accent)', width: 2.4 });
      plot.text(1.06, cut, 'y', { size: 12, color: 'var(--bm-fg-muted)', anchor: 'start' });
    }
    plot.textAt(6, 16, 'f(x,y) = 1 + x²y', { size: 12, color: 'var(--bm-fg-muted)' });
  };

  const drawProfile = (mode: 'x' | 'y', cut: number): void => {
    const plot = profile;
    if (!plot) return;
    const fn = mode === 'x' ? sliceX : sliceY;
    const label = mode === 'x' ? 'A(x)' : 'B(y)';
    plot.clear();
    plot.axes({ grid: false });
    plot.area(fn, { from: 0, to: cut, fill: 'var(--bm-chart-area)' });
    plot.curve(fn, { color: 'var(--bm-chart-line)', width: 2.6 });
    plot.segment([cut, 0], [cut, fn(cut)], {
      color: 'var(--bm-chart-outline)',
      width: 1.4,
      dash: '4 4',
    });
    plot.dot(cut, fn(cut), { r: 4, fill: 'var(--bm-chart-dot)' });
    plot.textAt(8, 18, `${label} 的面积 = 累计`, { size: 12, color: 'var(--bm-fg-muted)' });
  };

  const draw = (t: number): void => {
    const { index, local } = phaseOf(t, ENDS);

    if (index === 0) {
      const cut = 3 / GRID;
      drawSquare(GRID, 'x', cut);
      drawProfile('x', cut);
      sliceRead?.set(`A = ${sliceX(cut).toFixed(3)}`);
      accRead?.set('—');
      return;
    }

    if (index === 1) {
      const cut = smoothstep(0, 0.92, local);
      drawSquare(GRID, 'x', cut);
      drawProfile('x', cut);
      sliceRead?.set(`A = ${sliceX(cut).toFixed(3)}`);
      accRead?.set(partial(cut).toFixed(3));
      return;
    }

    const cut = smoothstep(0, 0.92, local);
    drawSquare(GRID, 'y', cut);
    drawProfile('y', cut);
    sliceRead?.set(`B = ${sliceY(cut).toFixed(3)}`);
    accRead?.set(partialY(cut).toFixed(3));
  };

  // ── 第二节：拖等分数 ──────────────────────────────────────
  let finePlot: Plot | null = null;
  let sumRead: ReturnType<typeof readout> | null = null;
  let errRead: ReturnType<typeof readout> | null = null;

  const drawFine = (n: number): void => {
    const plot = finePlot;
    if (!plot) return;
    plot.clear();
    plot.axes({ grid: false });
    for (let i = 0; i < n; i += 1) {
      for (let j = 0; j < n; j += 1) {
        const v = density(i / n, j / n); // 与 leftSum 使用同一左端点取值
        plot.rect(i / n, j / n, 1 / n, 1 / n, {
          fill: 'var(--bm-chart-fill)',
          opacity: 0.06 + 0.42 * (v - 1),
          rx: 0,
        });
      }
    }
    const s = leftSum(n);
    sumRead?.set(s.toFixed(4));
    errRead?.set(`${((Math.abs(s - TOTAL) / TOTAL) * 100).toFixed(2)}%`);
  };

  return lesson(
    {
      title: '先切一条，再累加',
      intro: '重积分是一整块体积。要算它，先把方块切成一条一条。',
      seconds: [3.0, 5.2, 3.8],
      captions: [
        '密度 $f(x,y)=1+x^2y$ 铺满单位方块，先只看 $x$ 处的一条。',
        '这条的面积是 $A(x)$；让 $x$ 扫过去，$A(x)$ 下的面积就是整个重积分。',
        '换成横切：$B(y)$ 形状不同，累加出来仍是 $\\frac{7}{6}$。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        square = new Plot(host, {
          width: 620,
          height: 330,
          xDomain: [-0.02, 1.02],
          yDomain: [-0.02, 1.14],
          equal: true,
        });
        profile = new Plot(host, {
          width: 620,
          height: 210,
          xDomain: [0, 1],
          yDomain: [0, 1.5],
        });
        draw(0);
      },
      mountPanel(host) {
        card(host, {
          title: '富比尼定理',
          body: '只要 $f$ 可积，两种累加顺序给出同一个值。',
          formula: '\\iint_{[0,1]^2} f\\,dA=\\int_0^1\\!\\!A(x)\\,dx=\\int_0^1\\!\\!B(y)\\,dy',
        });
        sliceRead = readout(host, { label: '当前切片面积' });
        accRead = readout(host, { label: '累计积分', hint: '真值 7/6 ≈ 1.1667' });
        hint(host, '下面那张图的阴影面积，就是已经累加出来的重积分。');
        draw(0);
      },
      update(t) {
        draw(t);
      },
    },
    {
      title: '格子越细，两种顺序一起收敛',
      captions: ['每格取左下角：两种顺序的有限和相等，只是离真值还差一点。'],
      columns: 1,
      mountFigure(host) {
        finePlot = new Plot(host, {
          width: 620,
          height: 420,
          xDomain: [-0.02, 1.02],
          yDomain: [-0.02, 1.02],
          equal: true,
        });
        drawFine(4);
      },
      mountPanel(host) {
        sumRead = readout(host, { label: '二重黎曼和', value: '1.0820' });
        errRead = readout(host, { label: '相对误差' });
        slider(host, {
          label: '等分数 n',
          min: 1,
          max: 24,
          step: 1,
          value: 4,
          onInput: drawFine,
        });
        hint(host, '先按行加再按列加，与反过来加，是同一个有限和。');
        drawFine(4);
      },
    },
  );
}
