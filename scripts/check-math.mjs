/**
 * 公式检查
 *
 * 两道关，都是踩过的坑：
 *   1. 字符串里的 `$...$` 必须真的能被 KaTeX 渲染（拼错、括号不配对、用了 KaTeX 不认的命令）
 *   2. `$...$` 里的反斜杠必须写两遍 —— `'$\varphi$'` 在 JS 里 `\v` 是转义字符，
 *      运行时变成垂直制表符，页面上就是 `▯arphi`。这类 bug 肉眼很难发现：
 *      有的命令（`\mathbb`）只会静默丢掉反斜杠，渲染成斜体字母。
 *
 * 走 TypeScript AST 取字符串的**运行时值**，与浏览器里 math-text.ts 拿到的文本一致。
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

const problems = [];
let total = 0;

const check = (file, tex, kind) => {
  if (!tex.trim()) return;
  total += 1;
  try {
    katex.renderToString(tex, { throwOnError: true, strict: false, displayMode: kind === 'block' });
  } catch (e) {
    problems.push(`${file}  [${kind}]  ${tex.slice(0, 70)}  → ${String(e.message).slice(0, 70)}`);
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

for (const file of FILES) {
  const src = readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true);

  const visit = (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      checkEscapes(file, node, sf);
      for (const m of node.text.matchAll(/\$(?!\{)([^$\n]{1,300}?)\$/g)) {
        if (m[1].includes('${')) continue;
        check(file, m[1], 'inline');
      }
    }

    // `formula:` 是裸 TeX（renderMathBlock 直接吃），整串都要能渲染
    if (ts.isPropertyAssignment(node) && node.name.getText(sf) === 'formula') {
      const init = node.initializer;
      if (ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init)) {
        check(file, init.text, 'block');
      }
    }

    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const fn = node.expression.text;
      if (fn === 'renderMathBlock' || fn === 'renderMathText') {
        const arg = node.arguments[0];
        if (arg && (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg))) {
          if (fn === 'renderMathBlock') check(file, arg.text, 'block');
          else for (const m of arg.text.matchAll(/\$(?!\{)([^$\n]{1,300}?)\$/g)) check(file, m[1], 'inline');
        }
      }
    }

    ts.forEachChild(node, visit);
  };
  visit(sf);
}

console.log(`公式 ${total} 条，问题 ${problems.length} 个`);
for (const p of problems) console.log(' -', p);
process.exitCode = problems.length ? 1 : 0;
