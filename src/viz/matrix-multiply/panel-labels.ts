/**
 * 在公式下方写「这一列是哪个向量」
 *
 * 位置不手算：KaTeX 把 array 渲染成一列一个 `.col-align-c`，
 * 量它们的盒子中心就是每列的居中位置；纵向取数字单元与拉长的方括号里
 * 最靠下的那条底边。这样数字位数变了、字体换了，标签都还在原位。
 *
 * 万一 KaTeX 的内部结构变了（找不到这些节点），就不画 ——
 * 宁可少一层注解，也不要它错位。
 */
import { h } from '../svg';

export interface LabelTarget {
  text: string;
  /** 颜色类：mm__col-label--basis / --basis2 / --input / --result */
  cls: string;
  /** 第几个矩阵（公式里 .mtable 的序号，从 0 数） */
  table: number;
  /** 矩阵里的第几列；省略 = 整个矩阵居中 */
  column?: number;
}

export function placeColumnLabels(host: HTMLElement, targets: readonly LabelTarget[]): void {
  for (const node of [...host.querySelectorAll('.mm__col-label')]) node.remove();

  const tables = [...host.querySelectorAll('.mtable')];
  const cells = [...host.querySelectorAll('.mtable .mord')];
  if (tables.length === 0 || cells.length === 0) return;

  const box = host.getBoundingClientRect();
  const centerX = (rect: DOMRect): number =>
    rect.left - box.left + host.scrollLeft + rect.width / 2;
  const bottomY = (rect: DOMRect): number => rect.bottom - box.top + host.scrollTop;

  // 纵向锚点取「最靠下的图元」：数字单元的底边，以及被拉长的方括号 ——
  // 括号的盒底比数字低两三像素，只按数字算的话标签会贴着括号下沿
  let contentBottom = 0;
  for (const cell of cells) contentBottom = Math.max(contentBottom, bottomY(cell.getBoundingClientRect()));
  for (const delim of host.querySelectorAll('.delimsizing')) {
    contentBottom = Math.max(contentBottom, bottomY(delim.getBoundingClientRect()));
  }

  const items: Array<{ text: string; cls: string; x: number }> = [];
  for (const target of targets) {
    const table = tables[target.table];
    if (!table) continue;
    const column =
      target.column === undefined
        ? table
        : table.querySelectorAll(':scope > .col-align-c')[target.column];
    if (!column) continue;
    items.push({ text: target.text, cls: target.cls, x: centerX(column.getBoundingClientRect()) });
  }
  if (items.length === 0) return;

  // 留 6px：方括号的墨迹比它的盒子再往下探一点，3px 时会和标签擦上
  const top = contentBottom + 6;
  for (const item of items) {
    const node = h('span', { class: `mm__col-label ${item.cls}` });
    node.textContent = item.text;
    node.style.left = `${item.x.toFixed(1)}px`;
    node.style.top = `${top.toFixed(1)}px`;
    host.append(node);
  }
}
