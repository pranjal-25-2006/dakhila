/** Every visitor to the demo gets a private workspace, so nobody can spoil it for the next person. */
export const SCHEMA = `
CREATE SCHEMA IF NOT EXISTS dakhila;
CREATE TABLE IF NOT EXISTS dakhila.workspaces (id text PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(), day integer NOT NULL DEFAULT 0, chats integer NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS dakhila.students (
  ws text NOT NULL REFERENCES dakhila.workspaces ON DELETE CASCADE, id text NOT NULL,
  name text NOT NULL, class_level text NOT NULL, exam text NOT NULL, city text NOT NULL, lang text NOT NULL,
  minor boolean NOT NULL, parent text, parent_consent boolean NOT NULL, opted_out boolean NOT NULL, source text NOT NULL,
  stage text NOT NULL CHECK (stage IN ('free','enquired','talking','joined','lost')), "group" text NOT NULL CHECK ("group" IN ('followed','control')),
  reason text NOT NULL, evidence text NOT NULL, signals jsonb NOT NULL, batch_id text, created_at timestamptz NOT NULL, joined_at timestamptz, needs_human text,
  PRIMARY KEY (ws, id));
CREATE TABLE IF NOT EXISTS dakhila.messages (
  ws text NOT NULL, id text NOT NULL, student_id text NOT NULL, "from" text NOT NULL, "to" text NOT NULL, body text NOT NULL,
  status text NOT NULL CHECK (status IN ('received','draft','sent','blocked','skipped')), checks jsonb NOT NULL, at timestamptz NOT NULL,
  PRIMARY KEY (ws, id), FOREIGN KEY (ws, student_id) REFERENCES dakhila.students (ws, id) ON DELETE CASCADE);
CREATE INDEX IF NOT EXISTS messages_by_student ON dakhila.messages (ws, student_id, at);
CREATE TABLE IF NOT EXISTS dakhila.ads (
  ws text NOT NULL REFERENCES dakhila.workspaces ON DELETE CASCADE, id text NOT NULL, reason text NOT NULL, angle text NOT NULL, lang text NOT NULL,
  headline text NOT NULL, sub text NOT NULL, scenes jsonb NOT NULL, caption text NOT NULL, cta text NOT NULL, look text NOT NULL,
  status text NOT NULL CHECK (status IN ('draft','testing','winner','stopped')), checks jsonb NOT NULL,
  reach integer NOT NULL, enquiries integer NOT NULL, joins integer NOT NULL, spend integer NOT NULL, created_at timestamptz NOT NULL, PRIMARY KEY (ws, id));
CREATE TABLE IF NOT EXISTS dakhila.activity (
  ws text NOT NULL REFERENCES dakhila.workspaces ON DELETE CASCADE, id text NOT NULL, at timestamptz NOT NULL, text text NOT NULL, student_id text, PRIMARY KEY (ws, id));
`;
export const COLUMNS = {
  students: 'id text, name text, class_level text, exam text, city text, lang text, minor boolean, parent text, parent_consent boolean, opted_out boolean, source text, stage text, "group" text, reason text, evidence text, signals jsonb, batch_id text, created_at timestamptz, joined_at timestamptz, needs_human text',
  messages: 'id text, student_id text, "from" text, "to" text, body text, status text, checks jsonb, at timestamptz',
  ads: 'id text, reason text, angle text, lang text, headline text, sub text, scenes jsonb, caption text, cta text, look text, status text, checks jsonb, reach integer, enquiries integer, joins integer, spend integer, created_at timestamptz',
  activity: 'id text, at timestamptz, text text, student_id text',
} as const;
