// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';

import { mount } from '@vue/test-utils';
import { beforeAll, describe, expect, it } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';

import LTable from '@/components/ui/LTable.vue';

// DECISIONS 20 kit fixes, read through the real cascade of the kit sheets (index.css order).
const SHEETS = readFileSync('src/styles/index.css', 'utf8')
  .split('\n')
  .map((line) => /@import '\.\/(.+\.css)'/.exec(line)?.[1])
  .filter((name): name is string => !!name && name !== 'fonts.css');

beforeAll(() => {
  const style = document.createElement('style');
  style.textContent = SHEETS.map((name) => readFileSync(`src/styles/${name}`, 'utf8')).join('\n');
  document.head.append(style);
});

function render(html: string): HTMLElement {
  document.body.innerHTML = html;
  return document.body.firstElementChild as HTMLElement;
}
const css = (el: Element) => getComputedStyle(el);
const px = (value: string) => parseFloat(value);
const token = (name: string) => css(document.documentElement).getPropertyValue(`--${name}`).trim();

describe('kit fixes (DECISIONS 20)', () => {
  it('a small select keeps the chevron room on the right, like the full-size one', () => {
    const small = render('<select class="l-select is-sm"></select>');
    expect(css(small).paddingRight).toBe(token('space-2xl'));
    expect(css(small).paddingLeft).toBe(token('space-sm'));
    const full = render('<select class="l-select"></select>');
    expect(css(full).paddingRight).toBe(token('space-2xl'));
  });

  it('.l-truncate is one line with an ellipsis that can shrink inside flex and grid', () => {
    const el = css(render('<span class="l-truncate">liza.agustin@example.com.ph</span>'));
    expect([el.overflow, el.textOverflow, el.whiteSpace]).toEqual(['hidden', 'ellipsis', 'nowrap']);
    expect([el.display, el.maxWidth, px(el.minWidth)]).toEqual(['inline-block', '100%', 0]);
  });

  it('side panels take one shrinkable column and never grow past it', () => {
    const panels = render(
      '<div class="l-panels"><section class="l-panel-block"><table></table></section></div>',
    );
    expect(css(panels).gridTemplateColumns).toBe('minmax(0, 1fr)');
    const block = css(panels.firstElementChild!);
    expect([px(block.minWidth), block.maxWidth]).toEqual([0, '100%']);
    const loose = css(render('<section class="l-panel-block"></section>'));
    expect(px(loose.minWidth)).toBe(0);
  });

  it('.l-weight positions its forecast tick: absolute, marker wide, support grey', () => {
    const bar = render(
      '<div class="l-weight"><div class="l-weight-track"></div><span class="l-weight-tick" style="left: 40%"></span></div>',
    );
    expect(css(bar).position).toBe('relative');
    const tick = css(bar.querySelector('.l-weight-tick')!);
    expect([tick.position, tick.width, tick.left]).toEqual(['absolute', token('marker'), '40%']);
    expect(tick.backgroundColor).toBe(token('support'));
  });

  it('buttons: secondary is the plain surface look, tertiary (ghost) is cobalt text, no edge', () => {
    const secondary = css(render('<button class="l-btn l-btn-secondary">Edit</button>'));
    expect([secondary.backgroundColor, secondary.color]).toEqual([token('surface'), token('ink')]);
    const ghost = css(render('<button class="l-btn l-btn-ghost">Filter</button>'));
    expect(ghost.color).toBe(token('primary'));
    expect(ghost.borderColor).toBe('transparent');
  });

  it('a narrow table column (long emails) gives up width first: capped and ellipsised', () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: { render: () => null } }],
    });
    const table = mount(LTable, {
      attachTo: document.body,
      global: { plugins: [router] },
      props: {
        columns: [
          { key: 'name', label: 'Name' },
          { key: 'email', label: 'Email', narrow: true },
        ],
        rows: [
          { id: '1', name: 'Liza Agustin', email: 'liza.agustin@gintongbutilricemill.com.ph' },
        ],
        rowKey: (r: unknown) => (r as { id: string }).id,
        empty: 'No contacts',
        label: 'Contacts',
      },
    });
    const [name, email] = table.findAll('td').map((td) => td.element);
    expect(css(email!).maxWidth).toBe(token('cell-max-narrow'));
    expect(css(name!).maxWidth).toBe(token('cell-max'));
    expect(css(email!).textOverflow).toBe('ellipsis');
    expect(table.findAll('th')[1]!.classes()).toContain('l-narrow');
    table.unmount();
  });

  it('property rows keep their height when the list is stretched to its column', () => {
    expect(css(render('<dl class="l-datarows"></dl>')).alignContent).toBe('start');
    const row = css(render('<span class="l-row l-row-nowrap"></span>'));
    expect([row.flexWrap, px(row.minWidth)]).toEqual(['nowrap', 0]);
  });

  it('a heading wraps its actions below a title of --heading-title-min; facts take the full width', () => {
    const head = render(
      '<header class="l-heading"><h1>T</h1><p class="l-heading-facts"></p><div class="l-heading-actions"></div></header>',
    );
    expect([css(head).display, css(head).flexWrap]).toEqual(['flex', 'wrap']);
    expect(css(head.querySelector('h1')!).flexBasis).toBe(token('heading-title-min'));
    const facts = css(head.querySelector('.l-heading-facts')!);
    expect([facts.flexBasis, facts.order]).toEqual(['100%', '2']);
    expect(css(head.querySelector('.l-heading-actions')!).order).toBe('1');
    // The separator " ·" never breaks; the plain space after it is where a facts line wraps.
    expect(css(render('<span class="l-fact-sep"> ·</span>')).whiteSpace).toBe('pre');
  });
});
