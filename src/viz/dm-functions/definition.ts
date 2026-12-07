/** 函数与鸽巢原理。 */
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout } from '../kit/panel';
import { isInjective, isSurjective } from './math';

export function createViz() {
  let plot: Plot | null = null;
  let read: ReturnType<typeof readout> | null = null;
  const pairs: ReadonlyArray<readonly [number,number]> = [[0,0],[1,1],[2,2],[3,3]];
  const domain = [0,1,2,3];

  const draw = () => {
    const p = plot; if (!p) return;
    p.clear();
    p.axes({ xLabel:'定义域', yLabel:'值域', grid:true, xTicks:5, yTicks:5 });
    domain.forEach((x) => p.dot(x, x, { r:6, fill:'var(--bm-chart-dot)' }));
    const inj = isInjective(pairs), sur = isSurjective(domain, pairs);
    read?.set(`单射=${inj?'是':'否'}，满射=${sur?'是':'否'}`);
  };

  return lesson({
    title:'函数与鸽巢原理',
    intro:'单射不撞点、满射盖满值域；鸽巢原理保证「挤不下就重合」。',
    captions:['四个点一一对应，既是单射也是满射。'],
    columns:1,
    mountFigure(host) {
      plot = new Plot(host, { width:600, height:380, xDomain:[-0.3,4], yDomain:[-0.3,4], padding:[24,28,52,50] });
      draw();
    },
    mountPanel(host) {
      card(host, { title:'鸽巢原理', body:'把 $n+1$ 只鸽子放进 $n$ 个笼子，至少一个笼子里有 $\\ge 2$ 只。' });
      read = readout(host, { label:'本例判定', value:'—' });
      hint(host, '看四个点的横纵坐标：一个输入只对应一个输出。');
      draw();
    },
    update() { /* 静态说明 */ },
  });
}
