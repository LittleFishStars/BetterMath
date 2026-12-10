# BetterMath 可视化制作指南

> 这份文档写给**用 AI 创作可视化页面的人**——无论是贡献者还是维护者。
> 目标：让任何人产出的可视化页，和现有的「定积分与黎曼和」看起来是同一个网站。
>
> 如果你是要改首页、章节列表、路由这些基础设施，这份文档只覆盖了一部分，请直接读源码。

---

## 0. 先分清你是哪一种

**这决定了你能做什么、该怎么提交。**

| | 贡献者 | 维护者 |
| --- | --- | --- |
| 是谁 | 想加可视化页的外部开发者 | 仓库所有者 |
| 权限 | **只能提 PR**，不推 `main` | 可直接推 `main`、可部署 |
| 流程 | 拉分支 → 开发 → 提 PR | 审 PR → 合并 → 部署 |
| 部署 | **不做**（维护者合并后代跑） | 负责 |
| 必读 | 全文；第 12.1 节是提交方式 | 全文；第 12.2 节是审阅与部署 |

> **贡献者注意**：即使你在 GitHub 上有 `main` 的写权限，也**不要直接推**。
> 走分支 + PR，维护者才能在你合并前跑一遍验收。

---

## 1. 这是什么

一个数学可视化静态站。零后端、纯静态产物，部署在一台 Caddy 上。
运行时依赖只有一个 KaTeX（按需加载）。

| 项 | 值 |
| --- | --- |
| 构建 | Vite 7 |
| 语言 | TypeScript 5（`strict`） |
| 框架 | **无**（不引 React/Vue，手写 DOM） |
| 运行时依赖 | **1**（只有 KaTeX，且按需加载） |
| 样式 | 原生 CSS + 设计令牌，无预处理器 |
| 公式 | KaTeX（按需加载，仅可视化页） |
| 路由 | 手写 History API |
| 主包产物 | ≈ 81 KB JS（gzip 28 KB）+ 35 KB CSS（gzip 8 KB） |
| 按需产物 | KaTeX 262 KB（gzip 78 KB）+ 30 KB CSS，仅可视化页下载；三维页另有自己的 chunk（边缘分布 ≈ 9 KB） |

> 体积数字会随功能增长，不必照着抠；但**涨得离谱要能解释**（比如有人把
> Three.js 打进了主包）。`npm run build` 会直接打印这些数。

**为什么不用框架**：这个站的交互集中在少数几个可视化里，页面结构简单。引框架带来的抽象成本和体积，大于它省下的代码。请保持这个判断——**不要为了写一个可视化就引入 React**。

---

## 2. 一分钟上手

### 取代码

```bash
# 贡献者：fork 之后 clone 你自己的 fork（或直接 clone 上游，见下）
git clone https://github.com/<你的账号>/BetterMath.git
cd BetterMath
git switch -c viz/<slug>        # 从最新的 main 拉分支，见第 12.1 节

# 维护者
git clone https://github.com/LittleFishStars/BetterMath.git
cd BetterMath
```

> 只 clone 上游、不 fork 也可以开发；但提 PR 时需要你的改动在一个能推的分支上，
> 所以实际做法是 fork 一份、clone fork、在那里拉分支。

### 跑起来

```bash
npm install --cache ./.tmp/npm-cache   # 本机 npm 默认缓存路径有问题，必须指定
npm run dev                            # http://127.0.0.1:5178
npm run build                          # tsc --noEmit && vite build
```

> `npm install` 一定要带 `--cache ./.tmp/npm-cache`，否则会因为 `~/.cache/npm` 权限问题失败。

---

## 3. 目录结构

```
src/
├── main.ts                 入口：路由接线、视图切换。**一般不用改**
├── analytics.ts            访问统计（GoatCounter 脚本注入 + 单页路由上报）
├── chapters/
│   ├── data.ts             章节与内容条目的数据源
│   ├── render.ts           章节卡片、内容行的渲染
│   ├── router.ts           History API 路由
│   ├── transitions.ts      首页 ⇄ 章节页的转场
│   └── figures.ts          章节卡片上的小装饰图
├── viz/                    ← 可视化框架
│   ├── types.ts            VizPart / VizContext 契约（务必先读）
│   ├── shell.ts            外壳：舞台、导入语、说明文字、面板栏数
│   ├── timeline.ts         分段进度条 + 播放控件
│   ├── svg.ts              建节点、坐标映射、插值
│   ├── math-text.ts        文本里的 $...$ → KaTeX（按需加载）
│   ├── registry.ts         注册表
│   ├── riemann/            ← 参考实现 A：定积分与黎曼和（4 幕）
│   │   ├── definition.ts   可视化本体
│   │   └── math.ts         纯数学（无 DOM）
│   ├── integrability/      ← 参考实现 B：可积判据（4 幕）
│   │   ├── definition.ts   作为 riemann 的第二部分挂载
│   │   └── math.ts
│   ├── conditional/        ← 参考实现 C：条件分布（**无时间轴**，见第 4 节）
│   │   ├── definition.ts   三栏：3D 联合密度 → 切片 → 归一化
│   │   └── math.ts
│   └── marginal/           ← 参考实现 D：边缘分布（3 幕，**可旋转的三维**，见第 9 节）
│       ├── definition.ts   切片 → 拉直成等长的线 → 连成边缘密度曲线
│       └── math.ts
├── field/                  首页背景的符号场（Canvas）
└── styles/
    ├── tokens.css          设计令牌（颜色/字体/缓动）
    ├── fonts.css           自托管字体
    ├── home.css
    └── chapters.css        章节页 + 可视化页的样式
```

---

## 4. 可视化的运行机制

理解这三层，你就不用重复造轮子：

```
VizShell（外壳）        ← 你不用写
  ├─ 返回链接
  ├─ 舞台布局（左图 + 右侧 N 栏面板）
  ├─ 导入语
  ├─ 说明文字（每幕一句话）
  ├─ Timeline（分段进度条 + 播放/重置/下一节/倍速 + 拖动 + 键盘）
  └─ 调你的 definition
        ├─ mountFigure(host, ctx)   你往 host 里放 SVG / canvas
        ├─ mountPanel(host, ctx)    你往 host 里放滑动条、数值
        ├─ update(t)                每帧：t ∈ [0, 1]
        └─ caption(t)               这一刻该说什么
```

**你只写 definition。** 进度条、播放、键盘、导入语淡出、说明文字淡入，外壳都包了。

外壳通过 `ctx`（`VizContext`）给你三样能力：

| 成员 | 用途 |
| --- | --- |
| `ctx.progress` | 当前进度，只读 |
| `ctx.setProgress(t)` | 反向驱动进度（见第 8.2 节） |
| `ctx.setPanelColumns(n)` | 右侧面板占几栏，见下 |

> `update(t)` 的签名里没有 `ctx`。需要用到它时（比如结论幕声明「这一屏不要面板」），
> 在 `mountPanel(host, ctx)` 里存一份引用再在 `update` 里用。

### 时间模型

`t` 是内部进度 `0..1`。你把它切成若干段，每段给一个**真实秒数**。

```ts
// ❌ 不要这样写：tFrom/tTo 和 seconds 是两套数，改节奏忘改一处就错开
const SEGMENTS = [
  { tFrom: 0,    tTo: 0.2,  seconds: 2.2 },   // 第 1 段
  { tFrom: 0.2,  tTo: 0.62, seconds: 4.2 },   // 第 2 段
  { tFrom: 0.62, tTo: 0.8,  seconds: 2.2 },
  { tFrom: 0.8,  tTo: 1,    seconds: 3.2 },
];
```

进度条上每段的**物理宽度与秒数成正比**——拖到哪儿，看到的就是那一刻，不需要换算。

**推荐只写秒数、让边界自动推**，而不是手写 `tFrom`/`tTo`：

```ts
const SEGMENT_SECONDS = [2.2, 4.2, 2.2, 3.2];

const SEGMENTS = (() => {
  const total = SEGMENT_SECONDS.reduce((sum, s) => sum + s, 0);
  let acc = 0;
  return SEGMENT_SECONDS.map((seconds) => {
    const tFrom = acc / total;
    acc += seconds;
    return { tFrom, tTo: acc / total, seconds };
  });
})();

const KEYFRAMES = [0, ...SEGMENTS.map((s) => s.tTo)];
```

**也可以不要时间轴。** `segments` 传空数组，外壳就不建进度条与播放控件，
只挂载后渲染一次，之后由实现自己响应交互（滑杆、拖拽）：

```ts
return {
  segments: [],      // ← 空数组 = 没有时间轴
  keyframes: [],
  mountFigure(host, ctx) { /* 自己搭三栏、自己接指针事件 */ },
  mountPanel(_host, ctx) { ctx.setPanelColumns(0); },  // 图占满整幅
  update() { /* 不会被连续调用 */ },
  caption() { return '一句话说明'; },                  // 常显，不做淡入
};
```

「条件分布」就是这么写的：它要读者自己拖切片位置、转视角，播放/暂停只会碍事。
其余可视化仍然走时间轴 —— 那是这个站的叙事骨架。

但**「有交互」不等于「没时间轴」**：「边缘分布」同样是可拖拽旋转的三维画面，
它仍然分了 3 幕，因为「把一条曲线拉直成线、再挪到另一个平面上」这个过程
必须一帧一帧地看才成立。拖拽只改变视角、不改变 t，两者不冲突。

两套数分别手写时，改节奏忘改一处就会出问题：进度条的**物理宽度按 `seconds` 分配**，
而播放到的位置由 `t` 决定，两者错开就是「条的宽度和节奏对不上」——
黎曼和一度就是这样（字面量 0.2/0.62/0.8 对 秒数 2.2/4.2/2.2/3.2，按秒数推应是
0.186/0.542/0.729）。现在带时间轴的实现（黎曼和、可积判据、边缘分布）都只写秒数，
改时长只动一个数组。

幕内动画的起止也要从段边界推，不要写 `0.62`/`0.8` 这种字面量：

```ts
const SEG_END = SEGMENTS.map((s) => s.tTo);
const T_KF_FINE = SEG_END[1];

/** 幕内插值：p = 0 落在幕首、1 落在幕尾 */
const inSeg = (from: number, to: number, p: number): number => from + (to - from) * p;
const T_BOUNDS_IN_START = inSeg(T_KF_FINE, SEG_END[2], 0.11);
```

> **要点**：每一帧都必须是合法状态。不要写「拖到一半时特殊处理」——`update(t)` 被连续调用，中间态要能插值出来。这是这个站能拖动的根本原因。

> **播放速度**：`seconds` 写的是 1× 下的真实秒数，但进度条**默认按 0.75× 播放**
> （见 `src/timeline.ts` 的 `DEFAULT_SPEED_INDEX`）。原因：全站单幕中位只有 3.5 秒，
> 而一句 32 字的说明要读 3–4 秒 —— 按 1× 播，眼睛在字和图之间切一次这一幕就过去了。
> 所以写秒数时按「1×」估，实际停留会比它长三分之一；判据仍是**单幕 ≥ 3.5 秒、结论幕 ≥ 5 秒**。

### 面板栏数：不要假设只有一栏

右侧面板**不总是一栏**。外壳按 `ctx.setPanelColumns(n)` 决定：

| n | 效果 |
| --- | --- |
| `0` | 不要面板，图占满整幅 |
| `1` | 常规一栏（默认） |
| `N` | 面板区整体变宽，内部均分成 N 栏 |

多栏时，`mountPanel` 往 host 里 append 多个容器，每个占一栏：

```ts
mountPanel(host, ctx) {
  const left = document.createElement('div');
  const right = document.createElement('div');
  host.append(left, right);        // 各占一栏
  ctx.setPanelColumns(2);
}
```

典型用法是**按幕切换**——结论幕只有一排卡片，右侧读数没有对应物：

```ts
// mountPanel 里存一份，update 里用
ctxRef = ctx;

// update 里
ctxRef?.setPanelColumns(t > T_CONCLUDE ? 0 : 1);
```

调用幂等，每帧调也没关系：外壳只在栏数真的变了才碰 DOM。

> **别自己动布局。** 早期为了「这一屏不要面板」，写过「把面板 opacity 归零
> + 手动收窄 grid 列宽」的补丁，结果宽度为 0 时说明文字退化成**每行一个字**，
> 纵向撑到六百多像素，把整页顶高、进度条直接被挤出屏幕。
> 栏数是外壳的职责，声明意图就够了。

### 暂停点：停在段边界，不要停在淡化中途

`pauseAt` 列出「自动播到这里就停下」的位置。两条约定：

1. **必须是某一幕的结尾**，不是「这一幕淡化到一半」。停在段边界时，进度条那一段正好走满，
   画面也还是这一幕的完整结果，用户按播放才继续。
2. **不要拿「交叉淡化起点」当暂停点**。淡化起点常被写成「边界 − 0.06」，
   用它当暂停点就变成「还没演完就停」。

```ts
// ✅ 暂停点 = 段边界；淡化从边界之后才开始
pauseAt: [SEG_END[0], SEG_END[1], SEG_END[2]],

const T_AB_START = SEG_END[0];          // 淡化排在暂停点之后
const T_AB_END = SEG_END[0] + CROSSFADE;
```

不是每一幕都要停——只停那些「需要用户动手调一调」或「结论要留几秒看清」的幕。
其余让它自然播过去。

---

## 5. 新建一个可视化：完整步骤

假设要做一个叫 `taylor`（泰勒展开）的可视化。

### 步骤 1：建目录

```
src/viz/taylor/
├── math.ts          纯数学，不碰 DOM
└── definition.ts    可视化本体
```

**数学和渲染必须分开**。`math.ts` 里不出现 `document`、`SVG`、颜色。这样数学能被单独测试和复用。

### 步骤 2：写 `definition.ts`

```ts
import { el, scale, smoothstep } from '../svg';
import type { VizContext, VizDefinition } from '../types';
import type { VizSegment } from '../timeline';

// 只写秒数，边界自动推（见第 4 节「时间模型」）
const SEGMENT_SECONDS = [2.4, 5.6];
const SEGMENTS: readonly VizSegment[] = (() => {
  const total = SEGMENT_SECONDS.reduce((sum, s) => sum + s, 0);
  let acc = 0;
  return SEGMENT_SECONDS.map((seconds) => {
    const tFrom = acc / total;
    acc += seconds;
    return { tFrom, tTo: acc / total, seconds };
  });
})();
const KEYFRAMES = [0, ...SEGMENTS.map((s) => s.tTo)];

// 坐标映射：数学坐标 → 屏幕坐标。一次定义，处处可用。
const xToPx = scale([-2, 2], [74, 700]);
const yToPx = scale([-2, 2], [348, 58]);   // 注意 y 是反的

export function createTaylorViz(): VizDefinition {
  let curveLayer: SVGGElement;
  let panelEl: HTMLElement;

  const captionFor = (t: number): string => {
    if (t < 0.3) return '用多项式去逼近一条曲线。';
    return '项数越多，贴合的范围越宽。';
  };

  return {
    segments: SEGMENTS,
    keyframes: KEYFRAMES,
    intro: '这条曲线没有初等表达式，但可以用多项式一点点逼近它。',

    mountFigure(host, ctx) {
      const svg = el('svg', {
        class: 'viz__plot',
        viewBox: '0 0 720 420',
        role: 'img',
        'aria-label': '泰勒展开逼近示意图',
      });
      curveLayer = el('g', { class: 'viz__curve-layer' });
      svg.append(curveLayer);
      host.append(svg);
    },

    mountPanel(host, ctx: VizContext) {
      panelEl = document.createElement('div');
      panelEl.className = 'viz__panel-a';
      panelEl.innerHTML = `
        <label class="viz__n-label" for="viz-terms">项数 n</label>
        <div class="viz__n-row">
          <input class="viz__n-range" id="viz-terms" type="range"
                 min="1" max="12" step="1" value="3">
          <output class="viz__n-value" for="viz-terms">3</output>
        </div>
      `;
      host.append(panelEl);
      // 面板交互 → 反向驱动进度（见第 8 节）
    },

    update(t) {
      const opacity = smoothstep(0, 0.15, t);
      curveLayer.style.opacity = String(opacity);
      // 重画你的图形
    },

    caption: captionFor,

    // 可选：播到这一幕结尾自动停下（见第 4 节「暂停点」）
    // pauseAt: [SEGMENTS[0].tTo],
  };
}
```

写完之后对一遍三件事，它们最容易被忘：

- **暂停点**（`pauseAt`）—— 哪几幕需要用户停下来动手？停的位置是段边界吗？
- **面板栏数**（`ctx.setPanelColumns`）—— 有没有「这一屏不该有面板」的幕？
- **淡化与暂停的先后** —— 淡化是不是排在暂停点之后？（见第 4 节）

### 步骤 3：注册

`src/viz/registry.ts`：

```ts
// 代码量小（几百行以内）：静态 import，跟着主包走
import { createTaylorViz } from './taylor/definition';

export const VISUALS: Record<string, VizEntry> = {
  riemann: { load: () => createRiemannViz() },
  taylor:  { load: () => createTaylorViz() },   // ← 加这一行
};
```

**代码量大、或带三维/Canvas 重绘的实现，用动态 import 切成独立 chunk**，
别让它们进主包（主包基线 81 KB，一页三维就 9 KB，很容易被撑大）：

```ts
  marginal: {
    load: () => import('./marginal/definition').then((m) => m.createMarginalViz()),
  },
```

判断标准：`npm run build` 打印的 `dist/assets/index-*.js` 没有变大，
而多出一个 `definition-*.js` —— 就对了。

### 步骤 4：挂到内容条目上

`src/chapters/data.ts`：

```ts
export const CHAPTER_CONTENTS = {
  'mathematical-analysis': [
    { id: 'riemann-integral', title: '定积分与黎曼和', ..., visual: 'riemann' },
    // 加一条，visual 的值就是 registry 里的键
    { id: 'taylor-series', title: '泰勒展开', description: '用多项式逼近曲线', visual: 'taylor' },
  ],
};
```

**搞定。** 路由 `/chapters/mathematical-analysis/taylor-series` 自动可用，返回、Esc、转场都继承。

---

## 6. 设计规范

### 6.1 配色：只有蓝

**这是硬约束。** 全站是蓝色系，不要引入红/绿/紫作为主色。

令牌分三层（`src/styles/tokens.css`）：

```
1. 原始色板    --bm-blue-500          只在这里出现十六进制
2. 透明度阶梯  --bm-brand-a18         品牌色的常用透明度档
3. 语义别名    --bm-accent            写样式时只用这一层
```

**语义色**（写样式用这些）：

| 令牌 | 值 | 用途 |
| --- | --- | --- |
| `--bm-bg-canvas` | `#f7faff` | 页面底色（冷白） |
| `--bm-bg-tint` | `#eef4fc` | 次级底色 |
| `--bm-bg-surface` | 品牌蓝 5% | 卡片 / 面板 |
| `--bm-fg-strong` | `#1b2739` | 标题 |
| `--bm-fg-default` | `#3b4a61` | 正文 |
| `--bm-fg-muted` | `#5a6b82` | 辅助文字、轴标签 |
| `--bm-accent` | `#1c6fc4` | 强调色 |
| `--bm-stroke-soft` | 品牌蓝 12% | inset 高光 |
| `--bm-gradient-title` | 亮蓝→靛蓝→海军蓝 | 大标题渐变 |

**透明度阶梯**（`--bm-brand-a05` … `--bm-brand-a55`）：
数字就是透明度百分比。`--bm-brand-a18` = `rgb(28 111 196 / 0.18)`。
另有 `--bm-ink-a*`（深海军蓝，做阴影）与 `--bm-fg-a*`（文字色，做轴与刻度）。

**图表专用**（可视化页一律用这些，不要写裸 rgba）：

| 令牌 | 用途 |
| --- | --- |
| `--bm-chart-line` | 曲线 |
| `--bm-chart-dot` | 曲线端点 |
| `--bm-chart-area` | 曲线下的底纹 |
| `--bm-chart-fill` | 主数据（实心矩形） |
| `--bm-chart-outline` | 次级数据（虚线描边） |
| `--bm-chart-axis` | 坐标轴 |
| `--bm-chart-tick` | 刻度 |
| `--bm-chart-divider` | 分割点 |
| `--bm-chart-gap` | 误差区（暖色） |

**图表内的层次用「蓝色的深浅」表达，不要用不同色相。**

### 6.2 唯一的例外：暖色 = 「误差 / 问题」

当你要表达「这里不对 / 还差多少」时，用琥珀色：

| 令牌 | 用途 |
| --- | --- |
| `--bm-chart-gap` | 误差区填充 |
| `--bm-status-warning-surface` | 误差条轨道 |
| `--bm-status-warning` | 误差数字（`#b96c22`） |
| `--bm-meter-warn` | 误差条渐变（暖） |
| `--bm-meter-ok` | 收敛后的渐变（蓝） |

**只在这种情况下用暖色**。它不是装饰色，是状态色。黎曼和里「矩形没盖住的那道缝」就是它。

### 6.3 字体

| 用途 | 字体 | 说明 |
| --- | --- | --- |
| 品牌字 / 首页大标题 | `--bm-font-display`（Send Flowers） | **只用于英文**。中文没有这个字形，会掉回系统字体，很丑 |
| 正文 / 标签 | `--bm-font-sans`（Inter + 系统中文字体） | 数字用 `font-variant-numeric: tabular-nums`，避免跳动 |

**图表里的字号阶梯**：

| 令牌 | 值 | 用途 |
| --- | --- | --- |
| `--bm-font-size-caption2` | 11px | 轴标题 |
| `--bm-font-size-caption1` | 12px | 轴刻度、小标签 |
| `--bm-font-size-body1` | 14px | 正文、说明文字 |
| `--bm-font-size-body2` | 16px | 强调正文 |
| `--bm-font-size-subtitle1` | 20px | 小标题 |
| `--bm-font-size-title2` | 28px | 区块标题 |
| `--bm-font-size-display` | 40px | 首页大标题 |

字重 `--bm-font-weight-{regular,medium,semibold}`（400/500/600），
行高 `--bm-line-height-{tight,normal,relaxed}`（1.25/1.55/1.72）。

数字统一加 `font-variant-numeric: tabular-nums`，避免跳动。

### 6.4 形状：不要画框

**这是用户明确的审美偏好，违反会被打回。**

- ❌ 不要给卡片/面板/图表元素加 `border`
- ✅ 要区分层次，用**填充色阶**：`--bm-bg-surface`（5%）→ `--bm-brand-a12` → `--bm-brand-a18`
- ✅ 需要边界感时，用 `box-shadow: inset 0 0 0 1px var(--bm-stroke-soft)` 或者干脆不用
- ✅ 圆角统一偏大：卡片用 `--bm-radius-xl`（20px），小控件用 `--bm-radius-circular`
- ✅ 阴影**只给浮层**（下拉、弹层），静态元素不加阴影

### 6.5 动效：克制

| 场景 | 时长令牌 | 曲线令牌 |
| --- | --- | --- |
| 视图切换 | `--bm-duration-slower`（400ms） | `--bm-ease-out` |
| 元素进场 | `--bm-duration-slow`（300ms） | `--bm-ease-decelerate` |
| 元素退场 | `--bm-duration-fast`（150ms） | `--bm-ease-accelerate` |
| 数值变化 | `--bm-duration-faster`（100ms） | `linear` |
| 悬停反馈 | `--bm-duration-normal`（200ms） | `--bm-ease-standard` |

- 位移幅度小：`translateY(10px)` 级别，不要飞入飞出
- **不要做**：视差、弹跳、旋转入场、文字逐字动画
- 必须响应 `prefers-reduced-motion`（`tokens.css` 已把时长压到 0.01s，但你自己写的 `requestAnimationFrame` 循环要自己判断）

### 6.6 图标

**多用图标代替文字**（用户偏好）。

- 优先用 **SVG 内联**，`stroke-width: 2`、`stroke-linecap: round`、`viewBox="0 0 24 24"`
- 尺寸档：16 / 17 / 20 / 24
- 不要混用填充型和线型图标
- 不引图标库（会加体积），手写 path 即可

### 6.7 尺寸令牌

**间距**（4px 基准，不要写 13px 这种值）：

| 令牌 | 值 | 常见用途 |
| --- | --- | --- |
| `--bm-space-1` | 4px | 图标与文字之间 |
| `--bm-space-2` | 8px | 紧凑间距 |
| `--bm-space-3` | 12px | 列表项内 |
| `--bm-space-4` | 16px | 卡片内边距 |
| `--bm-space-5` | 24px | 区块之间 |
| `--bm-space-6` | 32px | 大区块 |
| `--bm-space-8` | 48px | 页面级留白 |

**圆角**：

| 令牌 | 值 | 用途 |
| --- | --- | --- |
| `--bm-radius-sm` | 4px | 小标签 |
| `--bm-radius-md` | 8px | 输入框 |
| `--bm-radius-lg` | 12px | 中等面板 |
| `--bm-radius-xl` | 20px | 卡片（默认） |
| `--bm-radius-circular` | 999px | 胶囊、圆形按钮 |

**阴影**（数字是「离页面的高度」，越大越浮）：

| 令牌 | 用途 |
| --- | --- |
| `--bm-shadow-2` | 轻微抬起 |
| `--bm-shadow-4` | 卡片悬停 |
| `--bm-shadow-8` | 下拉菜单 |
| `--bm-shadow-16` | 弹层 |
| `--bm-shadow-28` | 模态框 |

**只在浮层上用阴影**，静态元素不加。

**描边**：`--bm-stroke-thin`（1px）、`--bm-stroke-thick`（2px）。
项目不用 `border` 画框，这两个只给 inset 高光与图表线条。

---

## 7. 叙事设计：幕数可变，但必须是因果链

**这是这个站的灵魂，比代码风格更重要。**

一个数学可视化不该是「一张可拖动的图」，而应该是一条**因果链**：

```
问题 → 笨办法 → 改进 → 严格化 → 结论
```

这是**通用骨架**，不是必须五幕。同一套骨架可以压成不同的幕数：

| 幕 | 黎曼和（4 幕） | 可积判据（4 幕） | 边缘分布（3 幕） |
| --- | --- | --- | --- |
| 问题 | 曲线下的不规则区域，没有面积公式 | 黎曼和给了一个数，但收敛需要条件 | 联合密度是二维曲面，可很多问题只关心其中一个变量 |
| 笨办法 | 只画 1 个矩形，误差 55%（并入问题幕） | 狄利克雷函数：差恒为 1 | 在 y 上等距切几刀，每片截面的面积就是 $f_Y(y_i)$ |
| 改进 | 切细，误差降到 4.6% | 1/√x：上和根本没有有限值 | 把每片曲线拉直成**等长**的线，挪到 $x<0$ 的 $yOz$ 平面上 |
| 严格化 | 上和/下和从两侧夹逼 | ——（并入了问题幕） | ——（面积→线长用同一个标尺，不需要额外一幕） |
| 结论 | n=128，误差 0.6%，这就是定积分 | 有界 + 间断点零测 ⇔ 可积 | 顶点连成的曲线就是 $f_Y(y)$ |

**判断该有几幕的标准**：每一幕都得提供上一幕没有的信息。

「条件分布」是第三种形态：它**没有幕**（`segments: []`），靠读者自己拖滑杆推进 ——
一屏之内三栏同时可见，因果链是「左 → 中 → 右」的空间顺序，不是时间顺序。

可积判据原本是 5 幕，中间那幕讲「达布条件」——画面又是一张黎曼和，
右栏只是把 ε 和 n 再报一遍，和前一幕没有实质差别，所以被删掉、时长并进问题幕。
**两幕画面相同、只换了文字，就该合并。**

反过来也别为了凑数硬加：三幕讲清楚的道理不要拆成五幕。

### 三条写作原则

**1. 先给「差得远」，再给「变好」**

不要让用户一上来就看到完美结果。第一幕要有明显的缺陷，而且这个缺陷要**可视化**（黎曼和里是那道琥珀色的缝）。

**2. 核心量必须有视觉对应**

如果你要讲「误差趋于 0」，那误差就必须在图上看得见——不能只有数字。

**3. 一幕一句话**

`caption(t)` 每幕只返回一句。不要写段落。

**4. 能押注的地方，让他先押一下**

在某一幕演完、下一幕要揭晓之前停一下问一句「你觉得会怎样」，读者再往下看就是**验证**，
而不是「又播了一段」。这是 Mathigon 的分步揭示、以及 Visualization 设计里
「guess before reveal」的做法 —— 先押注，注意力才在。

实现用 `checkpoints`（见第 8.5 节）。不用每页都加：一页一到两处，只加在
「答案就在下一幕的画面上」的地方。问题必须能在下一幕被**画出来**回答，否则就是白问。

---

## 8. 交互规范

### 8.1 进度条已经给你了

不要自己写播放按钮、拖动条、关键帧圆点。`VizShell` 全包了。

你只需要保证 `update(t)` 在任意 `t` 下都能正确渲染。

### 8.2 面板交互要「反向驱动进度」

典型场景：用户在某一幕拖滑动条，但当前进度还没到能看见效果的位置。

```ts
mountPanel(host, ctx) {
  range.addEventListener('input', () => {
    userN = Number(range.value);
    if (ctx.progress < T_WHERE_EFFECT_VISIBLE) {
      ctx.setProgress(T_WHERE_EFFECT_VISIBLE);   // 先把进度推过去
    } else {
      ctx.setProgress(ctx.progress);             // 已在后面，原地重绘
    }
  });
}
```

**踩过的坑**：推到「还没画东西」的那一幕，用户会以为坏了。要推到一个**能让新参数生效**的位置。

### 8.3 状态一致性

一个数值如果同时出现在「图形」「标签」「滑块」三处，**必须由同一个函数驱动**。

黎曼和里是 `currentN(t)`：图形画多少段、标签显示几、滑块停在哪，全读它。

```ts
// ✅ 正确
const n = currentN(t);
drawRects(n);
label.textContent = String(n);
range.value = String(n);

// ❌ 错误：标签读用户设定值，图形读当前值
label.textContent = String(userN);   // 用户看到 8，图上只有 5 段
drawRects(currentN(t));
```

### 8.4 无障碍

- 绘图 `<svg>` 必须有 `role="img"` 和 `aria-label`
- 数值面板容器加 `aria-live="polite"`，让屏幕阅读器感知变化
- 可点元素用 `<button>`，不要用 `<div onclick>`
- 键盘：方向键微调、Home/End 跳首尾、空格播放暂停（外壳已实现，你的自定义控件要自己加）

### 8.5 先猜再看：检查点

在某一幕结尾停一下，问一句、给两三个选项，答完继续播。外壳负责弹卡片、
判对错、给解释，你只写内容：

```ts
return lesson({
  seconds: [...],
  captions: [...],
  // 在第 1 幕（下标 0）结尾提问 —— 只写「第几幕」，边界由 lesson 换算
  checkpoints: [
    {
      atSegment: 0,
      prompt: '把区间从 1 段切成 16 段，露出来的缝会变成原来的多少？',
      options: ['约 1/2', '约 1/4', '约 1/16'],
      answer: 2,                       // 正确项下标
      explain: '每段宽度缩到 1/16，缝的总量也大致按 1/16 缩小。',
    },
  ],
  ...
});
```

三条约定：

1. **问在段边界**，即某一幕演完的那一刻。问在幕中间等于「演一半被打断」。
2. **答案要能被下一幕画出来**。答案是「会缩成点」而下一幕根本没画那个情形，
   就是在骗人 —— 只能问下一幕真会回答的问题。
3. **只拦自动播放**。拖动进度条、点关键帧、按 End 都不会弹卡片；同一处只问一次，
   重播不再追问。用户拖走时卡片自动收起。

`explain` 是答完之后那句话，无论对错都显示（答错时前面加「不对。」）。写「为什么是它」，
不要复述题干。

> 用 `explore` 工厂的页面同样支持：`ExplorePart` 里也有 `checkpoints` 字段。
> 直接实现 `VizPart` 的页面可以写带 `at` 的原始形式（`{ at: t, ... }`），两种都收。

---

## 9. 渲染技术选型

| 场景 | 用什么 | 理由 |
| --- | --- | --- |
| 曲线、矩形、点、标注（≤ 500 个元素） | **SVG** | 真实 DOM，能加 CSS 过渡，天然适配高DPI，可选中 |
| 上千个粒子 / 逐帧重绘 | **Canvas 2D** | SVG 元素多了会卡 |
| 三维曲面、切片、几个侧平面（面片千级以内，视角固定或只需旋转） | **Canvas 2D + 手写正交投影** | 26×26 的网格每帧重绘毫无压力；零依赖、零体积，还能精确控制每个图元的颜色与虚线 |
| 真实光照 / 上万面片 / 需要透视与材质 | **WebGL（Three.js）** | 只有这个量级才值得背 300 KB |

**默认选 SVG。** 现有黎曼和 n=128 时画 256 个矩形，SVG 完全不卡。

### 关于三维

MathBox 试过，**不建议用**（API 有坑、体积 301KB gzip、文档陈旧）。

**先别急着上 Three.js。** 数学可视化里的「三维」绝大多数是：一张曲面、几片切片、
可能还有一个立在旁边的平面 —— 元素总量在一两个数量级内。这种场景用
**Canvas 2D 手写正交投影**更划算：没有依赖、不进主包、每一笔的颜色和虚线都归你控制。
现有的「条件分布」和「边缘分布」都是这么做的（后者是完整的配方，可直接抄）：
`src/viz/marginal/definition.ts`。

配方只有几条，抄过去就能用：

```ts
// ① 投影：yaw 绕 z 转、pitch 俯角。世界坐标 z 朝上，屏幕 y 朝下
const cy = Math.cos(yaw), sy = Math.sin(yaw);
const cp = Math.cos(pitch), sp = Math.sin(pitch);
const project = (x, y, z) => {
  const rx = x * cy - y * sy;
  const ry = x * sy + y * cy;
  return {
    sx: rx,
    sy: ry * sp - z * cp,       // z 越高越靠上
    near: -ry * cp + z * sp,    // 越大越靠近相机
  };
};

// ② 自动取景：把「所有图元的外角点」按当前视角投影，求包围盒再铺满画布
//    旋转时构图才不会跑偏（见 10.14）
let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
for (const [x, y, z] of FRAME_POINTS) {
  const p = project(x, y, z);
  if (p.sx < minX) minX = p.sx;
  if (p.sx > maxX) maxX = p.sx;
  if (p.sy < minY) minY = p.sy;
  if (p.sy > maxY) maxY = p.sy;
}
const PAD = 0.34;
const k = Math.min(w / (maxX - minX + PAD * 2), h / (maxY - minY + PAD * 2));
const ox = w / 2 - ((minX + maxX) / 2) * k;
const oy = h / 2 - ((minY + maxY) / 2) * k;

// ③ 面片按 near 升序画（远的先画）。同一个数组里混放曲面、切片平面、侧墙，
//    排序一次就够，比手工分层省事也更接近正确遮挡
faces.sort((a, b) => a.near - b.near);
```

另外三条经验：

- **白缝**：相邻四边形同色填充会在抗锯齿处留出白线。用同一个颜色再描一次边、
  alpha 压到填充的三成（`face.alpha * 0.28`），缝就没了，也不会糊成一片布。
- **高度场只算一次**：网格顶点的密度值跟 `t` 无关，在模块顶层预采样，`update(t)` 里只做投影。
- **线永远最后画**：曲面上那条截面曲线、面上的线、坐标轴，都在所有面片之后画。
  这样即使排序把某个面判得更近，线条也不会被盖住 —— 它们本来就是「注解层」。

### 可旋转的三维

三个细节，缺一个用户就会觉得「坏了」：

```ts
canvas.addEventListener('pointerdown', (e) => { /* 记起点 + setPointerCapture */ });
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  yaw -= (e.clientX - lastX) * 0.008;
  pitch = Math.min(PITCH_MAX, Math.max(PITCH_MIN, pitch + (e.clientY - lastY) * 0.006));
  render(lastT);                       // ← 用最近的 t 重画，别等外壳下一次 update
});
canvas.addEventListener('dblclick', () => { yaw = YAW0; pitch = PITCH0; render(lastT); });
```

```css
.viz__canvas { cursor: grab; touch-action: none; }   /* 不写 touch-action，手机上拖不动 */
```

- `pitch` 必须夹在 `[PITCH_MIN, PITCH_MAX]`：到 0 画面退化成一条线，到 π/2 变成俯视图。
- 给 `<canvas tabindex="0">` 加方向键监听，键盘也能转；再挂一个**双击复位**——
  否则用户转乱了只能反向拖回去。
- 拖拽只改视角、**不改 `t`**，所以和时间轴不冲突（见第 4 节）。

### 真要 WebGL 时

用 Three.js，并且**必须动态 import**，否则 300KB 会进主包：

```ts
// registry.ts
surface: {
  load: () => import('./surface/definition').then((m) => m.createSurfaceViz()),
}
```

外壳的 `mountFigure(host)` 不假设渲染后端，WebGL canvas 直接塞进去就行。

---

## 10. 常见陷阱

这些都是实际踩过的，写在这里省你时间。

### 10.1 图层位移要「全家桶」

如果某一幕要让整幅图左移，**所有图层**（轴、曲线、矩形、刻度、标签）都必须进同一个 `<g transform>`。

> 黎曼和早期就是这么给右侧文字让位的，后来改成「图形始终在栏内水平居中、不再位移」，
> 那层容器已经删掉。规则本身仍然成立：真要位移，别只移一部分。

```ts
// ❌ 只移了轴和曲线，矩形留在原地 → 错位
shiftWrap.append(grid, curveLayer);

// ✅ 全部进容器
shiftWrap.append(grid, curveLayer, rectLayer, tickLayer, labels);
```

### 10.2 轴标签要跟着轴一起淡入

`0` 和 `a` 这类标签，如果和坐标轴分属两个图层，会出现在「轴还没出现、字先冒出来」的情况。**把它们挂在轴那一层上**。

### 10.3 一个量只用一个定义

黎曼和的误差，一度在看上和时切换成「上和−下和」，结果数字从 4.6% 跳到 9.1%——明明在变准，读数却变差了。

**一个指标从头到尾用同一个公式**。

### 10.4 密集元素要去缝 / 减线

n=128 时，每个矩形留 0.6px 缝，128 条缝会连成竖条纹，整块面积看起来像噪点。

```ts
const seam = n > 48 ? 0 : 0.6;   // 密集时不留缝
```

同理，128 个虚线框会糊成纹理，要么淡化，要么改用轮廓线。

### 10.5 标签放不下就整排不显示

不要「只标中间一个」——中间孤零零一个 `x8` 更奇怪。

```ts
const budget = Math.floor((plotWidth * 0.86) / 20);   // 一个标签约 20px
const showLabels = n <= budget;
```

刻度线始终保留（它标的是位置，和文字是两回事）。

### 10.6 随机要确定性

如果要随机分割/随机采样，**不能用 `Math.random()`**——拖动进度条时每帧重算，图形会不停抖动。

用固定种子的伪随机：

```ts
function makeRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
```

### 10.7 关键帧的状态要固定

`keyframes` 里的每个 `t`，渲染结果必须是确定的。黎曼和的关键帧 1 是「一个矩形」，
那 `currentN(SEG_END[0])`（≈0.186）就必须返回 1，不能返回 2。

### 10.8 公式用 KaTeX，不要硬编码 Unicode

`∫₀ᵃ` 这种写法只在小范围能用。分式、矩阵、上下标一多就会崩。

**现在已接入 KaTeX**：在文本里用 `$...$` 包住表达式即可。

```ts
caption: (t) => '这个极限就是 $\\int_0^a f(x)\\,dx$'
```

- `intro` 和 `caption` 都支持 `$...$`，外壳负责渲染（`src/viz/math-text.ts`）
- **自己搭的界面**（三栏、卡片、每个栏位下方独立成块的推导）外壳管不到：
  用 `renderMathBlock(tex)` 渲染独立公式块、`renderMathText(text)` 渲染混排文本，
  并按 10.18 自己补渲染
- KaTeX 是**按需加载**的：首页和章节页一个公式都没有，不该为它多下载 78 KB
- 没加载完时 `$...$` 会先显示成等宽原文，加载完自动重渲染
- 说明文字只在**原文变化**时重算公式，不会每帧跑一遍

> 背景符号场（`src/field/symbols.ts`）里那些装饰性公式**不要**换成 KaTeX ——
> 它们是画在 canvas 上的纹理，用 KaTeX 渲染 200 个公式会让首页卡死。

### 10.9 段边界和淡化的先后，别互相定义

交叉淡化常被写成「边界前 N 处开始、边界处完成」，看着很自然。但一旦你还想让
「播到这一幕结尾停一下」，这个写法就会出问题：

- 暂停点如果取「淡化起点」，那暂停时进度条那一段才走了 74% —— 用户看着像**没演完就停**
- 暂停点如果取「边界」，那时画面已经淡成一半 —— 用户看到**两张图叠在一起**

正确顺序是**先演完、再淡化**：

```ts
const T_AB_START = SEG_END[0];           // 边界处还是完整的前一幕
const T_AB_END = SEG_END[0] + CROSSFADE; // 之后才淡到下一幕
pauseAt: [SEG_END[0], ...]               // 暂停就停在这个边界
```

唯一的例外是「宁可硬切」的场合（比如反例 → 结论，结论不依赖上一幕的图形）：
把退场窗口压到 0.005，让旧场景几乎瞬间消失、新场景单独渐显。

### 10.10 两个 part 同时在 DOM 里，id 会撞

`VizShell` 会把**所有部分**的图和面板都建好，靠 `is-active` 切换显示。
所以两个 part 里的 `id` 是同一个文档里的 —— 重名时 `<label for>` 会关联到
**排在前面那个**，点标签会激活错误的控件。

```html
<!-- part A -->
<input id="viz-n" type="range">
<!-- part B：必须换个名字 -->
<input id="viz-dn" type="range">
```

`querySelector` 在 `panelEl` 作用域内查是安全的，但 `for`/`aria-labelledby`
这类跨元素引用只认 id，撞了就会静默出错。

### 10.11 别把「隐藏」做成「宽度压到 0」

想隐藏一个容器时，`width: 0` 不是隐藏 —— 里面的**文字会退化成每行一个字**，
纵向高度暴涨（实测一句 30 字的话撑到 639px），把整个布局顶高。

要么 `display: none`（移出布局），要么整块 `visibility: hidden`（保留占位但不可见）。
宽度为 0 只适合「本来就是图标/单字符」的容器。

### 10.12 舞台列宽归样式表，别在 JS 里写内联 grid

外壳按 `ctx.setPanelColumns(n)` 换栏数。早期做法是直接写
`stage.style.gridTemplateColumns = ...` —— 桌面看着没问题，**手机上是坏的**：

- 内联样式的优先级高于媒体查询，窄屏那条「改成单列」的规则永远不生效；
- 右栏的最小宽（`238px`）是硬性的，356px 宽的容器分完只剩 99px 给图；
- 图被压成一条竖缝，导入语退化成**每行一两个字**（截图里的「竖排」）。

正确做法：让 JS 只写变量、不写布局属性。

```ts
// shell.ts
this.stage.dataset.panelCols = String(cols);
this.stage.style.setProperty('--viz-panel-min', `${PANEL_COL_MIN * lanes}px`);
this.stage.style.setProperty('--viz-panel-flex', `${PANEL_COL_FR * lanes}fr`);
```

```css
/* chapters.css */
.viz__stage {
  --viz-panel-min: 238px;
  --viz-panel-flex: 0.7fr;
  grid-template-columns: minmax(0, 2.15fr) minmax(var(--viz-panel-min), var(--viz-panel-flex));
}
.viz__stage[data-panel-cols='0'] { grid-template-columns: minmax(0, 1fr); gap: 0; }

@media (max-width: 40rem) {
  .viz__stage,
  .viz__stage[data-panel-cols],
  .viz__stage[data-panel-cols='0'] { grid-template-columns: minmax(0, 1fr); }
}
```

判断标准：**用 `getComputedStyle(stage).gridTemplateColumns` 检查**，
窄视口下必须只有一个值（单列）、宽视口下是两段（`xxxpx 238px`）。

### 10.13 窄屏读不出的插图，用「两套 SVG 布局 + 媒体查询」

画在 SVG 里的卡片、表格、并排缩略图，窄屏下会被整体等比缩小 ——
三张 178 宽的卡片挤进 356px，14px 的字只剩 6px，屏幕上根本读不出来。

这时**不要**用 JS 监听 resize 重排：断点来回拖会闪，还要管监听器与销毁时机。
更省事的做法是两套布局同时画进 DOM，靠 CSS 决定显示哪套：

```ts
function buildSummary(): SVGGElement {
  const g = el('g', { class: 'viz__summary' });
  g.append(buildSummaryRow(CARDS), buildSummaryStack(CARDS));  // 横排 / 竖排
  return g;
}
```

```css
.viz__summary--stack { display: none; }

@media (max-width: 40rem) {
  .viz__summary--row { display: none; }
  .viz__summary--stack { display: inline; }
}
```

竖排那套的卡片要**更宽更矮**，字号按 viewBox 单位放大（26 / 20，缩到 356px 时
仍有 12 / 9px）。多出来的图元是几十到一两百个，静态 SVG 里不构成负担。

### 10.14 能旋转的三维，取景必须跟着视角走

写死一套 `VIEW_W`/`VIEW_H`/`CENTER`（或固定 `viewBox`）只对**不动的**三维成立。
一旦 `yaw` 能拖，元素就会甩出画布：转到某个角度曲面被裁掉一角，再转回来又缩得很小。

正确做法是「每帧按当前视角求包围盒」（配方见第 9 节）：把曲面四角、峰顶、
侧立平面的四角固定成一份 `FRAME_POINTS`，投影后取 min/max，再由它算缩放与原点。

代价是旋转时缩放会轻微变化 —— 但它是**连续的**（yaw 连续、包围盒连续），
看起来像透视，不会跳。别为了「缩放恒定」去写死视野：那样必然在某个角度裁切。

> 顺带一条：`update(t)` 和 `ResizeObserver` 必须调用**同一个** `render(t)`。
> 各自算一套取景，窗口一缩放大就会看到构图闪一下。

### 10.15 半透明面片会叠成灰块

5 张切片平面各填 0.1 的蓝，叠在屏幕上就是 0.5 的灰 —— 曲面被压成一块脏斑。
切片数调到 9 时更明显，整张图会「发霉」。

两条对策，一起用：

- 这类**辅助平面**不填充，只画虚线框（填充量归零，形状靠轮廓表达）；
- 轮廓的 alpha 随同类元素个数稀释：`Math.min(1, 5 / n)`。否则 9 刀的虚线框
  比真正的主角（曲线、线长）还抢眼。

同理，`ctx.stroke()` 描边消白缝时，alpha 要压到填充的三成 —— 用满值会把
26×26 的网格织成一块布（第 9 节配方里的 `face.alpha * 0.28`）。

### 10.16 段边界这一刻，归前一幕

`caption(t)` 写成 `if (t < T_S1) return '第一幕';` 时，`t` **正好等于** `T_S1`
（暂停点、关键帧都落在这个值上）会走 else，显示成下一幕的解说 ——
用户停在「几刀都切好了」的画面，却读到「把曲线拉成线」。

边界一律归前一幕，并留一点浮点余量：

```ts
if (t <= T_S1 + 1e-9) return '联合密度是一座曲面……';
if (t <= T_S2 + 1e-9) return '每片的面积是……';
```

### 10.17 面板是操作控件，就别做淡入

「面板跟着某一幕淡入」在宽屏好看，窄屏会露馅：`opacity: 0` **仍占着布局高度**，
屏幕下方空出一大块，进度条被推远。带滑杆/开关的面板应该从一开始就在。

要控制可点性就用 `pointer-events`，不要靠透明度：

```ts
panelEl.style.pointerEvents = alpha < 0.5 ? 'none' : 'auto';
```

只有「纯读数、没有控件」的面板，淡入才是安全的。

### 10.18 自建布局里的公式，自己调 preloadMath 补渲染

外壳只渲染 `intro`（导入语）和 `caption`（说明文字）这两处。凡是**自己搭的界面**
——比如「条件分布」的三栏、每栏下方那块独立公式——KaTeX 到没到货外壳不知道，
挂载那一刻几乎总是还没到，公式会一直停在下图的兜底态：

```
f_{X,Y}(x,y)=\frac{1}{2\pi\sqrt{1-\rho^{2}}}   ← 等宽原文，不是排版公式
```

挂载时把待渲染的节点收进数组，`preloadMath()` 到货后**一次性**补渲染：

```ts
const pendingFormula: Array<{ node: HTMLElement; tex: string }> = [];
// …建节点时 push 进去，然后：
void preloadMath().then(() => {
  for (const item of pendingFormula) item.node.innerHTML = renderMathBlock(item.tex);
});
```

两个细节：

- **只补一次**。公式不随 `t` 变，别把它放进 `update(t)` —— 每帧跑 KaTeX 是 10.8
  明令禁止的事。
- 公式容器开横向滚动时要**同时** `overflow-y: hidden`：只写 `overflow-x: auto`
  会连纵向滚动条一起占位，公式旁边凭空多出一对上下箭头。

### 10.19 媒体查询里的规则，同样受「写在后面者生效」约束

媒体查询**不增加特异性**。窄屏规则和基础规则特异性相同时，谁在文件后面谁赢 ——
和它写在哪个 `@media` 块里没有关系。

实际踩过：`.cond__grid` 的单列规则插在文件**前部**的窄屏块里，而三列的基础样式
追加在**文件末尾** —— 结果手机上仍然是三列，窄屏规则全程没生效。

两种安全写法，选一种并保持全文件一致：

- 每个组件的「基础样式 → 窄屏覆盖」挨着写（BEM 段内自成一块）；
- 或者全站约定：所有 `@media` 块统一放文件末尾，基础样式永远在前。

排查方法照旧是 `getComputedStyle`：窄视口下直接看计算值，别信规则写了就算生效。

### 10.20 公式里的反斜杠，在字符串里必须写两遍

`'$\varphi$'` 在 JS 里不是「反斜杠 + varphi」，而是**转义**：

| 写法 | 运行时拿到 | 页面显示 |
| --- | --- | --- |
| `'$\varphi$'` | `VT + "arphi"` | `▯arphi` |
| `'$\mathbb{Q}$'` | `"mathbb{Q}"` | 斜体 `m a t h b b Q` |
| `'$\\varphi$'` | `"\varphi"` | `φ`（正确） |

两类都很糟：前者直接乱码，后者**不报错**、只是静默渲染成错的符号，靠读代码几乎发现不了。
`formula:` 字段是裸 TeX（整串交给 `renderMathBlock`），同样要写 `\\frac`。

全站曾一次性查出 154 处（30 个文件）。现在由 `scripts/check-math.mjs` 把关：

```bash
npm run check:viz     # 覆盖检查 + 公式检查
```

它走 TypeScript AST 取字符串的**运行时值**，既检查「能不能被 KaTeX 渲染」，
也检查「`$...$` 里有没有落单的反斜杠」。**提交前跑一遍。**

### 10.21 抽象结构不要画坐标轴

图论、集合、关系、真值表这类对象没有「坐标」。画了刻度，读者会以为顶点有坐标 ——
`dm-graph` 早期就是这样：x 轴 1–8、y 轴 1–5 和顶点编号叠在一起，纯噪音。

只在「量」的关系上画轴（曲线、函数、分布）。抽象结构靠**位置 + 标注**表达关系。

---

## 11. 验收清单

**贡献者在提 PR 前逐项过一遍**，维护者审 PR 时也会照着核对。

> 播放/进度条类条目只适用于**带时间轴**的可视化；`segments: []` 的无时间轴页面
> 跳过那一组，改查下面单独列的交互条目。

### 功能

- [ ] **每个**关键帧逐一点击，状态都对（幕数各不相同，别照别人的数）
- [ ] 播放到底，动画连贯、不跳帧
- [ ] 拖动进度条，任意位置都渲染正常（不会白屏/报错）
- [ ] 暂停后进度真的停住
- [ ] 设了 `pauseAt` 的位置：**每处都停在段边界**（进度条那一段正好走满）
- [ ] 「下一节」逐段跳转正常
- [ ] 倍速切换生效
- [ ] 键盘：方向键 / Home / End / 空格
- [ ] 面板上的控件改了，图形**立刻**响应；图形、读数、动画错峰三处一致（见 8.3）
- [ ] 可拖拽旋转的三维：转到任意角度内容都不出框、双击能回默认视角、手机上拖得动
- [ ] **无时间轴的页**（`segments: []`）：没有进度条与播放控件、说明文字常显；
      滑杆/拖拽/键盘后画面即时重绘，窗口缩放后 canvas 不糊（`ResizeObserver` 在工作）
- [ ] 需要「不要面板」的幕，图确实占满整幅、内容居中
- [ ] 「上一节 / 下一节」在进度条上方居中；无进度条的节落在进度条的位置
- [ ] 图与面板作为一组在舞台里水平、竖直居中（大屏不贴左）

### 视觉

- [ ] 只用了蓝色系（暖色仅限「误差」语义）
- [ ] 没有 `border`（层次用填充色阶）
- [ ] 圆角统一（卡片 18–22px，控件 999px）
- [ ] 没有多余的阴影
- [ ] 图表内字号符合阶梯（11/12/14）
- [ ] 半透明面片没有叠成灰块（辅助面只描边，见 10.15）

### 适配

- [ ] 390px 宽（手机）：单列，无横向滚动
- [ ] 768px / 1440px / 1920px：布局正常
- [ ] 进度条在窄屏折成两行（外壳已处理，验证一下）
- [ ] 系统开启「减少动态效果」时，动画不刺眼
- [ ] **进度条始终在视口内**（内容变高时最容易把它顶出屏幕）

### 代码

- [ ] `math.ts` 里没有 DOM 相关代码
- [ ] 没有新增运行时依赖（现有只有 KaTeX）
- [ ] `npm run build` 通过（含 `tsc --noEmit`）
- [ ] `npm run check:viz` 通过（覆盖清单 + 公式渲染/反斜杠检查，见 10.20）
- [ ] 主包体积没有明显增长（基线：JS 81KB / gzip 28KB）
- [ ] 代码量大的可视化走了动态 import：主包 `index-*.js` 没涨，多出一个 `definition-*.js`
- [ ] Console 无报错
- [ ] 自建布局里的公式有 KaTeX 兜底：未加载时显示等宽原文、到货后补渲染一次（见 10.18）
- [ ] 新增的 `id` 在本 part 内唯一（别和另一个 part 撞）

### 收尾

- [ ] `README.md` 补上这个可视化的说明
- [ ] 删掉 `.tmp/` 下的临时脚本
- [ ] `git status` 干净

---

## 12. 提交：贡献者走 PR，维护者走部署

### 12.1 贡献者：分支 + PR

**不要直接推 `main`。** 即使你在 GitHub 上有写权限——走 PR，维护者才能在合并前跑一遍验收。

```bash
# 1. 同步最新的 main，拉一个分支
git switch main && git pull
git switch -c viz/<slug>

# 2. 开发，然后自检（第 11 节的清单）
npm run build                  # 必须通过，含 tsc --noEmit

# 3. 提交
git add -A
git commit -m "feat: 新增 <主题> 可视化"
git push origin viz/<slug>

# 4. 到 GitHub 开 PR，目标分支 main
```

**分支命名**：

| 类型 | 格式 | 例子 |
| --- | --- | --- |
| 新可视化 | `viz/<slug>` | `viz/taylor` |
| 修 bug | `fix/<简述>` | `fix/label-overlap` |
| 改文档 | `docs/<简述>` | `docs/deploy-notes` |
| 重构 | `refactor/<简述>` | `refactor/split-timeline` |

`<slug>` 用小写字母、数字、连字符，和 `src/viz/<slug>/` 目录名、`registry.ts` 里的键保持一致。

**commit 前缀**沿用现有的：`feat:` / `fix:` / `refactor:` / `docs:` / `chore:`。

**PR 描述里必须写**：

1. 这个可视化要讲清楚的道理（一句话）
2. 一共几幕、每一幕各是什么（幕数不固定，说清你自己的切法）
3. 关键帧截图——至少「笨办法」和「结论」两幕
4. 第 11 节验收清单的勾选情况
5. 主包体积有没有变化（`npm run build` 会打印，基线 JS 81 KB / gzip 28 KB）

**贡献者不要做的事**：

- ❌ 不要跑 `scripts/deploy.sh`（会直接改线上）
- ❌ 不要动 `main` 分支
- ❌ 不要改 `scripts/deploy.sh` 里的服务器地址
- ❌ 不要新增运行时依赖（现有只有 KaTeX；要引新的先开 issue 讨论）

### 12.2 维护者：审阅与部署

**审 PR 至少做三件事**：

1. **本地跑一遍**：`git switch <分支> && npm run dev`，每个关键帧逐一点过去，拖一遍进度条
2. **看体积**：`npm run build`，对比基线（JS 81 KB / gzip 28 KB）。涨得离谱要问原因（比如有人把 Three.js 打进了主包）
3. **看风格**：对照第 6 节——有没有画框、有没有非蓝色、动效是不是太花

三项都过再合并。

**合并后部署**：

```bash
git switch main && git pull
npm run build                # 构建 + 类型检查
bash scripts/deploy.sh       # 构建 → 产物检查 → rsync 到服务器 → 健康检查
```

`deploy.sh` 会做几件事：
1. `npm run build`
2. 检查产物非空
3. `rsync --delete` 到 `root@172.24.0.1:/var/www/bettermath`
4. 修正属主
5. 用 `--resolve` 绕过 Cloudflare 打源站，检查首页、`/chapters`、各内容页返回 200

线上是 **Cloudflare → Caddy → 静态目录**，站点配置在服务器的
`/etc/caddy/sites/41-math.caddy`（仓库内副本 `deploy/41-math.caddy`）。
那一边只有维护者会动，改完要 `caddy validate` + `systemctl reload caddy`。

**新增了路由就要更新自检列表**（`scripts/deploy.sh` 里的 `for route in ...`），否则线上 404 不会被发现。

> 这一条是维护者的责任：PR 里加了新可视化，`deploy.sh` 的自检数组要跟着加一条
> `/chapters/<章节>/<内容>`，否则部署成功但页面 404，健康检查也发现不了。
>
> 例：新增「边缘分布」时补的是 `/chapters/probability/marginal-distribution`，
> 这一行单独提交一次（`chore(deploy): ...`）再跑部署。

---

## 13. 给 AI 的提示词模板

如果你是用 AI 来做，把下面这段连同本文档一起给它：

```
请按 AGENTS.md 的规范，为 BetterMath 制作一个可视化页。

主题：<数学主题>
要讲清楚的道理：<一句话>
幕数规划（3~5 幕，按「每幕都要有新信息」自己定，不必凑五幕）：
  0 问题  ——
  1 笨办法 ——
  2 改进  ——
  3 严格化 ——（可省）
  4 结论  ——

技术要求：
- 新建 src/viz/<slug>/{math.ts, definition.ts}
- 数学与渲染分离，math.ts 里不碰 DOM
- 用 SVG 渲染（除非元素超过 500 个；三维见 AGENTS.md 第 9 节，优先 Canvas 2D 手写正交投影）
- 在 registry.ts 和 data.ts 各加一行注册
- 不新增运行时依赖（KaTeX 已接入，公式直接写 $...$）
- 每帧状态由 update(t) 连续插值，不要为中间态写特例
- 需要旋转/拖拽时，交互只改视角或参数、不改 t；面板控件要能反向驱动进度
- 分段只写秒数、让 t 边界自动推（见 AGENTS.md 第 4 节）
- 需要暂停的幕用 pauseAt，位置必须落在段边界
- 结论幕这种「不要右栏」的画面用 ctx.setPanelColumns(0)

交付要求：
- 在一个新分支上提交，不要推 main（见 AGENTS.md 第 12.1 节）
- 跑完 AGENTS.md 第 11 节的验收清单，逐条如实勾选
```

---

## 附：关键文件速查

| 想改什么 | 改哪里 |
| --- | --- |
| 配色 | `src/styles/tokens.css` |
| 可视化页的通用样式 | `src/styles/chapters.css` 里的 `.viz*` 段 |
| 进度条行为 | `src/viz/timeline.ts` |
| 外壳布局 | `src/viz/shell.ts` |
| 可视化接口 | `src/viz/types.ts` |
| 公式渲染（行内 / 独立块） | `src/viz/math-text.ts` |
| 注册可视化 | `src/viz/registry.ts` |
| 内容条目 | `src/chapters/data.ts` |
| 路由 | `src/chapters/router.ts` |
| 面板栏数 / 舞台网格 | `src/viz/shell.ts` 的 `applyPanelColumns` |
| 三维配方（投影 / 自动取景 / 旋转） | `src/viz/marginal/definition.ts` |
| Caddy 站点配置 | `deploy/41-math.caddy`（服务器上同名文件为准） |
| 访问统计（GoatCounter） | `src/analytics.ts`（脚本注入 + 每次路由切换上报） |
| 部署 | `scripts/deploy.sh`（**仅维护者**） |

**提 PR 前**：确认你的分支名符合第 12.1 节的规范，PR 描述里带上了关键帧截图和验收清单。
