/** 二次曲面主轴化。 */
import { fmt } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { eigen2x2 } from './math';

export function createViz() {
  let plot: Plot | null = null;
  let readEig: ReturnType<typeof readout> | null = null;
  let readQ: ReturnType<typeof readout> | null = null;
  let b = 0.6; // 交叉项系数
  const a = 3, c = 1;

  const draw = () => {
    const p = plot; if (!p) return;
    const { l1, l2, angle } = eigen2x2(a, b, c);
    p.clear();
    p.axes({ xLabel:'x', yLabel:'y', grid:true, xTicks:7, yTicks:6 });
    // 画等值线 Q(x,y)=1 的采样（用主轴坐标近似）
    const pts: Array<readonly [number,number]> = [];
    const ca=Math.cos(angle), sa=Math.sin(angle);
    for(let i=0;i<=72;i++){
      const t=Math.PI*2*i/72;
      const u=Math.cos(t)/Math.sqrt(Math.max(l1,0.2)), v=Math.sin(t)/Math.sqrt(Math.max(l2,0.2));
      pts.push([ca*u-sa*v, sa*u+ca*v]);
    }
    p.curve(pts, { color:'var(--bm-accent)', width:2.6 });
    readEig?.set(`λ₁=${fmt(l1,2)}, λ₂=${fmt(l2,2)}`);
    readQ?.set(`${fmt(eigen2x2(a,b,c).angle*180/Math.PI,1)}°`);
  };

  return lesson({
    title:'二次曲面主轴化',
    intro:'旋转坐标轴到特征向量方向，交叉项消失，二次型变成 λ₁u²+λ₂v²。',
    captions:['拖交叉项 b，看特征值、主轴角度与椭圆形状一起变。'],
    columns:1,
    mountFigure(host) {
      plot = new Plot(host, { width:600, height:400, xDomain:[-2.2,2.2], yDomain:[-2.2,2.2], padding:[24,28,52,50] });
      draw();
    },
    mountPanel(host) {
      card(host, { title:'主轴定理', body:'对称矩阵可正交对角化，特征值就是主轴方向的伸缩系数。', formula:'x^T A x=\\lambda_1 u^2+\\lambda_2 v^2' });
      readEig = readout(host, { label:'特征值', value:'—' });
      readQ = readout(host, { label:'主轴旋转角', value:'—' });
      slider(host, { label:'交叉项 b', min:-2, max:2, step:0.1, value:b, format:(v)=>v.toFixed(1), onInput:(v)=>{b=v;draw();} });
      hint(host, '两个特征值的符号决定曲线类型：同号椭圆、异号双曲线。');
      draw();
    },
    update() { /* 交互驱动 */ },
  });
}
