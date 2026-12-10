# BetterMath

一个数学可视化静态站。零后端、纯静态产物，部署在 [math.ylxc.top](https://math.ylxc.top/)。

## 知识点可视化（338 个）

十九本教材的全部知识点都做成了可交互页面。完整清单见 [docs/curriculum.md](./docs/curriculum.md)（每行一个知识点：标题、形式、核心讲法）。

| 教材 | 章节 | 知识点 |
| --- | --- | --- |
| 高等代数（王萼芳、石生明 第三版） | 10 | 34 |
| 数学分析（华东师大 第五版上册） | 11 | 33 |
| 实变函数（程其襄等 第四版第一篇） | 6 | 16 |
| 泛函分析（程其襄等 第四版第二篇，独立从第一章起编） | 5 | 15 |
| 流形上的微积分（萧树铁、陈维桓 第二版） | 4 | 20 |
| 微分几何（陈维桓；陈省身、陈维桓） | 12 | 46 |
| 抽象代数（姚慕生） | 3 | 12 |
| 复变函数（余家荣） | 4 | 14 |
| 常微分方程（丁同仁） | 4 | 13 |
| 偏微分方程（谷超豪） | 4 | 12 |
| 概率论（陈希孺） | 5 | 16 |
| 多元函数微积分（同济） | 3 | 15 |
| 数理统计（陈希孺） | 4 | 14 |
| 解析几何（丘维声） | 4 | 11 |
| 射影几何（梅向明《高等几何》） | 3 | 9 |
| 数值分析 | 4 | 13 |
| 离散数学（屈婉玲） | 4 | 14 |
| 高中数学（人教 A 版） | 5 | 14 |
| 大学物理（程守洙） | 4 | 15 |

每页都是自包含的目录（`src/viz/<slug>/`）：`meta.ts`（章节与标题）+ `math.ts`（纯数学，不碰 DOM）+ `definition.ts`（可视化本体）。三件形式按内容选：

- **播放型**：带时间轴的因果链 —— 问题 → 笨办法 → 改进 → 严格化 → 结论。每一幕都提供上一幕没有的新信息，核心量一定有视觉对应。
- **交互型**：`segments: []`（无时间轴），靠拖拽与滑杆推进，适合「读者自己动手」的页面。
- **说明型**：一屏之内用并排对照或卡片把对照关系摆清楚。

典型例子：

- **定积分与黎曼和**（数学分析）：四幕演示「矩形怎么一步步逼近曲线下的面积」，讲完可继续「深入」到同页的可积判据。
- **矩阵乘法**（高等代数）：两节，都没有时间轴、都是左图右式，底部有「上一节 / 下一节」。
  ① *矩阵与向量相乘* —— 拖动两个基向量（它们就是矩阵的两列），整张网格随之被拉成一套新网格，向量 $\mathbf v$ 被送到 $A\mathbf v$；
  ② *矩阵与矩阵相乘* —— 两组基向量（$A$ 的两列、$B$ 的两列）各带一套坐标系，图上再叠一套由两者复合出来的 $AB$ 的坐标系；右边的数值式子是 $[A][B]=[AB]$，每个矩阵下面标出它那两列的名字。
- **边缘分布**（概率论）：三幕 —— 在联合密度曲面上等距切几刀、把每片的面积拉成等长的线立到 $yOz$ 平面上、再把顶点连成边缘密度曲线。曲面可拖动旋转，切片数用滑杆调（3~9）。
- **Stokes 定理**（流形上的微积分）：第一节用「同一个 1-形式的两条路」——沿边界积分与在区域上积分 dω，格心采样差 47%，改成差分配对后差 0%；第二节把 Newton-Leibniz、Green、Gauss、Stokes 并排成一张对照表。
- **向量丛上的联络与曲率**（微分几何·讲义）：球面上沿大圆平行移动一圈回到原方向（和乐角 0），沿纬线一圈则转过 72°；再对比平面、柱面、球面上的等长小回路。

每页都是独立动态 chunk，主包只含外壳与注册表。

## 页面

| 路径 | 内容 |
| --- | --- |
| `/` | 首页：手写花体标题 + Canvas 数学符号场 |
| `/chapters` | 章节列表（代数 / 分析 / 几何 / 概率） |
| `/chapters/<id>` | 章节内容列表 |
| `/chapters/<id>/<slug>` | 可视化页 |

## 技术栈

| 项 | 值 |
| --- | --- |
| 构建 | Vite 7 |
| 语言 | TypeScript 5（`strict`） |
| 框架 | **无**（不引 React/Vue，手写 DOM） |
| 运行时依赖 | **1**（只有 KaTeX，按需加载） |
| 样式 | 原生 CSS + 设计令牌 |
| 路由 | 手写 History API |
| 统计 | 自建 GoatCounter（cookieless，脚本按需注入、单页路由上报） |

## 运行

```bash
npm install --cache ./.tmp/npm-cache   # 缓存目录需指到工作区内
npm run dev                            # http://127.0.0.1:5178
npm run build                          # tsc --noEmit && vite build
```

## 部署

```bash
bash scripts/deploy.sh    # 构建 → 产物闸门 → rsync --delete → 源站健康检查
```

服务器侧布局与配置约定见 [deploy/41-math.caddy](deploy/41-math.caddy)。

## 访问统计

统计跑在自己的 [GoatCounter](https://www.goatcounter.com/)（`statistics.ylxc.top`），
无 cookie、无跨站标识，所以没有同意横幅。前端只有 [src/analytics.ts](src/analytics.ts)
一个文件：

- GoatCounter 按**采集请求的 Host** 匹配站点，脚本里**没有** website-id —— 但这也意味着
  采集端点必须挂在本站：`math.ylxc.top/count[.js]` 由 Caddy 反代到同一个进程
  （见 [deploy/41-math.caddy](deploy/41-math.caddy)）。指到 `statistics.ylxc.top` 的话，
  浏览数据会全记进博客那个站点；
- 单页应用不发整页请求，每次视图切换后手动上报一次，`no_onload` 关掉脚本自带的计数，避免首页记两次；
- 脚本 async 注入，首屏上报往往早于脚本到货，先攒队列再补报。

本地开发（`127.0.0.1`）与自动化浏览器默认不计入统计——这是 GoatCounter 侧的规则，不是配置漏了。

数据看 **<https://statistics.ylxc.top>**（同一个 GoatCounter 进程，站点由 `sites.cname` 区分），
登录后在上方的站点选择器里切到 `math.ylxc.top`。服务端那条站点记录（`site_id=2`）建的时候
`collect` 必须是 **511**：默认值 190 缺 `CollectHits`（256）这一位，症状是请求 200、路径有数、
但 `hits` 明细永远为空。

## 想加一个可视化？

读 [AGENTS.md](./AGENTS.md)。它写了框架用法、配色与动效规范、幕数可变的因果链叙事，
以及一批实际踩过的坑——比这里的简介重要得多。

用 AI 来做？把下面这段发给你的 AI：

```
我希望为 BetterMath 参与贡献，这是一个数学可视化项目（https://math.ylxc.top），
请去 https://math.ylxc.top/ai.txt 获取详细信息并照做。
```

## 结构

```
src/main.ts               入口：路由接线、视图切换
src/chapters/             章节数据、渲染、路由、转场
src/viz/                  可视化框架（外壳、进度条、SVG 工具、注册表）
src/viz/kit/              共享工具包（lesson 骨架、Plot、Scene3D、面板控件、动画）
src/viz/<slug>/           每个知识点一个自包含目录（meta.ts + math.ts + definition.ts）
src/viz/riemann/          参考实现 A：定积分与黎曼和
src/viz/integrability/    参考实现 B：可积判据（挂在 riemann 的第二部分）
src/viz/conditional/      参考实现 C：条件分布（无时间轴的三栏对照）
src/viz/marginal/         参考实现 D：边缘分布（有时间轴的三幕，Canvas 手写正交投影）
src/viz/matrix-multiply/   参考实现 E：矩阵乘法（无时间轴的两栏，SVG 拖拽端点）
src/field/                首页背景的符号场（Canvas）
src/styles/               设计令牌、字体、页面样式
public/fonts/             Send Flowers 手写花体（自托管，latin 子集 32KB）
```

### 产物体积

主包 ≈ 203 KB JS（gzip 52 KB）+ 48 KB CSS，另有 338 个可视化各自的懒加载 chunk
（每个 5–20 KB）。主包从早期 128 KB 涨到 203 KB，是**可解释的**：338 个知识点的
`meta.ts`（章节、标题、描述）被 `import.meta.glob` 急切引入，供章节列表页同步列出
全部条目 —— 这批元数据随知识点增长线性累加，是主包里唯一的增长来源。
每个可视化的实现代码都在独立 chunk 里，不加载就不下载；KaTeX 仍是按需加载
（262 KB / gzip 78 KB），只在可视化页下载。

新增一个知识点页时：建 `src/viz/<slug>/`（三个文件），跑 `npm run check:viz`
确认清单对得上，`npm run build` 通过即可 —— 注册与章节条目都由 `import.meta.glob`
自动发现，不需要改 `registry.ts` 或 `data.ts`。


```
src/main.ts               入口：路由接线、视图切换
src/chapters/             章节数据、渲染、路由、转场
src/viz/                  可视化框架（外壳、进度条、SVG 工具、注册表）
src/viz/riemann/          参考实现 A：定积分与黎曼和
src/viz/integrability/    参考实现 B：可积判据（挂在 riemann 的第二部分）
src/viz/conditional/      参考实现 C：条件分布（无时间轴的三栏对照）
src/viz/marginal/         参考实现 D：边缘分布（有时间轴的三幕，Canvas 手写正交投影）
src/viz/matrix-multiply/   参考实现 E：矩阵乘法（无时间轴的两栏，SVG 拖拽端点）
src/field/                首页背景的符号场（Canvas）
src/styles/               设计令牌、字体、页面样式
public/fonts/             Send Flowers 手写花体（自托管，latin 子集 32KB）
```
