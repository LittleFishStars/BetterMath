/**
 * 可视化工具包 · 右侧面板控件
 *
 * 面板里只放三类东西：滑杆、开关/按钮、读数。样式统一走 `.kit-*`，
 * 页面自己不要另造一套控件。
 */
import { preloadMath, renderMathBlock, renderMathText } from '../math-text';

export interface SliderOptions {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  /** 读数格式，缺省保留两位有效数字 */
  format?: (value: number) => string;
  onInput: (value: number) => void;
}

export interface SliderHandle {
  readonly root: HTMLElement;
  readonly input: HTMLInputElement;
  /** 外部改值（不会触发 onInput） */
  set(value: number): void;
  value(): number;
}

/** 滑杆：上面一行标签 + 读数，下面一条 range */
export function slider(host: HTMLElement, options: SliderOptions): SliderHandle {
  const { label, min, max, step = 0.01, value, format, onInput } = options;
  const formatValue = format ?? ((v: number) => String(Number(v.toFixed(2))));

  const root = document.createElement('div');
  root.className = 'kit-slider';

  const head = document.createElement('div');
  head.className = 'kit-slider__head';
  const labelEl = document.createElement('label');
  labelEl.className = 'kit-slider__label';
  const valueEl = document.createElement('output');
  valueEl.className = 'kit-slider__value';
  head.append(labelEl, valueEl);

  const input = document.createElement('input');
  input.type = 'range';
  input.className = 'kit-slider__range';
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);

  const id = `kit-${Math.random().toString(36).slice(2, 9)}`;
  input.id = id;
  labelEl.htmlFor = id;
  labelEl.textContent = label;
  valueEl.textContent = formatValue(value);

  input.addEventListener('input', () => {
    const next = Number(input.value);
    valueEl.textContent = formatValue(next);
    onInput(next);
  });

  root.append(head, input);
  host.append(root);

  return {
    root,
    input,
    set(next: number): void {
      input.value = String(next);
      valueEl.textContent = formatValue(next);
    },
    value: () => Number(input.value),
  };
}

export interface ToggleOptions {
  label: string;
  value?: boolean;
  onChange: (value: boolean) => void;
}

export interface ToggleHandle {
  readonly root: HTMLButtonElement;
  set(value: boolean): void;
  value(): boolean;
}

/** 开关：一个胶囊按钮，aria-pressed 表达状态 */
export function toggle(host: HTMLElement, options: ToggleOptions): ToggleHandle {
  const { label, value = false, onChange } = options;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'kit-toggle';
  button.textContent = label;
  button.setAttribute('aria-pressed', String(value));

  const apply = (next: boolean): void => {
    button.setAttribute('aria-pressed', String(next));
    button.classList.toggle('is-on', next);
  };
  apply(value);

  button.addEventListener('click', () => {
    const next = button.getAttribute('aria-pressed') !== 'true';
    apply(next);
    onChange(next);
  });

  host.append(button);
  return {
    root: button,
    set: apply,
    value: () => button.getAttribute('aria-pressed') === 'true',
  };
}

export interface ReadoutHandle {
  readonly root: HTMLElement;
  set(value: string): void;
}

/** 读数块：一个标签 + 一个大数字 */
export function readout(
  host: HTMLElement,
  options: { label: string; value?: string; hint?: string },
): ReadoutHandle {
  const root = document.createElement('div');
  root.className = 'kit-readout';
  const label = document.createElement('span');
  label.className = 'kit-readout__label';
  label.textContent = options.label;
  const value = document.createElement('span');
  value.className = 'kit-readout__value';
  value.textContent = options.value ?? '';
  root.append(label, value);
  if (options.hint) {
    const hint = document.createElement('span');
    hint.className = 'kit-readout__hint';
    hint.textContent = options.hint;
    root.append(hint);
  }
  host.append(root);
  return {
    root,
    set: (text: string) => {
      value.textContent = text;
    },
  };
}

/** 说明文字（小字、弱色） */
export function hint(host: HTMLElement, text: string): void {
  const p = document.createElement('p');
  p.className = 'kit-hint';
  p.innerHTML = renderMathText(text);
  host.append(p);
  // KaTeX 是异步到的：到货后再渲染一次，把 $...$ 换成排版公式
  void preloadMath().then(() => {
    p.innerHTML = renderMathText(text);
  });
}

/** 卡片：标题 + 正文 + 可选公式。公式在 KaTeX 到货后补渲染一次 */
export function card(
  host: HTMLElement,
  options: { title?: string; body?: string; formula?: string; tone?: 'default' | 'warm' },
): HTMLElement {
  const root = document.createElement('div');
  root.className = 'kit-card';
  if (options.tone === 'warm') root.classList.add('kit-card--warm');

  if (options.title) {
    const title = document.createElement('h3');
    title.className = 'kit-card__title';
    title.textContent = options.title;
    root.append(title);
  }
  if (options.body) {
    const body = document.createElement('p');
    body.className = 'kit-card__body';
    body.innerHTML = renderMathText(options.body);
    root.append(body);
    const bodyText = options.body;
    void preloadMath().then(() => {
      body.innerHTML = renderMathText(bodyText);
    });
  }
  if (options.formula) {
    const formula = document.createElement('div');
    formula.className = 'kit-card__formula';
    formula.textContent = options.formula;
    root.append(formula);
    void preloadMath().then(() => {
      formula.innerHTML = renderMathBlock(options.formula ?? '');
    });
  }

  host.append(root);
  return root;
}

/** 图例：色块 + 文字，横排自动折行 */
export function legend(host: HTMLElement, items: readonly { color: string; label: string }[]): void {
  const root = document.createElement('div');
  root.className = 'kit-legend';
  for (const item of items) {
    const row = document.createElement('span');
    row.className = 'kit-legend__item';
    const swatch = document.createElement('span');
    swatch.className = 'kit-legend__swatch';
    swatch.style.background = item.color;
    const label = document.createElement('span');
    label.textContent = item.label;
    row.append(swatch, label);
    root.append(row);
  }
  host.append(root);
}

/** 小徽标，比如「误差 4.6%」 */
export function badge(host: HTMLElement, tone: 'accent' | 'warm' | 'plain' = 'plain'): HTMLElement {
  const el = document.createElement('span');
  el.className = `kit-badge kit-badge--${tone}`;
  host.append(el);
  return el;
}
