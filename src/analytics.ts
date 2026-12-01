/**
 * 访问统计（自建 GoatCounter）
 *
 * 统计服务是 statistics.ylxc.top 上那个 GoatCounter（单二进制 + SQLite，无 cookie、
 * 无跨站标识），前端只加载一个约 8.7 KB 的脚本。
 *
 * **脚本与采集端点都必须挂在本站域名下**（math.ylxc.top，Caddy 反代到同一个进程）：
 * GoatCounter 按**采集请求的 Host** 匹配站点（`sites.cname`），指着 statistics.ylxc.top
 * 的话，浏览数据会全部记进博客那个站点，两个站的路径混在一个仪表盘里。
 * 正因为按 Host 匹配，脚本里**不需要** website-id。
 *
 * 和普通静态站不一样的三处写法：
 *
 *   1. `no_onload`：count.js 默认在 DOM 就绪时自己数一次。这个站是单页应用，
 *      首屏那一次也走同一套路由上报，让它自己数就会把首页记两次。
 *   2. 路由上报：History API 切页不发网络请求，必须在每次视图**真正切换后**
 *      手动调一次 `count({ path })`。否则整个站永远只记到一个 `/`，
 *      深层页面（章节、可视化页）一条都没有。
 *   3. 队列补报：脚本是 async 注入的，首屏上报时 `window.goatcounter` 往往还没定义。
 *      先攒进队列，脚本到货（load）后按顺序补报，一次不丢。
 *
 * 脚本被广告拦截、离线、出口被墙时全部静默跳过：统计不该影响页面。
 */

/**
 * 采集端点与脚本同在 math.ylxc.top（同源）。
 *
 * 写绝对地址而不是 `/count.js`：本地开发从 5178 端口跑，相对路径会打到 Vite 上
 * 得到 404；指到本站域名则由 count.js 自己按 `localhost` 规则跳过，控制台只留一条
 * warn，不产生错误。
 */
const ENDPOINT = 'https://math.ylxc.top/count';
const SCRIPT = 'https://math.ylxc.top/count.js';

/** count.js 挂在 window 上的那点接口，只声明用得上的部分 */
interface GoatCounterApi {
  count?: (vars?: { path?: string; title?: string; event?: boolean }) => void;
  no_onload?: boolean;
}

declare global {
  interface Window {
    goatcounter?: GoatCounterApi;
  }
}

/**
 * 队列上限。
 *
 * 脚本迟迟不到（网络慢）时用户可能已经翻了好几页；全存着没意义，
 * 但也不能只留最后一页 —— 那样「首屏 → 章节 → 可视化页」会只剩一条。
 * 20 条足够覆盖真实的浏览深度。
 */
const QUEUE_MAX = 20;

const queue: string[] = [];
let scriptReady = false;

/** 把攒下的路径按顺序补报出去；脚本没到就原地等着 */
function flush(): void {
  if (!scriptReady) return;
  const api = window.goatcounter;
  if (typeof api?.count !== 'function') return;

  for (const path of queue) api.count({ path });
  queue.length = 0;
}

/** 注入统计脚本。只需调一次（重复调用无副作用） */
export function initAnalytics(): void {
  // HMR 或二次 bootstrap 时别重复注入：脚本已在下载，队列与监听也都挂好了
  if (window.goatcounter) return;

  // 必须在脚本执行前设置：count.js 会 `window.goatcounter = window.goatcounter || {}`
  // 并沿用这里已有的 no_onload，所以自己的上报是唯一的计数来源
  window.goatcounter = { no_onload: true };

  const script = document.createElement('script');
  script.async = true;
  script.src = SCRIPT;
  // count.js 从这个属性读采集端点（见其 get_endpoint）
  script.dataset.goatcounter = ENDPOINT;
  script.addEventListener(
    'load',
    () => {
      scriptReady = true;
      flush();
    },
    { once: true },
  );
  document.head.append(script);
}

/**
 * 上报一次页面浏览。
 *
 * `path` 传 `location.pathname`：GoatCounter 按路径聚合，查询串与 hash 不参与，
 * 免得带参数的落地页把同一页拆成几十条。
 */
export function trackPageview(path: string): void {
  if (queue.length < QUEUE_MAX) queue.push(path);
  flush();
}
