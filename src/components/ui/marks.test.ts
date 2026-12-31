// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import { isFigure, showFact } from './facts';
import PageHeading from './PageHeading.vue';
import TimelineTag from './TimelineTag.vue';
import { weightBar, weightBarLabel } from './weight';
import WeightBar from './WeightBar.vue';

const peso = (n: number) => `₱${n.toLocaleString('en-PH')}`;

describe('WeightBar (length = share of the largest, ink = stage weight)', () => {
  it('draws the track at the value share and the ink at the weight', () => {
    const w = mount(WeightBar, { props: { value: 2186000, max: 4372000, weightPct: 25 } });
    expect(w.get('.l-weight-track').attributes('style')).toContain('width: 50%');
    expect(w.get('.l-weight-fill').attributes('style')).toContain('calc(25% + 0.5px)');
  });

  it('names the figures for screen readers, with the given format', () => {
    const w = mount(WeightBar, {
      props: { value: 4372000, max: 5000000, weightPct: 10, format: peso },
    });
    expect(w.get('.l-weight').attributes('role')).toBe('img');
    expect(w.get('.l-weight').attributes('aria-label')).toBe(
      '₱4,372,000 of largest ₱5,000,000, weight 10%',
    );
  });

  it('clamps out-of-range input and draws no length for a non-positive max', () => {
    expect(weightBar(9, 3, 140)).toEqual({ lengthPct: 100, inkPct: 100 });
    expect(weightBar(-5, 10, -20)).toEqual({ lengthPct: 0, inkPct: 0 });
    expect(weightBar(5, 0, 50)).toEqual({ lengthPct: 0, inkPct: 50 });
    expect(weightBar(Number.NaN, 10, Number.NaN)).toEqual({ lengthPct: 0, inkPct: 0 });
    expect(weightBarLabel(1500, 3000, 33.4)).toBe('1,500 of largest 3,000, weight 33%');
  });
});

describe('TimelineTag', () => {
  it('done is filled and says so to screen readers', () => {
    const w = mount(TimelineTag, { props: { label: 'Email' } });
    expect(w.classes()).toEqual(['l-tag', 'is-done']);
    expect(w.text()).toBe('Email, done');
    expect(w.get('.l-sr').text()).toBe(', done');
  });

  it('scheduled is outlined', () => {
    const w = mount(TimelineTag, { props: { label: 'Call', variant: 'scheduled' } });
    expect(w.classes()).toContain('is-scheduled');
    expect(w.get('.l-sr').text()).toBe(', scheduled');
  });
});

describe('PageHeading facts line (tabular figures on numbers only)', () => {
  it('draws each fact with its words; only counts and money take tabular figures', () => {
    const w = mount(PageHeading, {
      props: {
        title: 'Pipeline',
        facts: [
          { value: 74, label: 'deals' },
          { value: '₱180,172,000', label: 'total' },
          { lead: 'Owner', value: 'Andrea Reyes' },
          { lead: 'Ticket', value: 'TCK-26-0000412-7' },
        ],
      },
    });
    expect(w.get('h1').classes()).toContain('t-page');
    const facts = w.findAll('.l-fact');
    expect(facts.map((f) => f.text())).toEqual([
      '74 deals',
      '₱180,172,000 total',
      'Owner Andrea Reyes',
      'Ticket TCK-26-0000412-7',
    ]);
    const values = w.findAll('.l-fact b');
    expect(values.map((b) => b.classes().includes('l-fig'))).toEqual([true, true, false, false]);
    expect(w.findAll('.l-fact-sep')).toHaveLength(3);
    // The line may wrap only between facts: each separator carries the spaces.
    expect(w.get('.l-heading-facts').text()).toBe(
      '74 deals · ₱180,172,000 total · Owner Andrea Reyes · Ticket TCK-26-0000412-7',
    );
    expect(w.get('.l-fact-sep').attributes('aria-hidden')).toBe('true');
    expect(w.get('.l-fact-sep').text()).toBe('·');
    expect(w.get('.l-fact-sep').element.textContent).toBe(' ·');
    expect(w.get('.l-fact-sep').element.nextSibling?.textContent).toBe(' ');
  });

  it('a plain string facts line has no figure marks, and no facts draws no line', () => {
    const plain = mount(PageHeading, { props: { title: 'Audit', facts: '12 entries' } });
    expect(plain.get('.l-heading-facts').text()).toBe('12 entries');
    expect(plain.find('.l-fig').exists()).toBe(false);
    const none = mount(PageHeading, { props: { title: 'Audit', facts: [] } });
    expect(none.find('.l-heading-facts').exists()).toBe(false);
  });

  it('isFigure takes counts, amounts and percents, never IDs, dates or hyphenated text', () => {
    for (const yes of [74, '1,284', '₱2,480,000.00', '50%', '−3']) expect(isFigure(yes)).toBe(true);
    for (const no of ['TCK-26-0000412-7', '29 Dec 2026', 'Q4 2026', 'T-2087', 'Proposal'])
      expect(isFigure(no), no).toBe(false);
    expect(isFigure(Number.NaN)).toBe(false);
    expect(showFact(1284)).toBe('1,284');
  });
});
