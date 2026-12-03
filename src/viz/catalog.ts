/**
 * 可视化目录（构建期汇总）
 *
 * 扫描 `src/viz/<slug>/meta.ts`，按章节与顺序整理成内容条目。
 * 新增一个可视化 = 新建目录 + 写 meta.ts + definition.ts，不需要改这里。
 */
import type { VizMeta } from './meta';

export interface CatalogEntry extends VizMeta {
  /** 目录名，同时是路由的最后一段与注册表的键 */
  slug: string;
  /** 路由里的内容 id；旧页面可能与 slug 不同 */
  contentId: string;
}

const META_MODULES = import.meta.glob<{ meta: VizMeta }>('./*/meta.ts', { eager: true });

/** 全部条目，按 order 升序（缺省排最后） */
export const CATALOG: readonly CatalogEntry[] = Object.entries(META_MODULES)
  .map(([path, mod]) => {
    const slug = path.split('/')[1];
    return { slug, contentId: mod.meta.id ?? slug, ...mod.meta };
  })
  .sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER));

/** 某个章节的内容条目（已排序） */
export function contentsFor(chapterId: string): readonly CatalogEntry[] {
  return CATALOG.filter((entry) => entry.chapter === chapterId);
}

/** 某个章节有多少个知识点页 */
export function countFor(chapterId: string): number {
  return contentsFor(chapterId).length;
}
