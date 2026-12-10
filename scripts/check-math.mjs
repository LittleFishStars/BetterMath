/**
 * 公式检查（唯一权威实现）
 *
 * 三道关，都是踩过的坑：
 *   1. 字符串里的 `$...$` 必须真的能被 KaTeX 渲染（拼错、括号不配对、用了 KaTeX 不认的命令）
 *   2. `$...$` 里的反斜杠必须写两遍 —— `'$\varphi$'` 在 JS 里 `\v` 是转义字符，
 *      运行时变成垂直制表符，页面上就是 `▯arphi`。有的命令（`\mathbb`）更阴：
 *      只是静默丢掉反斜杠，渲染成斜体字母，肉眼几乎发现不了。
 *   3. 公式不只写在静态字符串里 —— 模板字符串、常量中转、`formula:` 字段、
 *      `renderMathBlock/Text` 的参数都要查到。
 *
 * 走 TypeScript AST 取字符串的**运行时值**，与浏览器里 math-text.ts 拿到的文本一致。
 * `npm run check:viz` 调用本脚本；docs/viz-audit/katex-check*.mjs 是薄壳，
 * 逻辑只此一份，避免两处实现漂移。
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import katex from 'katex';

const FILES = [];
const walk = (dir) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (p.endsWith('.ts')) FILES.push(p);
  }
};
walk('src');

/** JS 里会被解码成控制字符的转义字母 */
const CONTROL = new Set(['b', 'f', 'n', 'r', 't', 'v', '0', 'x', 'u']);
/** 行内公式： `${` 是模板插值，不是公式开头 */
const INLINE = /\$(?!\{)([^$\n]{1,300}?)\$/g;

const problems = [];
let total = 0;

const check = (file, tex, kind) => {
  if (!tex || !tex.trim()) return;
  total += 1;
  try {
    katex.renderToString(tex, { throwOnError: true, strict: false, displayMode: kind === 'block' });
  } catch (e) {
    problems.push(`${file}  [${kind}]  ${tex.slice(0, 70)}  → ${String(e.message).slice(0, 70)}`);
  }
};

const checkInline = (file, text) => {
  for (const m of text.matchAll(INLINE)) {
    if (m[1].includes('${')) continue;
    check(file, m[1], 'inline');
  }
};

/** 找 `$...$` 里被吃掉的单反斜杠（`\\` 成对的不算） */
const checkEscapes = (file, node, sf) => {
  const raw = node.getText(sf).slice(1, -1);
  for (const m of raw.matchAll(/\$([^$]*)\$/g)) {
    const tex = m[1];
    for (let i = 0; i < tex.length; i += 1) {
      if (tex[i] !== '\\') continue;
      const next = tex[i + 1] ?? '';
      if (next === '\\') {
        i += 1;
        continue;
      }
      if (/[a-zA-Z]/.test(next)) {
        const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
        const why = CONTROL.has(next) ? '会变成控制字符，页面显示乱码' : '会被静默吞掉，公式渲染错';
        problems.push(`${file}:${line}  单反斜杠 \\${next} —— ${why}（应写成 \\\\${next}）`);
      }
      i += 1;
    }
  }
};

/** 模板字符串的运行时字面值：插值位置填一个合法数字，只查字面部分 */
const templateValue = (node) =>
  node.head.text +
  node.templateSpans.map((span) => `1.5${span.literal.text}`).join('');

for (const file of FILES) {
  const src = readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true);

  // 收集「被赋值的公式字符串」常量名，用于间接调用检查
  const consts = new Map();
  const collectConsts = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      const init = node.initializer;
      if (init && (ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init))) {
        if (/\$|\\/.test(init.text)) consts.set(node.name.text, init.text);
      } else if (init && ts.isTemplateExpression(init)) {
        const v = templateValue(init);
        if (/\$|\\/.test(v)) consts.set(node.name.text, v);
      }
    }
    ts.forEachChild(node, collectConsts);
  };
  collectConsts(sf);

  const checkArg = (arg, kind) => {
    if (!arg) return;
    if (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg)) {
      if (kind === 'block') check(file, arg.text, 'block');
      else checkInline(file, arg.text);
    } else if (ts.isTemplateExpression(arg)) {
      const v = templateValue(arg);
      if (kind === 'block') check(file, v, 'block');
      else checkInline(file, v);
    } else if (ts.isIdentifier(arg)) {
      const v = consts.get(arg.text);
      if (v) {
        if (kind === 'block') check(file, v, 'block');
        else checkInline(file, v);
      }
    }
  };

  const visit = (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      checkEscapes(file, node, sf);
      checkInline(file, node.text);
    }

    // 模板字符串里的 $...$（插值已由 templateValue 填成 1.5）
    if (ts.isTemplateExpression(node)) checkInline(file, templateValue(node));

    // `formula:` 是裸 TeX（renderMathBlock 直接吃），整串都要能渲染
    if (ts.isPropertyAssignment(node) && node.name.getText(sf) === 'formula') {
      checkArg(node.initializer, 'block');
    }

    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const fn = node.expression.text;
      if (fn === 'renderMathBlock') checkArg(node.arguments[0], 'block');
      else if (fn === 'renderMathText') checkArg(node.arguments[0], 'inline');
    }

    ts.forEachChild(node, visit);
  };
  visit(sf);
}

console.log(`公式 ${total} 条，问题 ${problems.length} 个`);
for (const p of problems) console.log(' -', p);
process.exitCode = problems.length ? 1 : 0;
