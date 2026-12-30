import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

// Startet den gebauten Server wie Claude es tut. Ohne Zugangsdaten, also ohne Aufruf von kicktipp.
const client = new Client({ name: 'test', version: '0' });

beforeAll(async () => {
  const home = mkdtempSync(path.join(tmpdir(), 'kicktipp-'));
  await client.connect(
    new StdioClientTransport({ command: process.execPath, args: ['dist/server.js'], env: { PATH: process.env.PATH!, HOME: home } }),
  );
});
afterAll(() => client.close());

it('lists every tool with its input schema', async () => {
  const { tools } = await client.listTools();
  const shape = Object.fromEntries(
    tools.map((t) => [t.name, Object.keys(t.inputSchema.properties ?? {}).sort()] as const).sort(([a], [b]) => a.localeCompare(b)),
  );
  expect(shape).toMatchSnapshot();
});

it('answers get_status without credentials', async () => {
  const result = await client.callTool({ name: 'get_status', arguments: {} });
  expect(result.content).toMatchSnapshot();
});

it('rejects wrong input instead of running the tool', async () => {
  // Without credentials every tool fails, so the reason matters.
  const result = await client.callTool({ name: 'set_community', arguments: { name: 5 } });
  expect(result.isError).toBe(true);
  expect(JSON.stringify(result.content)).toContain('Input validation error');
});
