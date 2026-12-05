/** Euler 与 Hamilton 图。 */
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, toggle } from '../kit/panel';
import { degrees, EVEN_GRAPH, hasEulerCircuit, ODD_GRAPH } from './math';

export function createViz() {
  let plot: Plot | null = null;
  let read: ReturnType<typeof readout> | null = null;
  let even = true;

  const draw = () => {
    const p = plot; if (!p) return;
    const g = even ? EVEN_GRAPH : ODD_GRAPH;
    const pos = [[1,3],[4,4],[4,1],[7,3]];
    p.clear();
    p.axes({ xLabel:'', yLabel:'', xTicks:8, yTicks:5 });
    g.edges.forEach(([u,v]) => p.segment([pos[u][0],pos[u][1]],[pos[v][0],pos[v][1]], { color:'var(--bm-chart-line)', width:2.4 }));
    const ds = degrees(g.n, g.edges);
    pos.forEach(([x,y],i) => { p.dot(x,y,{ r:8, fill: ds[i]%2===0?'var(--bm-accent)':'var(--bm-chart-dot)' }); p.text(x,y+0.5,String(ds[i]),{ size:12 }); });
    read?.set(hasEulerCircuit(g.n,g.edges) ? '存在欧拉回路' : '不存在欧拉回路');
  };

  return lesson({
    title:'一笔画与欧拉回路',
    intro:'连通图能一笔画（回到起点）当且仅当每个顶点的度数都是偶数。',
    captions:['切换例子，看顶点度数如何决定能不能一笔画。'],
    columns:1,
    mountFigure(host) {
      plot = new Plot(host, { width:640, height:340, xDomain:[0,8], yDomain:[0,5], padding:[24,28,40,44] });
      draw();
    },
    mountPanel(host) {
      card(host, { title:'欧拉回路判据', body:'连通无向图存在欧拉回路 ⟺ 所有顶点度数为偶。', formula:'\\forall v,\\ \\deg(v)\\ \\text{为偶数}' });
      read = readout(host, { label:'判定', value:'—' });
      toggle(host, { label:'偶数度例子（开）/ 奇数度（关）', value:true, onChange:(v)=>{even=v;draw();} });
      hint(host, 'Hamilton 回路的判定是 NP 完全的，没有这样简单的判据。');
      draw();
    },
    update() { /* 交互驱动 */ },
  });
}
