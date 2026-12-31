import { onBeforeUnmount, ref, shallowRef, type Ref } from 'vue';

import { pickTarget, readBoxes, type DropTarget } from '../lib/drop';

// Pointer drag of a board card (mouse and pen; touch keeps scrolling and uses "Move to…"). The
// card lifts after 4 px of travel into a clone that follows the pointer; the column under it
// shows as the drop target with a line where the card would go. Esc cancels. The click that
// ends a drag never opens the card.
const THRESHOLD = 4;

export function useCardDrag(
  root: Ref<HTMLElement | null>,
  onDrop: (id: string, target: DropTarget) => void,
) {
  const dragging = ref<string | null>(null);
  const target = shallowRef<DropTarget | null>(null);
  let start: { x: number; y: number; id: string; el: HTMLElement } | null = null;
  let ghost: HTMLElement | null = null;
  let offset = { x: 0, y: 0 };

  function place(x: number, y: number) {
    if (ghost) ghost.style.transform = `translate(${x - offset.x}px, ${y - offset.y}px)`;
  }

  function lift(x: number, y: number) {
    if (!start) return;
    const box = start.el.getBoundingClientRect();
    offset = { x: start.x - box.left, y: start.y - box.top };
    ghost = start.el.cloneNode(true) as HTMLElement;
    ghost.removeAttribute('data-deal-id');
    ghost.classList.add('deal-ghost');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.width = `${box.width}px`;
    document.body.appendChild(ghost);
    dragging.value = start.id;
    place(x, y);
  }

  function onMove(event: PointerEvent) {
    if (!start) return;
    if (!dragging.value) {
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < THRESHOLD) return;
      lift(event.clientX, event.clientY);
    }
    event.preventDefault();
    place(event.clientX, event.clientY);
    const boxes = root.value ? readBoxes(root.value) : [];
    target.value = pickTarget(boxes, event.clientX, event.clientY, start.id);
  }

  function swallowClick(event: MouseEvent) {
    event.stopPropagation();
    event.preventDefault();
  }

  function end(drop: boolean) {
    const id = dragging.value;
    const where = target.value;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('keydown', onKey, true);
    ghost?.remove();
    ghost = null;
    start = null;
    dragging.value = null;
    target.value = null;
    if (!id) return;
    window.addEventListener('click', swallowClick, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', swallowClick, true), 0);
    if (drop && where) onDrop(id, where);
  }
  const onUp = () => end(true);
  function onKey(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !dragging.value) return;
    event.preventDefault();
    event.stopPropagation();
    end(false);
  }

  /** pointerdown on a card. */
  function grab(event: PointerEvent, id: string) {
    if (event.button !== 0 || event.pointerType === 'touch' || start) return;
    if ((event.target as Element).closest('[data-no-drag]')) return;
    start = { x: event.clientX, y: event.clientY, id, el: event.currentTarget as HTMLElement };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('keydown', onKey, true);
  }

  onBeforeUnmount(() => end(false));
  return { dragging, target, grab };
}
