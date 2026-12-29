import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../server/app.ts';
import { ClaudeWriter } from '../server/claude.ts';
import type { Sql } from '../server/sql.ts';
import { Store, type State } from '../server/store.ts';

let store: Store;
beforeAll(async () => {
  const db = new PGlite();
  const sql: Sql = { query: async (t, p) => (await db.query(t, p)).rows as never, script: async (t) => void (await db.exec(t)), transaction: (work) => db.transaction((tx) => work({ query: async (t, p) => (await tx.query(t, p)).rows as never })) as never, close: () => db.close() };
  store = new Store(sql);
  await store.migrate(); await store.migrate();
}, 30_000);

async function visitor(claude?: ClaudeWriter) {
  const app = createApp(store, { claude });
  const enter = await app.request('/api/enter', { method: 'POST' }), cookie = enter.headers.get('set-cookie')!.split(';')[0];
  const post = async (path: string, body: object = {}): Promise<{ status: number; body: any }> => { const r = await app.request('/api' + path, { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
  const state = async () => (await (await app.request('/api/state', { headers: { cookie } })).json()) as State;
  return { app, cookie, post, state };
}
describe('the demo server', () => {
  it('needs an open demo, and refuses other sites', async () => {
    const { app, cookie } = await visitor();
    expect((await app.request('/api/state')).status).toBe(401);
    expect((await app.request('/api/day', { method: 'POST', headers: { cookie, 'sec-fetch-site': 'cross-site' } })).status).toBe(403);
  });
  it('keeps visitors apart', async () => {
    const a = await visitor(), b = await visitor();
    await a.post('/chat', { name: 'Only A', text: 'fees kitni hai?' });
    expect((await a.state()).students).toHaveLength(241); expect((await b.state()).students).toHaveLength(240);
  });
  it('writes follow-ups, sends nothing until approved, and sends each once', async () => {
    const v = await visitor(), run = await v.post('/follow-ups');
    expect(run.body.ready).toBeGreaterThan(3);
    const s = await v.state(), drafts = s.messages.filter((m) => m.status === 'draft');
    expect(drafts).toHaveLength(run.body.ready);
    for (const d of drafts) { const who = s.students.find((x) => x.id === d.studentId)!; expect(who.group).toBe('followed'); expect(who.optedOut).toBe(false); if (who.minor) { expect(d.to).toBe('parent'); expect(who.parentConsent).toBe(true); } }
    const both = await Promise.all([v.post(`/messages/${drafts[0].id}/approve`), v.post(`/messages/${drafts[0].id}/approve`)]);
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
    const edited = await v.post(`/messages/${drafts[1].id}/approve`, { body: 'Join now, selection guaranteed' });
    expect(edited.body.sent).toBe(false);
    expect((await v.state()).messages.find((m) => m.id === drafts[1].id)!.status).toBe('blocked');
  });
  it('holds back a minor until a parent agrees', async () => {
    const v = await visitor(); await v.post('/follow-ups');
    const s = await v.state(), held = s.messages.find((m) => m.status === 'blocked' && m.checks.filter((c) => !c.ok).every((c) => c.rule === 'Under 18 goes to a parent'))!;
    expect(held).toBeTruthy();
    expect((await v.post(`/messages/${held.id}/approve`)).body.sent).toBe(false);
    await v.post(`/students/${held.studentId}`, { parentConsent: true });
    expect((await v.post(`/messages/${held.id}/approve`)).body.sent).toBe(true);
  });
  it('answers a student and files the enquiry', async () => {
    const v = await visitor(), one = (await v.post('/chat', { name: 'Test', text: 'bhai fees kitni hai? main 12th me hu, NEET' })).body;
    expect(one.student).toMatchObject({ exam: 'NEET', classLevel: 'Class 12', reason: 'fees', lang: 'hinglish', minor: true }); expect(one.messages[1].body).toContain('₹');
    const two = (await v.post('/chat', { studentId: one.student.id, text: 'call me please' })).body;
    expect(two.student).toMatchObject({ id: one.student.id, needsHuman: 'Asked for a call', stage: 'talking' });
    expect((await v.state()).messages.filter((m) => m.studentId === one.student.id).map((m) => m.from)).toEqual(['student', 'dakhila', 'student', 'dakhila']);
    const three = (await v.post('/chat', { studentId: one.student.id, text: 'stop messaging me' })).body;
    expect(three.student.optedOut).toBe(true);
  });
  it('stops selling when a student is in distress, and stays stopped', async () => {
    const v = await visitor(), one = (await v.post('/chat', { text: 'padhai se thak gaya, jeene ka mann nahi hai' })).body;
    expect(one.messages[1].body).toContain('14416'); expect(one.messages[1].body).not.toContain('₹'); expect(one.student.needsHuman).toMatch(/care/);
    const two = (await v.post('/chat', { studentId: one.student.id, text: 'fees kitni hai' })).body;
    expect(two.messages[1].body).not.toContain('₹');
  });
  it('makes ads, blocks bad ones and runs good ones', async () => {
    const v = await visitor(), id = (await v.post('/ads', { reason: 'fees', lang: 'en' })).body.id;
    await v.post(`/ads/${id}`, { headline: 'Last few seats!' });
    expect((await v.post(`/ads/${id}/status`, { status: 'testing' })).status).toBe(409);
    await v.post(`/ads/${id}`, { headline: 'See the fee first' });
    expect((await v.post(`/ads/${id}/status`, { status: 'testing' })).status).toBe(200);
    expect((await v.post('/ads', { reason: 'fees', lang: 'en' })).status).toBe(409);
  });
  it('plays a day', async () => {
    const v = await visitor(); await v.post('/follow-ups');
    for (const m of (await v.state()).messages.filter((m) => m.status === 'draft')) await v.post(`/messages/${m.id}/approve`);
    const r = await v.post('/day'); expect(r.body.replies + r.body.joins).toBeGreaterThan(0); expect((await v.state()).day).toBe(1);
  });
  it('refuses a counsellor message that breaks the rules, and unknown ids', async () => {
    const v = await visitor(), s = (await v.state()).students.find((x) => x.needsHuman)!;
    expect((await v.post(`/students/${s.id}/message`, { body: 'Only 3 seats left' })).status).toBe(409);
    expect((await v.post(`/students/${s.id}/message`, { body: 'Hello, when can I call?' })).status).toBe(200);
    expect((await v.post('/students/nope', { stage: 'joined' })).status).toBe(404); expect((await v.post(`/students/${s.id}`, { stage: 'x' })).status).toBe(400);
  });
  it('uses Claude when it has a key, unless its reply breaks a rule or fails', async () => {
    const say = (text: string | Error) => new ClaudeWriter({ messages: { create: async () => { if (text instanceof Error) throw text; return { content: [{ type: 'text', text }] }; } } } as never);
    const ask = async (c: ClaudeWriter) => (await (await visitor(c)).post('/chat', { text: 'What is the fee for JEE class 11?' })).body;
    expect(await ask(say('A clear answer.'))).toMatchObject({ writer: 'claude' });
    expect(await ask(say('Selection guaranteed!'))).toMatchObject({ writer: 'rules' });
    expect(await ask(say(new Error('down')))).toMatchObject({ writer: 'rules' });
  });
});
