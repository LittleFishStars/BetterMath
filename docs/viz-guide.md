# 可视化写作手册（供 AI 与贡献者）

> 这份手册是 `AGENTS.md` 的补充：`AGENTS.md` 讲站点与框架，这里讲**批量生产知识点页**
> 时怎么保持统一。写新页面前先读这一份，再按需查 `AGENTS.md` 第 4、6、7、9、10 节。

---

## 1. 一个知识点 = 一个自包含目录

```
src/viz/<slug>/
├── meta.ts          # 标题、所属章节、教材章名、排序
├── math.ts          # 纯数学，不碰 DOM（可选，但数学多的页面必须有）
└── definition.ts    # 导出 createViz(): VizDefinition
```

- `<slug>` 用小写字母、数字、连字符，全站唯一。本批统一前缀：
  `la-`（高等代数）、`ma-`（数学分析）、`ra-`（实变）、`fa-`（泛函）、
  `cm-`（流形上的微积分）、`dg-`（微分几何）、`dl-`（微分几何·讲义部分）。
- **不要改** `registry.ts`、`chapters/data.ts`：它们用 `import.meta.glob` 自动汇总。
- **不要改** 别人的目录、`tokens.css`、`shell.ts`、`timeline.ts`。
- 每页必须是独立 chunk（自动的），不要把大库打进主包。

`meta.ts`：

```ts
import type { VizMeta } from '../meta';

export const meta: VizMeta = {
  chapter: 'linear-algebra',
  title: '特征值与特征向量',
  description: '矩阵只把某些方向拉长，不改变方向',
  group: '第七章 线性变换',
  order: 704,
};
```

`order` = 教材章号 × 100 + 章内序号。`group` 与课本章名一致。

---

## 2. 先想清楚「这一页要讲什么」

每页只回答**一个**问题。写之前先用一句话写下来：

> 「为什么可对角化等价于有足够多的特征向量？」

然后按因果链切 2–4 节（`lesson()` 的每个 `PartConfig` 是一节），每节 2–4 幕。
每一幕都必须提供上一幕没有的信息；两幕画面相同、只换文字，就合并。

通用骨架（可压可展）：

```
问题 → 笨办法/具体例子 → 关键构造 → 结论
```

- 第一幕先给「差得远」或「具体困惑」，不要一上来给完美结论。
- 核心量必须有视觉对应：讲误差就要看得见误差，讲投影就要看得见垂足。
- 说明文字一句话，不超过 40 字；公式用 `$...$`。
- 结论可以用 `columns: 0` 的满幅卡片层（`overlay`）收束。

---

## 3. 三种基本形态，按知识点选

| 形态 | 适用 | 实现 |
| --- | --- | --- |
| 播放型 | 有「过程」：逼近、变形、累加、收敛 | `seconds` + `update(t, phase)` |
| 交互型 | 有「参数」：拖滑杆、拖点、转视角 | `segments: []` + `slider`/`Scene3D` |
| 说明型 | 有「反直觉」：定义、反例、类比 | 静态 SVG/HTML + 卡片 + 少量动画 |

可以混用：播放型里每一幕同时可交互（拖拽只改视角/参数，不改 `t`）；
分节由浅入深（第一节具体例子，第二节严格定义）。

---

## 4. 最小模板

```ts
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { slider, readout } from '../kit/panel';
import { PALETTE } from '../kit/tokens';
import { lerp, smoothstep } from '../kit/anim';

export function createViz() {
  let plot: Plot;
  let n = 4;
  let read: ReturnType<typeof readout>;

  return lesson({
    title: '用折线逼近曲线',
    intro: '先看它怎么从粗糙变得贴合。',
    seconds: [2.4, 4.2, 3.0],
    captions: [
      '只用 4 段折线，拐角很明显。',
      '段数加倍，折线开始贴住曲线。',
      '段数越多，折线长度趋于弧长。',
    ],
    pauseAtSegments: [1],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, { xDomain: [0, 1], yDomain: [0, 1] });
    },
    mountPanel(host) {
      slider(host, {
        label: '段数 n', min: 2, max: 64, step: 1, value: n,
        onInput(value) { n = value; draw(lastT); },
      });
      read = readout(host, { label: '折线长度' });
    },
    update(t, phase) {
      lastT = t;
      // 幕内插值：只依赖 t，任何中间态都合法
      draw(t);
    },
  });
}
```

`lesson()` 负责：秒数 → 段边界、`caption(t)` 按幕取、`pauseAt` 换算、
面板栏数声明。你只写数学与绘制。

---

## 5. kit 速查

### 5.1 二维图 `Plot`

```ts
const plot = new Plot(host, { width: 760, height: 460, xDomain: [-3, 3], yDomain: [-1, 4] });
plot.clear();
plot.axes({ xLabel: 'x', yLabel: 'y' });
plot.curve((x) => Math.sin(x), { from: -3, to: 3 });
plot.area((x) => Math.sin(x), { from: 0, to: Math.PI, baseline: 0 });
plot.segment([0, 0], [1, 2], { dash: '4 4' });
plot.arrow([0, 0], [1, 1], { label: 'v' });
plot.dot(1, 2, { label: 'P' });
plot.text(1, 2, 'A', { anchor: 'start' });
plot.rect(0, 0, 1, 2, { fill: 'var(--bm-chart-fill)' });
plot.circle(0, 0, 40, { dash: '4 4' });
```

- 坐标一律世界坐标；`sx`/`sy` 只在需要屏幕像素时用（箭头、角标）。
- 图层顺序 = 调用顺序；先轴、再面积、再曲线、最后点与文字。
- 颜色只用语义令牌：`var(--bm-chart-line)`、`var(--bm-chart-area)`、
  `var(--bm-chart-fill)`、`var(--bm-chart-outline)`、`var(--bm-chart-gap)`；
  暖色只能表达「误差/问题」。

### 5.2 面板 `panel`

```ts
import { slider, toggle, readout, card, hint, legend, badge } from '../kit/panel';

const s = slider(host, { label: '角度 θ', min: 0, max: 6.28, step: 0.01, value: 1, onInput: draw });
const r = readout(host, { label: '曲率' });
const c = card(host, { title: '结论', body: '主曲率是……', formula: 'K = k_1 k_2' });
```

- 滑杆、开关、读数统一走 kit；不要自己写 input 样式。
- 面板控件要能反向驱动进度：`ctx.setProgress(...)`（见 AGENTS 8.2）。
- 结论幕用 `columns: 0`，图占满；不要把面板压到宽度 0。

### 5.3 三维 `Scene3D`

```ts
const scene = new Scene3D(host, { yaw: -0.6, pitch: 0.4, label: '曲面与切平面' });
scene.onChange = () => draw(lastT);

function draw(t: number) {
  scene.begin();
  scene.surface((u, v) => [u, v, f(u, v)], { u: [-1, 1], v: [-1, 1], fill: PALETTE.accent, alpha: 0.3 });
  scene.plane([0, 0, f(0, 0)], [1, 0, 0], [0, 1, 0], { outline: PALETTE.muted, outlineDash: '4 4', alpha: 0 });
  scene.curve(points, { color: PALETTE.strong, width: 2.4 });
  scene.arrow([0, 0, 0], [0, 0, 1.5], { color: PALETTE.strong });
  scene.label([0, 0, 1.5], 'N');
  scene.end();
}
```

- 每帧按当前视角自动取景；**不要**写死 viewBox。
- 旋转只改 `yaw/pitch`，不改 `t`；`onChange` 里用最近的 `t` 重绘。
- 辅助平面不填充、只描虚线；同类元素多时 alpha 要稀释（AGENTS 10.15）。
- 曲面网格在模块顶层预采样，`update` 里只投影。

### 5.4 节奏 `anim`

`timing`、`phaseOf`、`smoothstep`、`lerp`、`clamp`、`bell`、`seededRandom`、`fmt`。
随机一律用 `seededRandom`，不要 `Math.random`。

---

## 6. 视觉硬约束（会被审查打回）

- 只用蓝色系；暖色仅表达误差/问题。
- **不画边框**：层次用填充色阶，圆角卡片 18–22px。
- 阴影只给浮层；静态元素不加。
- 图表字号 11/12/14；数字 `tabular-nums`。
- 动效克制：位移 ≤ 10px，不做弹跳/旋转入场；尊重 `prefers-reduced-motion`。
- 图标优先内联 SVG，`stroke-width: 2`、`viewBox 0 0 24 24`，不引图标库。

---

## 7. 易错点（逐条核对）

1. 段边界归前一幕：`phaseOf` 已处理，不要自己写 `t < x`。
2. `pauseAt` 只落在段尾（`pauseAtSegments` 传幕序号）。
3. 交叉淡化排在暂停点之后；不要用淡化起点当暂停点。
4. 一个量只用一个公式，图形/读数/滑杆同源。
5. `update(t)` 任意 `t` 都必须合法，不为中间态写特例。
6. 窄屏：390px 单列、无横向滚动；SVG 里的卡片字号按 viewBox 放大。
7. 自建界面的公式：挂载时收进数组，`preloadMath()` 到货后补渲染一次。
8. 两个 part 的 DOM 同时在文档里，`id` 不能撞。
9. `segments: []` 的页面没有进度条，说明文字常显；交互要自己重绘。
10. 主包不能涨：不要 import 大库；Three.js 一律不用。

---

## 8. 自检与提交

```bash
npm run build     # 必须通过（含 tsc --noEmit）
npm run dev       # http://127.0.0.1:5178 逐页点
```

逐页检查：

- [ ] 每个关键帧状态正确；拖进度条任意位置不白屏、不报错
- [ ] 播放到底连贯；暂停点停在段边界
- [ ] 面板控件改动后图形立即响应；读数与图形一致
- [ ] 三维：任意角度不出框、双击复位、手机能拖
- [ ] 390 / 768 / 1440 三档布局正常，进度条在视口内
- [ ] Console 无报错；`math.ts` 无 DOM
- [ ] 只用蓝色系、无边框；公式渲染正常

提交：

```bash
git switch -c viz/<批次名>
git add src/viz/<slug>
git commit -m "feat(<slug>): 新增 <知识点> 可视化"
```

只提交自己新增的目录，不要 `git add -A` 把别人的改动带进来。
