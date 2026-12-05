/** 图的基本概念。 */
import { fmt } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout } from '../kit/panel';
import { connectedComponents, degrees, handshaking, SAMPLE } from './math';

export function createViz() {
  let plot: Plot | null = null;
  let readSum: ReturnType<typeof readout> | null = null;
  let readComp: ReturnType<typeof readout> | null = null;

  const draw = () => {
    const p = plot; if (!p) return;
    p.clear();
    p.axes({ xLabel:'', yLabel:'', xTicks:6, yTicks:6 });
    const pos = [[1,1],[3,2],[2,4],[5,4],[6,2],[7,4]];
    SAMPLE.edges.forEach(([u,v]) => p.segment([pos[u][0],pos[u][1]],[pos[v][0],pos[v][1]], { color:'var(--bm-chart-line)', width:2 }));
    pos.forEach(([x,y],i) => { p.dot(x,y,{ r:7, fill:'var(--bm-accent)' }); p.text(x,y+0.4,String(i),{ size:11 }); });
    readSum?.set(`${fmt(handshaking(SAMPLE),0)} = 2×${SAMPLE.edges.length}`);
    readComp?.set(String(connectedComponents(SAMPLE).length));
  };

  return lesson({
    title:'图的基本概念',
    intro:'握手定理：所有顶点的度数之和，恰好等于边数的两倍。',
    captions:['数一数每个点连几条边，加起来正好是边的两倍。'],
    columns:1,
    mountFigure(host) {
      plot = new Plot(host, { width:640, height:360, xDomain:[0,8], yDomain:[0,5.5], padding:[24,28,40,44] });
      draw();
    },
    mountPanel(host) {
      card(host, { title:'握手定理', body:'每条边贡献两个端点，故 $\\sum \\deg(v)=2|E|$。', formula:'\\sum_v \\deg(v)=2|E|' });
      readSum = readout(host, { label:'总度数 = 2×边数', value:'—' });
      readComp = readout(host, { label:'连通分支数', value:'—' });
      hint(host, `本图度数：${degrees(SAMPLE).join(', ')}`);
      draw();
    },
    update() { /* 静态说明 */ },
  });
}
