import { describe, expect, it } from 'vitest';

import { isSearchShortcut, type KeyLike } from './shortcuts';

const key = (over: Partial<KeyLike>): KeyLike => ({
  key: '/',
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  target: { tagName: 'BODY' } as unknown as EventTarget,
  ...over,
});

describe('search shortcuts (SYNTHESIS 18)', () => {
  it('/ opens search, but not while typing in a field', () => {
    expect(isSearchShortcut(key({}))).toBe(true);
    for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT']) {
      expect(isSearchShortcut(key({ target: { tagName } as unknown as EventTarget }))).toBe(false);
    }
    const editable = { tagName: 'DIV', isContentEditable: true } as unknown as EventTarget;
    expect(isSearchShortcut(key({ target: editable }))).toBe(false);
  });

  it('⌘K and Ctrl+K open search from anywhere, Alt combinations do not', () => {
    const field = { tagName: 'INPUT' } as unknown as EventTarget;
    expect(isSearchShortcut(key({ key: 'k', metaKey: true, target: field }))).toBe(true);
    expect(isSearchShortcut(key({ key: 'K', ctrlKey: true }))).toBe(true);
    expect(isSearchShortcut(key({ key: 'k', metaKey: true, altKey: true }))).toBe(false);
    expect(isSearchShortcut(key({ key: 'k' }))).toBe(false);
    expect(isSearchShortcut(key({ key: '/', ctrlKey: true }))).toBe(false);
  });
});
