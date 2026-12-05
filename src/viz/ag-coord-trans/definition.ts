/** 坐标变换与不变量。 */
import { fmt } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { distance, toLocal, type Vec2 } from './math';

export function createViz() {
  let plot: Plot | null = null;
  let readLocal: ReturnType<typeof readout> | null = null;
  let readDist: ReturnType<typeof readout> | null = null;
  let ox = 1, oy = 0.5, theta = 0.5;

  const draw = () => {
    const p = plot; if (!p) return;
    const O: Vec2 = { x:ox, y:oy };
    const P: Vec2 = { x:3, y:2.5 };
    const Q: Vec2 = { x:1.5, y:3.5 };
    const localP = toLocal(P, O, theta);
    p.clear();
    p.axes({ xLabel:'x', yLabel:'y', grid:true, xTicks:7, yTicks:6 });
    // 新坐标系的原点与轴
    p.dot(O.x, O.y, { r:5, fill:'var(--bm-accent)' });
    p.segment([O.x,O.y],[O.x+3*Math.cos(theta), O.y+3*Math.sin(theta)], { color:'var(--bm-chart-outline)', width:1.6, dash:'5 4' });
    p.segment([O.x,O.y],[O.x-2*Math.sin(theta), O.y+2*Math.cos(theta)], { color:'var(--bm-chart-outline)', width:1.6, dash:'5 4' });
    [P,Q].forEach(pt => p.dot(pt.x, pt.y, { r:6, fill:'var(--bm-chart-dot)' }));
    p.segment([P.x,P.y],[Q.x,Q.y], { color:'var(--bm-accent)', width:2.4 });
    readLocal?.set(`(${fmt(localP.x,2)}, ${fmt(localP.y,2)})`);
    readDist?.set(fmt(distance(P,Q),3));
  };

  return lesson({
    title:'坐标变换与不变量',
    intro:'换个原点、转个角度，同一批点的坐标全变了，但点与点之间的距离不变。',
    captions:['拖原点与旋转角，看坐标怎么变、距离为何不变。'],
    columns:1,
    mountFigure(host) {
      plot = new Plot(host, { width:620, height:400, xDomain:[-0.5,6], yDomain:[-0.5,5], padding:[24,28,52,50] });
      draw();
    },
    mountPanel(host) {
      card(host, { title:'正交变换保距', body:'平移加旋转是正交变换，保持任意两点距离 —— 这就是「不变量」。', formula:'|T(P)-T(Q)|=|P-Q|' });
      readLocal = readout(host, { label:'P 在新系的坐标', value:'—' });
      readDist = readout(host, { label:'|PQ|（不变量）', value:'—' });
      slider(host, { label:'原点 x', min:0, max:2, step:0.1, value:ox, format:(v)=>v.toFixed(1), onInput:(v)=>{ox=v;draw();} });
      slider(host, { label:'旋转角 θ（弧度）', min:-1, max:1.5, step:0.05, value:theta, format:(v)=>v.toFixed(2), onInput:(v)=>{theta=v;draw();} });
      hint(host, '距离、角度、面积都是正交变换下的不变量。');
      draw();
    },
    update() { /* 交互驱动 */ },
  });
}
