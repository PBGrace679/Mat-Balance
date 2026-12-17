import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from './index.js';

let server;
let base;
test.before(async () => {
  server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

async function solve(type, data) {
  const response = await fetch(`${base}/api/solve`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ type, data })
  });
  return { status: response.status, body: await response.json() };
}

test('health endpoint reports ready', async () => {
  const response = await fetch(`${base}/api/health`);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).status, 'ok');
});
test('overall balance calculates accumulation', async () => {
  const { body } = await solve('overall', { input: 100, output: 80, generation: 5, consumption: 2 });
  assert.equal(body.ok, true);
  assert.equal(body.result.values[0].value, 23);
});
test('mixer calculates total and component composition', async () => {
  const { body } = await solve('mixer', { flow1: 220, fraction1: 1, flow2: 80, fraction2: 0, component: 'Water' });
  assert.equal(body.result.values[0].value, 300);
  assert.equal(body.result.values[2].value, 220 / 300);
});
test('splitter conserves total flow', async () => {
  const { body } = await solve('splitter', { feed: 500, ratio: 0.4 });
  assert.equal(body.result.values[0].value + body.result.values[1].value, 500);
});
test('blank required inputs are rejected', async () => {
  const { status, body } = await solve('mixer', { flow1: '', fraction1: 0.5, flow2: 10, fraction2: 0.5 });
  assert.equal(status, 400);
  assert.match(body.error, /required/i);
});
test('invalid component fractions are rejected', async () => {
  const { status, body } = await solve('mixer', { flow1: 10, fraction1: 1.2, flow2: 10, fraction2: 0.5 });
  assert.equal(status, 400);
  assert.match(body.error, /between 0 and 1/i);
});
