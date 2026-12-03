/**
 * 可视化注册表（自动汇总）
 *
 * 扫描 `src/viz/<slug>/definition.ts`，把每个可视化切成独立 chunk。
 * 打开某一页时才下载那一页的代码，主包不为知识点数量增重。
 *
 * 约定：目录里导出 `createViz(): VizDefinition`。
 * 旧文件里的 `createXxxViz` 也兼容（取第一个 `create` 开头的函数导出）。
 */
import type { VizDefinition } from './types';
import type { VizMeta } from './meta';
import { CATALOG } from './catalog';

export interface VizEntry {
  meta: VizMeta;
  load: () => VizDefinition | Promise<VizDefinition>;
}

type DefinitionModule = Record<string, unknown>;

const DEFINITION_MODULES = import.meta.glob<DefinitionModule>('./*/definition.ts');

const LOADERS = new Map<string, () => Promise<DefinitionModule>>();
for (const [path, load] of Object.entries(DEFINITION_MODULES)) {
  LOADERS.set(path.split('/')[1], load);
}

/** 从一个模块里找出创建函数并调用 */
function createFrom(slug: string, mod: DefinitionModule): VizDefinition {
  const names = Object.keys(mod);
  const preferred = names.includes('createViz')
    ? 'createViz'
    : names.find((name) => /^create[A-Z]/.test(name));
  const factory = preferred ? mod[preferred] : mod.default;

  if (typeof factory !== 'function') {
    throw new Error(`可视化 ${slug} 没有导出 createViz`);
  }
  return (factory as () => VizDefinition)();
}

/** 键名 = 目录名 = 路由最后一段 */
export const VISUALS: Record<string, VizEntry> = {};

for (const entry of CATALOG) {
  const load = LOADERS.get(entry.slug);
  if (!load) continue;
  VISUALS[entry.slug] = {
    meta: entry,
    load: () => load().then((mod) => createFrom(entry.slug, mod)),
  };
}

/** 某个内容条目是否有可用的可视化 */
export function hasVisual(key: string | undefined): boolean {
  return !!key && key in VISUALS;
}
