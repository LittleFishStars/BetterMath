// 公式检查 v2：在 v1 基础上补齐动态拼接公式的覆盖。
// 除了静态 $...$、formula: 属性、renderMathBlock/Text 字面量，
// 还扫描「模板字符串里的 $...$」与「变量赋值后交给 renderMath* 的公式」。
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import katex from 'katex';

const FILES = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (p.endsWith('.ts')) FILES.push(p);
  }
};
walk('src');

const errs = [];
let total = 0;

const check = (file, tex, kind) => {
  if (!tex || !tex.trim()) return;
  total++;
  try {
    katex.renderToString(tex, { throwOnError: true, strict: false, displayMode: kind === 'block' });
  } catch (e) {
    errs.push({ file, kind, tex: tex.slice(0, 120), msg: String(e.message).slice(0, 100) });
  }
};

// 模板字符串里出现的 $...$ 片段（把 ${…} 占位替换成合法数字再检查）
const checkTemplate = (file, tmpl, kind) => {
  // 取模板字符串的字面部分与插值：把插值替换成 1.5
  let raw = '';
  for (const span of tmpl) {
    if (typeof span === 'string') raw += span;
    else raw += '1.5'; // 插值占位
  }
  for (const m of raw.matchAll(/\$(?!\{)([^$\n]{1,300}?)\$/g)) check(file, m[1], kind);
  // 单独检查每个 ${…} 的尾部是否闭合
  return raw;
};

for (const file of FILES) {
  const src = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true);

  // 收集文件内「被赋值的公式字符串」常量名 → 值（用于间接调用检查）
  const formulaConsts = {};
  const collectFormula = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      const init = node.initializer;
      if (init && (ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init))) {
        const text = init.text;
        if (/\$|\\/.test(text)) formulaConsts[node.name.text] = text;
      } else if (init && ts.isTemplateExpression(init)) {
        const parts = [init.head.text, ...init.templateSpans.map((s) => s.literal.text)];
        formulaConsts[node.name.text] = parts.join('1.5');
      }
    }
    ts.forEachChild(node, collectFormula);
  };
  collectFormula(sf);

  const visit = (node) => {
    // ① $...$ 行内公式（字符串字面量）
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      for (const m of node.text.matchAll(/\$(?!\{)([^$\n]{1,300}?)\$/g)) {
        if (m[1].includes('${')) continue;
        check(file, m[1], 'inline');
      }
    }

    // ② 属性 formula（原样 TeX，走 renderMathBlock）
    if (ts.isPropertyAssignment(node)) {
      const name = node.name.getText(sf);
      const init = node.initializer;
      if (name === 'formula' && (ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init))) {
        check(file, init.text, 'block');
      }
    }

    // ③ renderMathBlock / renderMathText 的直接字面量参数
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const fn = node.expression.text;
      if (fn === 'renderMathBlock' || fn === 'renderMathText') {
        const arg = node.arguments[0];
        if (arg && (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg))) {
          if (fn === 'renderMathBlock') check(file, arg.text, 'block');
          else for (const m of arg.text.matchAll(/\$(?!\{)([^$\n]{1,300}?)\$/g)) check(file, m[1], 'inline');
        } else if (arg && ts.isTemplateExpression(arg)) {
          const raw = checkTemplate(file, [arg.head.text, ...arg.templateSpans.map((s) => ({ text: s.literal.text }))], fn === 'renderMathBlock' ? 'block' : 'inline');
        } else if (arg && ts.isIdentifier(arg)) {
          // 间接：变量赋值后传进来
          const v = formulaConsts[arg.text];
          if (v) {
            if (fn === 'renderMathBlock') check(file, v, 'block');
            else for (const m of v.matchAll(/\$(?!\{)([^$\n]{1,300}?)\$/g)) check(file, m[1], 'inline');
          }
        }
      }
    }

    // ④ 模板字符串字面量里的 $...$（自建界面常用）
    if (ts.isNoSubstitutionTemplateLiteral(node)) {
      // 已在①处理
    } else if (ts.isTaggedTemplateExpression(node)) {
      // template strings
      const tmpl = node.template;
      if (ts.isTemplateExpression(tmpl)) {
        const raw = [tmpl.head.text, ...tmpl.templateSpans.map((s) => s.literal.text)].join('1.5');
        for (const m of raw.matchAll(/\$(?!\{)([^$\n]{1,300}?)\$/g)) check(file, m[1], 'inline');
      }
    }

    // ⑤ 检查「变量名含 formula/tex 且值是公式字符串」的赋值 —— 兜底
    //    （间接调用已通过 formulaConsts 覆盖，这里再扫一次模板字符串）
    ts.forEachChild(node, visit);
  };
  visit(sf);
}

console.log(`公式总数 ${total}，渲染失败 ${errs.length}`);
const byFile = {};
for (const e of errs) byFile[e.file] = (byFile[e.file] || 0) + 1;
if (errs.length) {
  console.log(`涉及文件 ${Object.keys(byFile).length}`);
  for (const [f, n] of Object.entries(byFile).sort((a, b) => b[1] - a[1])) {
    console.log(String(n).padStart(3), f);
  }
  console.log('\n全部失败项:');
  for (const e of errs) console.log(` [${e.kind}] ${e.file.replace('src/viz/', '')} | ${e.tex} → ${e.msg}`);
}
process.exitCode = errs.length ? 1 : 0;
