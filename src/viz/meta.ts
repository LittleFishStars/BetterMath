/**
 * 一个可视化的元信息。
 *
 * 每个 `src/viz/<slug>/` 目录下放一份 `meta.ts`，导出 `meta`。
 * 章节内容列表、注册表都由 `import.meta.glob` 自动汇总 ——
 * 新增一个知识点只需要新建目录，**不要**去改 `data.ts` / `registry.ts`。
 *
 * 这样并行的多个分支各自新增目录，不会在公共文件上冲突。
 */
export interface VizMeta {
  /**
   * 路由里的内容 id，缺省等于目录名。
   *
   * 早期页面的 id 与目录名不一致（`riemann-integral` 对 `riemann`），
   * 留着这个字段是为了不改动已经发出去的网址。
   */
  id?: string;
  /** 所属章节 id，见 chapters/data.ts 的 CATEGORIES */
  chapter: string;
  /** 内容条目标题 */
  title: string;
  /** 一行描述，控制在 28 字以内 */
  description: string;
  /** 教材章名，内容页按它分组，例如「第一章 多项式」 */
  group?: string;
  /**
   * 排序键。建议按「教材章号 * 100 + 节内序号」写：
   * 第一章第 1 个 = 101，第一章第 2 个 = 102，第二章第 1 个 = 201。
   * 同组内按这个值升序。
   */
  order?: number;
}
