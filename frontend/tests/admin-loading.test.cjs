const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

const modules = new Map();
function load(filename) {
  filename = path.resolve(__dirname, filename);
  if (modules.has(filename)) return modules.get(filename).exports;
  const compiled = new Module(filename, module);
  modules.set(filename, compiled);
  compiled.filename = filename;
  compiled.require = specifier => specifier.startsWith('.') ? load(path.resolve(path.dirname(filename), specifier + '.ts')) : require(specifier);
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  compiled._compile(source, filename);
  return compiled.exports;
}
const { adminApi } = load('../app/admin/lib/adminApi.ts');
const { adminResponseCache } = load('../app/admin/lib/adminResponseCache.ts');
const { adminNetwork } = load('../app/admin/lib/adminNetwork.ts');
const originalFetch = global.fetch;
beforeEach(() => adminResponseCache.clear());
afterEach(() => { global.fetch = originalFetch; assert.equal(adminNetwork.getSnapshot(), 0); });

test('repeat visits get an isolated snapshot and still revalidate with the server', async () => {
  let calls = 0;
  global.fetch = async () => Response.json({ data: [{ count: ++calls }] });
  await adminApi.get('/orders?page=1&limit=20');
  const snapshot = adminApi.peek('/orders?limit=20&page=1');
  assert.equal(snapshot.data[0].count, 1);
  snapshot.data[0].count = 999;
  assert.equal(adminApi.peek('/orders?page=1&limit=20').data[0].count, 1);
  await adminApi.get('/orders?page=1&limit=20');
  assert.equal(calls, 2);
  assert.equal(adminApi.peek('/orders?page=1&limit=20').data[0].count, 2);
});

test('writes, logout and denied access discard previous admin snapshots', async () => {
  global.fetch = async () => Response.json({ data: [{ id: 1 }] });
  await adminApi.get('/products');
  await adminApi.patch('/products/1', { name: 'Updated' });
  assert.equal(adminApi.peek('/products'), undefined);
  await adminApi.get('/dashboard');
  await adminApi.post('/auth/logout');
  assert.equal(adminApi.peek('/dashboard'), undefined);
  for (const status of [401, 403]) {
    await adminApi.get('/orders');
    global.fetch = async () => Response.json({ message: 'Access denied' }, { status });
    await assert.rejects(adminApi.get('/orders', { redirectOnUnauthorized: false }), { status });
    assert.equal(adminApi.peek('/orders'), undefined);
    global.fetch = async () => Response.json({ data: [] });
  }
});

test('a read begun before a write cannot restore stale cached records', async () => {
  let finishRead;
  global.fetch = async (_url, options) => options.method === 'GET'
    ? new Promise(resolve => { finishRead = resolve; })
    : Response.json({ status: true });
  const pending = adminApi.get('/products');
  await adminApi.patch('/products/1', { quantity: 2 });
  finishRead(Response.json({ data: [{ quantity: 9 }] }));
  await pending;
  assert.equal(adminApi.peek('/products'), undefined);
});

test('authentication and editable form records always start fresh', async () => {
  global.fetch = async () => Response.json({ data: { name: 'Private editable record' } });
  for (const route of ['/auth/me', '/settings', '/products/1', '/products/abcdef123456abcdef123456', '/products/drafts/1', '/products/inventory', '/users', '/size-guide']) {
    await adminApi.get(route);
    assert.equal(adminApi.peek(route), undefined);
  }
});

test('snapshots expire and failed or cancelled requests release the progress indicator', async () => {
  const events = [], unsubscribe = adminNetwork.subscribe(() => events.push(adminNetwork.getSnapshot()));
  const originalNow = Date.now;
  try {
    let now = originalNow(); Date.now = () => now;
    global.fetch = async () => Response.json({ data: [] });
    await adminApi.get('/reviews');
    now += 60_001;
    assert.equal(adminApi.peek('/reviews'), undefined);
    global.fetch = async () => { throw new DOMException('Cancelled', 'AbortError'); };
    await assert.rejects(adminApi.get('/orders'), { name: 'AbortError' });
    global.fetch = async () => Response.json({ message: 'Unavailable' }, { status: 503 });
    await assert.rejects(adminApi.get('/orders'), { status: 503 });
    assert.equal(adminApi.peek('/orders'), undefined);
    assert.deepEqual(events, [1, 0, 1, 0, 1, 0]);
  } finally { Date.now = originalNow; unsubscribe(); }
});
