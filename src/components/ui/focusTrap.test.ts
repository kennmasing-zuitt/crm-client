// @vitest-environment happy-dom
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, nextTick, ref } from 'vue';

import LDialog from './LDialog.vue';
import LDrawer from './LDrawer.vue';
import LMenu from './LMenu.vue';

// DECISIONS 20: a dialog opened over a drawer owns Esc and Tab; the drawer stays open beneath
// and gets both back when the dialog closes. An open menu inside an overlay closes first.
enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = '';
});

const Harness = defineComponent({
  components: { LDialog, LDrawer, LMenu },
  setup() {
    return { drawer: ref(true), dialog: ref(false) };
  },
  template: `
    <LDrawer :open="drawer" title="POS rollout" @close="drawer = false">
      <button type="button" class="open-dialog" @click="dialog = true">Mark lost</button>
      <LMenu label="More"><button type="button" role="menuitem">Edit</button></LMenu>
    </LDrawer>
    <LDialog :open="dialog" title="Mark POS rollout lost" @close="dialog = false">
      <input aria-label="Reason" />
      <template #footer><button type="button" class="confirm">Mark lost</button></template>
    </LDialog>`,
});

const press = (key: string, extra: KeyboardEventInit = {}) =>
  (document.activeElement ?? document.body).dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra }),
  );
const settle = async () => {
  for (let i = 0; i < 3; i++) {
    await flushPromises();
    await nextTick();
  }
};
const inDialog = () => !!document.activeElement?.closest('.l-modal');

describe('focus trap stack (dialog over drawer)', () => {
  it('Esc closes only the dialog, the drawer stays open, focus returns to the opener', async () => {
    mount(Harness, { attachTo: document.body });
    await settle();
    const opener = document.querySelector<HTMLButtonElement>('.open-dialog')!;
    opener.focus();
    opener.click();
    await settle();
    expect(inDialog()).toBe(true);
    press('Escape');
    await settle();
    expect(document.querySelector('.l-modal')).toBeNull();
    expect(document.querySelector('.l-drawer')).not.toBeNull();
    expect(document.activeElement).toBe(opener);
    press('Escape');
    await settle();
    expect(document.querySelector('.l-drawer')).toBeNull();
  });

  it('Tab and Shift+Tab cycle inside the dialog, never into the drawer beneath', async () => {
    mount(Harness, { attachTo: document.body });
    await settle();
    document.querySelector<HTMLButtonElement>('.open-dialog')!.click();
    await settle();
    const confirm = document.querySelector<HTMLButtonElement>('.confirm')!;
    let drawerFocus = 0;
    document.querySelector('.l-drawer')!.addEventListener('focusin', () => (drawerFocus += 1));
    confirm.focus();
    press('Tab');
    expect(inDialog()).toBe(true);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Close');
    press('Tab', { shiftKey: true });
    expect(document.activeElement).toBe(confirm);
    expect(drawerFocus).toBe(0);
  });

  it('an open menu inside the drawer takes Esc first; the next Esc closes the drawer', async () => {
    mount(Harness, { attachTo: document.body });
    await settle();
    const trigger = document.querySelector<HTMLButtonElement>('[aria-label="More"]')!;
    trigger.focus();
    trigger.click();
    await settle();
    expect(document.querySelector('[role="menu"]')).not.toBeNull();
    expect(document.activeElement?.getAttribute('role')).toBe('menuitem');
    press('Escape');
    await settle();
    expect(document.querySelector('[role="menu"]')).toBeNull();
    expect(document.querySelector('.l-drawer')).not.toBeNull();
    expect(document.activeElement).toBe(trigger);
    press('Escape');
    await settle();
    expect(document.querySelector('.l-drawer')).toBeNull();
  });
});
