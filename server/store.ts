import { randomUUID } from 'node:crypto';
import { seed, type World } from '../core/seed.ts';
import type { Ad, Message, Student } from '../core/types.ts';
import { COLUMNS, SCHEMA } from './schema.ts';
import type { Sql } from './sql.ts';

type Table = keyof typeof COLUMNS;
type Q = Pick<Sql, 'query'>;
const snake = (k: string) => k.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
const camel = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
const names = (t: Table) => COLUMNS[t].split(', ').map((c) => c.slice(0, c.lastIndexOf(' ')));
const isTime = (k: string) => k === 'at' || k.endsWith('_at');
const decode = <T,>(row: Record<string, unknown>) => Object.fromEntries(Object.entries(row).filter(([k]) => k !== 'ws').map(([k, v]) => [camel(k), isTime(k) && v ? new Date(v as string).toISOString() : v])) as T;
export const newId = () => randomUUID().replaceAll('-', '').slice(0, 16);

/** Saves rows in one statement, replacing any with the same id. */
async function save(q: Q, ws: string, table: Table, rows: object[]) {
  if (!rows.length) return;
  const cols = names(table), data = rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [snake(k), v])));
  await q.query(`INSERT INTO dakhila.${table} (ws, ${cols.join(', ')}) SELECT $1, ${cols.join(', ')} FROM jsonb_to_recordset($2::jsonb) AS r(${COLUMNS[table]})
    ON CONFLICT (ws, id) DO UPDATE SET ${cols.filter((c) => c !== 'id').map((c) => `${c} = EXCLUDED.${c}`).join(', ')}`, [ws, JSON.stringify(data)]);
}
export interface Meta { day: number; chats: number }
export type State = World & Meta;

export class Tx {
  constructor(private q: Q, readonly ws: string, readonly meta: Meta) {}
  async all<T>(table: Table, where = '', params: unknown[] = []) { return (await this.q.query(`SELECT * FROM dakhila.${table} WHERE ws = $1 ${where}`, [this.ws, ...params])).map((r) => decode<T>(r)); }
  students = () => this.all<Student>('students');
  student = async (id: string) => (await this.all<Student>('students', 'AND id = $2', [id]))[0];
  messages = (studentId: string) => this.all<Message>('messages', 'AND student_id = $2 ORDER BY at, id', [studentId]);
  save = (table: Table, ...rows: object[]) => save(this.q, this.ws, table, rows);
  log = (text: string, studentId: string | null = null) => this.save('activity', { id: newId(), at: new Date().toISOString(), text, studentId });
  setMeta = (m: Meta) => this.q.query('UPDATE dakhila.workspaces SET day = $2, chats = $3 WHERE id = $1', [this.ws, m.day, m.chats]);
}

export class Store {
  constructor(private sql: Sql) {}
  migrate = () => this.sql.script(SCHEMA);

  async create(): Promise<string> {
    const ws = randomUUID();
    // Old workspaces go after a day, and the oldest go first if there are ever too many.
    await this.sql.query(`DELETE FROM dakhila.workspaces WHERE created_at < now() - interval '1 day' OR id IN (SELECT id FROM dakhila.workspaces ORDER BY created_at DESC OFFSET 300)`);
    await this.sql.transaction(async (q) => {
      await q.query('INSERT INTO dakhila.workspaces (id) VALUES ($1)', [ws]);
      const world = seed();
      for (const t of ['students', 'messages', 'ads', 'activity'] as const) await save(q, ws, t, world[t]);
    });
    return ws;
  }
  async exists(ws: string) { return (await this.sql.query('SELECT 1 FROM dakhila.workspaces WHERE id = $1', [ws])).length > 0; }

  async state(ws: string): Promise<State> {
    const get = async <T,>(t: Table, order: string) => (await this.sql.query(`SELECT * FROM dakhila.${t} WHERE ws = $1 ORDER BY ${order}`, [ws])).map((r) => decode<T>(r));
    const [students, messages, ads, activity, [meta]] = await Promise.all([get<Student>('students', 'id'), get<Message>('messages', 'at, id'), get<Ad>('ads', 'created_at DESC, id'), get<World['activity'][number]>('activity', 'at DESC, id'), this.sql.query('SELECT day, chats FROM dakhila.workspaces WHERE id = $1', [ws])]);
    return { students, messages, ads, activity, day: meta.day as number, chats: meta.chats as number };
  }
  /** Changes to one workspace take turns, so two clicks cannot both send the same message. */
  write<T>(ws: string, work: (tx: Tx) => Promise<T>) {
    return this.sql.transaction(async (q) => {
      const [meta] = await q.query('SELECT day, chats FROM dakhila.workspaces WHERE id = $1 FOR UPDATE', [ws]);
      return work(new Tx(q, ws, { day: meta.day as number, chats: meta.chats as number }));
    });
  }
}
