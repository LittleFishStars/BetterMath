/** 排列组合与二项式系数。 */
import { fmt } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { combination, pascalRow, permutation } from './math';

export function createViz() {
  let plot: Plot | null = null;
  let readP: ReturnType<typeof readout> | null = null;
  let readC: ReturnType<typeof readout> | null = null;
  let n = 6;

  const draw = () => {
    const p = plot; if (!p) return;
    const row = pascalRow(n);
    p.clear();
    p.axes({ xLabel:'k', yLabel:'C(n,k)', grid:true, xTicks:n+1, yTicks:5 });
    row.forEach((v: number,k: number) => {
      p.rect(k+0.15, 0, 0.7, v, { fill:'var(--bm-chart-fill)', opacity:0.75, rx:2 });
      p.text(k+0.5, v+0.3, String(v), { size:11, color:'var(--bm-fg-muted)' });
    });
    readP?.set(fmt(permutation(n,2), 0));
    readC?.set(fmt(combination(n,2), 0));
  };

  return lesson({
    title: '排列组合与杨辉三角',
    intro: '组合数 $C(n,k)$ 排成一行，就是二项式 $(a+b)^n$ 的系数。',
    captions: ['拖 $n$，看组合数一行如何长高、对称。'],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, { width:640, height:380, xDomain:[-0.3,10], yDomain:[0,Math.max(8,combination(8,4)*1.2)], padding:[24,28,52,50] });
      draw();
    },
    mountPanel(host) {
      card(host, { title:'计数原理', body:'排列 $A(n,k)=\\frac{n!}{(n-k)!}$ 讲顺序；组合 $C(n,k)$ 不讲顺序，是二项式系数。', formula:'(a+b)^n=\\sum_k C(n,k)a^k b^{n-k}' });
      readP = readout(host, { label:'A(n,2)', value:'—' });
      readC = readout(host, { label:'C(n,2)', value:'—' });
      slider(host, { label:'总数 n', min:1, max:8, step:1, value:n, format:(v)=>String(Math.round(v)), onInput:(v)=>{n=Math.round(v);draw();} });
      hint(host, '杨辉三角每一行的和是 $2^n$，左右对称：$C(n,k)=C(n,n-k)$。');
      draw();
    },
    update() { /* 交互驱动 */ },
  });
}
