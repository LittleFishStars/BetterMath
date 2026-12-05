/** 指数与对数函数：增长快慢。 */
import { fmt } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { exp, expBase, growthSamples, growthGap, overtakePoint, square } from './math';

export function createViz() {
  let plot: Plot | null = null;
  let readGap: ReturnType<typeof readout> | null = null;
  let a = 2;

  const draw = () => {
    const p = plot; if (!p) return;
    const samples = growthSamples(a, 0.2, 5, 240);
    p.clear();
    p.axes({ xLabel:'x', yLabel:'y', grid:true, xTicks:6, yTicks:6 });
    p.curve(samples.map(s=>[s.x, Math.min(s.expValue,12)] as const), { color:'var(--bm-accent)', width:3 });
    p.curve(samples.map(s=>[s.x, Math.max(-2,Math.min(s.logValue,12))] as const), { color:'var(--bm-chart-outline)', width:2 });
    p.curve((x)=>Math.min(square(x),12), { from:0.2, to:5, color:'var(--bm-chart-line)', width:1.6, opacity:0.6 });
    readGap?.set(fmt(growthGap(a, 4), 2));
  };

  return lesson({
    title:'指数终将压过幂函数',
    intro:'眼前幂函数可能领先，但只要底数 $a>1$，$a^x$ 最终一定反超，$log_a x$ 最慢。',
    captions:['拖底数 a，看指数、幂、对数三条曲线如何重新排位。'],
    columns:1,
    mountFigure(host) {
      plot = new Plot(host, { width:620, height:400, xDomain:[0,5.2], yDomain:[-2,12], padding:[24,28,52,50] });
      draw();
    },
    mountPanel(host) {
      const ot = overtakePoint();
      card(host, { title:'增长赛跑', body:`e^x 与 x² 在 x≈${fmt(ot.crossing,2)} 附近差距最小，随后指数反超；$\\log_a x$ 增长最慢。`, formula:'\\lim_{x\\to\\infty}\\frac{a^x}{x^k}=\\infty' });
      readGap = readout(host, { label:'x=4 处 a^x − log_a x', value:'—' });
      slider(host, { label:'底数 a', min:1.2, max:3, step:0.1, value:a, format:(v)=>v.toFixed(1), onInput:(v)=>{a=v;draw();} });
      hint(host, `本例 expBase(2,3)=${fmt(expBase(2,3),1)}，e^1=${fmt(exp(1),2)}。`);
      draw();
    },
    update() { /* 交互驱动 */ },
  });
}
