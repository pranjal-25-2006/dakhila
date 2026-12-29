import Anthropic from '@anthropic-ai/sdk';
import { createApp } from './app.ts';
import { ClaudeWriter } from './claude.ts';
import { connect } from './sql.ts';
import { Store } from './store.ts';

export async function start(url: string, secure: boolean) {
  const store = new Store(connect(url));
  await store.migrate();
  return createApp(store, { secure, claude: process.env.ANTHROPIC_API_KEY ? new ClaudeWriter(new Anthropic()) : undefined });
}
