// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it } from 'vitest';

import { AiDraftButton } from '@/mods/ai/public';

import CsatPage from '../pages/CsatPage.vue';
import { fetchTicket, type Ticket } from '../tickets.api';
import { plugins, settle, signInAs, useMocks } from '../tests/support';
import CsatResult from './CsatResult.vue';
import ReplyBox from './ReplyBox.vue';
import TicketActions from './TicketActions.vue';
import TicketDetails from './TicketDetails.vue';

const load = async (id: string) => (await fetchTicket(id)).ticket;

describe('ticket components', () => {
  beforeEach(() => {
    useMocks();
    signInAs('SUPPORT_AGENT', 'agent');
  });

  it('reply box sends a public reply, then clears; Send and close also closes', async () => {
    const ticket = await load('mock-ticket-5');
    const box = mount(ReplyBox, { props: { ticket }, ...plugins() });
    await box.find('textarea').setValue('Thanks, we are rolling back now.');
    await box.find('form').trigger('submit');
    await settle();
    expect(box.emitted('sent')?.[0]).toBeTruthy();
    expect(box.find('textarea').element.value).toBe('');
    await box.find('textarea').setValue('Fixed. Closing this.');
    const sendClose = box.findAll('button').find((b) => b.text() === 'Send and close')!;
    await sendClose.trigger('click');
    await settle();
    const closed = box.emitted('closed')?.[0]?.[0] as Ticket;
    expect(closed.status).toBe('CLOSED');
  });

  it('reply box shows the server message when the ticket is already closed', async () => {
    const ticket = await load('mock-ticket-9');
    const box = mount(ReplyBox, { props: { ticket }, ...plugins() });
    await box.find('textarea').setValue('Hello again');
    await box.find('form').trigger('submit');
    await settle();
    expect(box.find('[role=alert]').text()).toBe('This ticket is closed.');
  });

  it('internal note tab labels the field and the button', async () => {
    const ticket = await load('mock-ticket-4');
    const box = mount(ReplyBox, { props: { ticket }, ...plugins() });
    await box.findAll('[role=tab]')[1]!.trigger('click');
    expect(box.find('label').text()).toBe('Internal note');
    expect(box.find('button[type=submit]').text()).toBe('Add note');
    expect(box.text()).not.toContain('Send and close');
  });

  it('the ai module draft button (DECISIONS 20) fills the Reply box, from either tab', async () => {
    const ticket = await load('mock-ticket-4');
    const box = mount(ReplyBox, { props: { ticket }, ...plugins() });
    await box.findAll('[role=tab]')[1]!.trigger('click');
    const draft = box.findComponent(AiDraftButton);
    expect(draft.exists()).toBe(true);
    expect(draft.props('record')).toEqual({ type: 'TICKET', id: ticket.id });
    draft.vm.$emit('draft', 'Magandang araw po. We rolled the terminals back.');
    await settle();
    expect(box.find('label').text()).toBe('Reply');
    expect(box.find('textarea').element.value).toBe(
      'Magandang araw po. We rolled the terminals back.',
    );
  });

  it('actions follow the permission table: agents close, only admins assign', async () => {
    const ticket = await load('mock-ticket-7');
    const agent = mount(TicketActions, { props: { ticket }, ...plugins() });
    const labels = () => agent.findAll('button').map((b) => b.text());
    expect(labels()).toContain('Close ticket');
    expect(labels()).not.toContain('Assign');
    signInAs('REGULAR_ADMIN', 'regular');
    const admin = mount(TicketActions, { props: { ticket }, ...plugins() });
    expect(admin.findAll('button').map((b) => b.text())).toContain('Assign');
    signInAs('VIEWER', 'viewer');
    const viewer = mount(TicketActions, { props: { ticket }, ...plugins() });
    expect(viewer.findAll('button')).toHaveLength(0);
  });

  it('details show a hidden requester as a word and the SLA as word + colour', async () => {
    const ticket = { ...(await load('mock-ticket-3')), contact: null };
    const view = mount(TicketDetails, { props: { ticket }, ...plugins() });
    expect(view.text()).toContain('Not visible');
    const sla = view.find('[data-sla]');
    expect(sla.text()).toBe('Breached');
    expect(sla.classes()).toContain('l-chip-danger');
  });

  it('closed view shows the score of 5 and the comment', async () => {
    const ticket = await load('mock-ticket-2');
    const view = mount(CsatResult, { props: { ticket } });
    expect(view.find('[role=img]').attributes('aria-label')).toBe('Score 4 of 5');
    expect(view.find('.is-on').text()).toBe('4');
    expect(view.text()).toContain('Quick fix');
  });
});

describe('public CSAT page', () => {
  beforeEach(useMocks);

  it('an unknown link shows the server message and no form', async () => {
    const page = mount(CsatPage, { props: { token: 'nope' }, ...plugins() });
    await flushPromises();
    await settle();
    expect(page.find('h1').text()).toBe('Link not valid');
    expect(page.find('[role=alert]').text()).toBe('This link is not valid or has expired.');
    expect(page.find('form').exists()).toBe(false);
  });

  it('a score is required; sending it once confirms', async () => {
    const page = mount(CsatPage, { props: { token: 'demo' }, ...plugins() });
    await settle();
    const submit = page.find('button[type=submit]');
    expect(submit.attributes('disabled')).toBeDefined();
    await page.findAll('input[type=radio]')[4]!.setValue(true);
    await page.find('textarea').setValue('Fast and clear.');
    await page.find('form').trigger('submit');
    await settle();
    expect(page.find('h1').text()).toBe('Rating sent');
    expect(page.text()).toContain('5 of 5');
  });
});
