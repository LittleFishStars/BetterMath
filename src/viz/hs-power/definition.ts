/** 幂函数与图像族：y=x^k 随 k 变化。 */
import { fmt } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { K_VALUES, powerSamples } from './math';

export function createViz() {
  let plot: Plot | null = null;
  let readK: ReturnType<typeof readout> | null = null;
  let readVal: ReturnType<typeof readout> | null = null;
  let k = 2;
  let x0 = 1.5;

  const draw = () => {
    const p = plot; if (!p) return;
    p.clear();
    p.axes({ xLabel:'x', yLabel:'y', grid:true, xTicks:7, yTicks:6 });
    K_VALUES.forEach((kk) => {
      p.curve(powerSamples(kk, 0.05, 3.2, 160), {
        color: kk===k ? 'var(--bm-accent)' : 'var(--bm-chart-outline)',
        width: kk===k ? 3 : 1.4,
        opacity: kk===k ? 1 : 0.5,
      });
    });
    const y = Math.pow(x0, k);
    p.dot(x0, Math.min(y, 6), { r:6, fill:'var(--bm-chart-dot)' });
    readK?.set(String(k));
    readVal?.set(fmt(Math.pow(x0,k), 3));
  };

  return lesson({
    title: '幂函数图像族',
    intro: '同一个坐标系里，$y=x^k$ 随指数 $k$ 变成完全不同的曲线。',
    captions: ['拖指数 $k$，看曲线在第一象限的形状如何变化。'],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, { width:620, height:400, xDomain:[-0.2,3.4], yDomain:[-0.5,6.2], padding:[24,28,52,50] });
      draw();
    },
    mountPanel(host) {
      card(host, { title:'幂函数', body:'$k>0$ 过原点且递增；$k<0$ 在 $x=0$ 发散；$k=1$ 是直线，$k=2$ 是抛物线。', formula:'y=x^k' });
      readK = readout(host, { label:'当前指数 k', value:'2' });
      readVal = readout(host, { label:'x=1.5 处的值', value:'—' });
      slider(host, { label:'指数 k', min:-2, max:3, step:0.5, value:k, format:(v)=>v.toFixed(1), onInput:(v)=>{k=v;draw();} });
      slider(host, { label:'考察点 x', min:0.2, max:3, step:0.1, value:x0, format:(v)=>v.toFixed(1), onInput:(v)=>{x0=v;draw();} });
      hint(host, '$k$ 越大，$x>1$ 时增长越快，$0<x<1$ 时越贴近横轴。');
      draw();
    },
    update() { /* 交互驱动 */ },
  });
}
