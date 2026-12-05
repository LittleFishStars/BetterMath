/** 树与最小生成树。 */
import { fmt } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { kruskal, SAMPLE, totalWeight } from './math';

export function createViz() {
  let plot: Plot | null = null;
  let readW: ReturnType<typeof readout> | null = null;
  let stepN = 0;

  const draw = () => {
    const p = plot; if (!p) return;
    const pos = [[1,1],[3,3],[4,1],[5,4],[6,2]];
    const full = kruskal(5, SAMPLE);
    const mst = full.slice(0, stepN+1);
    p.clear();
    p.axes({ xLabel:'', yLabel:'', xTicks:7, yTicks:5 });
    full.forEach((e) => {
      const inMst = mst.includes(e);
      p.segment([pos[e.u][0],pos[e.u][1]],[pos[e.v][0],pos[e.v][1]], {
        color: inMst?'var(--bm-accent)':'var(--bm-chart-outline)',
        width: inMst?3:1.5, opacity: inMst?1:0.4,
      });
      p.text((pos[e.u][0]+pos[e.v][0])/2, (pos[e.u][1]+pos[e.v][1])/2+0.2, String(e.w), { size:11, color:'var(--bm-fg-muted)' });
    });
    pos.forEach(([x,y]) => p.dot(x,y,{ r:7, fill:'var(--bm-chart-dot)' }));
    readW?.set(fmt(totalWeight(mst),0));
  };

  return lesson({
    title:'最小生成树',
    intro:'Kruskal 算法：按边权从小到大取边，只要不成环就留下。',
    captions:['拖步数，看算法一步步挑出总权重最小的 n−1 条边。'],
    columns:1,
    mountFigure(host) {
      plot = new Plot(host, { width:640, height:360, xDomain:[0,7], yDomain:[0,5], padding:[24,28,40,44] });
      draw();
    },
    mountPanel(host) {
      card(host, { title:'Kruskal 贪心', body:'把边按权值排序，依次加入不构成环的边，直到连通。', formula:'|T|=n-1' });
      readW = readout(host, { label:'当前总权重', value:'—' });
      slider(host, { label:'选取步数', min:0, max:3, step:1, value:0, format:(v)=>String(Math.round(v)+1), onInput:(v)=>{stepN=Math.round(v);draw();} });
      hint(host, '最小生成树恰有 n−1 条边，且不形成环。');
      draw();
    },
    update() { /* 交互驱动 */ },
  });
}
