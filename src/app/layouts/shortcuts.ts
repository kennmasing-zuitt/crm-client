import { typingIn } from '@/lib/dom/typing';

/** Minimal shape of a keydown, so the rule is testable without a DOM. */
export interface KeyLike {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  target: EventTarget | null;
}

/**
 * `/` opens search unless the user is typing in a field; ⌘K (Ctrl+K off macOS) opens it from
 * anywhere (SYNTHESIS 18).
 */
export function isSearchShortcut(event: KeyLike): boolean {
  if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') {
    return true;
  }
  return (
    event.key === '/' &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !typingIn(event.target)
  );
}
