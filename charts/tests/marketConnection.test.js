import test from 'node:test';
import assert from 'node:assert/strict';
import { createMarketConnection } from '../src/lib/marketConnection.js';

function harness() {
  let time = Date.UTC(2026, 9, 30, 12), nextId = 0;
  const jobs = new Map(), sockets = [], changes = [];
  const schedule = (fn, delay, interval = 0) => { const id = ++nextId; jobs.set(id, { fn, at: time + delay, interval }); return id; };
  const connection = createMarketConnection({
    product: 'BTC-USD', onChange: state => changes.push(state), now: () => time,
    setTimeout: (fn, delay) => schedule(fn, delay), clearTimeout: id => jobs.delete(id),
    setInterval: (fn, delay) => schedule(fn, delay, delay), clearInterval: id => jobs.delete(id),
    createSocket: url => {
      const socket = { url, readyState: 0, sent: [], send(value) { this.sent.push(JSON.parse(value)); }, close() { this.readyState = 3; },
        open() { this.readyState = 1; this.onopen?.(); }, message(value) { this.onmessage?.({ data: JSON.stringify(value) }); }, fail() { this.onerror?.(); },
      };
      sockets.push(socket);
      return socket;
    },
  });
  function advance(ms) {
    const until = time + ms;
    while (true) {
      const entry = [...jobs].filter(([, job]) => job.at <= until).sort((a, b) => a[1].at - b[1].at)[0];
      if (!entry) break;
      const [id, job] = entry;
      time = job.at;
      if (job.interval) job.at += job.interval; else jobs.delete(id);
      job.fn();
    }
    time = until;
  }
  const subscribe = socket => socket.message({ type: 'subscriptions', channels: ['ticker', 'heartbeat'].map(name => ({ name, product_ids: ['BTC-USD'] })) });
  const tick = (socket, sequence = 1, price = '100') => socket.message({ type: 'ticker', product_id: 'BTC-USD', price, sequence, time: new Date(time).toISOString() });
  const heartbeat = socket => socket.message({ type: 'heartbeat', product_id: 'BTC-USD', time: new Date(time).toISOString() });
  return { connection, sockets, changes, jobs, advance, subscribe, tick, heartbeat };
}

test('connection is opt-in, subscribes on open, coalesces ticks and waits for confirmation', () => {
  const h = harness();
  assert.equal(h.sockets.length, 0);
  h.connection.connect();
  h.connection.connect();
  assert.equal(h.sockets.length, 1);
  const socket = h.sockets[0];
  socket.open();
  assert.deepEqual(socket.sent, [{ type: 'subscribe', product_ids: ['BTC-USD'], channels: ['ticker', 'heartbeat'] }]);
  assert.equal(h.connection.getSnapshot().status, 'subscribing');
  h.tick(socket, 1);
  h.advance(1000);
  assert.notEqual(h.connection.getSnapshot().status, 'live');
  h.subscribe(socket);
  assert.equal(h.connection.getSnapshot().status, 'live');
  h.tick(socket, 2, '101'); h.tick(socket, 3, '102');
  const published = h.changes.length;
  assert.equal(h.connection.getSnapshot().latest.price, 100);
  h.tick(socket, 4, '103');
  assert.equal(h.changes.length, published);
  h.advance(1000);
  assert.equal(h.connection.getSnapshot().latest.price, 103);
  assert.equal(h.connection.getSnapshot().points.length, 2);
  h.connection.dispose();
  assert.equal(h.jobs.size, 0);
});

test('acknowledged subscription waits for a valid trade and heartbeat is not a price', () => {
  const h = harness(); h.connection.connect(); const socket = h.sockets[0]; socket.open(); h.subscribe(socket);
  assert.equal(h.connection.getSnapshot().status, 'waiting');
  h.heartbeat(socket); h.advance(1000);
  assert.equal(h.connection.getSnapshot().status, 'waiting');
  assert.equal(h.connection.getSnapshot().points.length, 0);
  h.tick(socket); h.advance(1000);
  assert.equal(h.connection.getSnapshot().status, 'live');
  h.connection.dispose();
});

test('connection/subscription timeouts retry within a fixed budget then stop', () => {
  const h = harness(); h.connection.connect();
  for (const [index, delay] of [1000, 2000, 4000, 8000, 16000].entries()) {
    h.advance(10_000);
    assert.equal(h.connection.getSnapshot().status, 'reconnecting');
    assert.equal(h.connection.getSnapshot().retryAttempt, index + 1);
    h.advance(delay - 1); assert.equal(h.sockets.length, index + 1);
    h.advance(1); assert.equal(h.sockets.length, index + 2);
  }
  h.advance(10_000);
  assert.equal(h.connection.getSnapshot().status, 'failed');
  h.advance(120_000); assert.equal(h.sockets.length, 6);
  h.connection.connect(); assert.equal(h.sockets.length, 7);
  assert.equal(h.connection.getSnapshot().retryAttempt, 0);
  h.connection.dispose();
});

test('heartbeat watchdog reconnects, preserves errors/data and breaks segments', () => {
  const h = harness(); h.connection.connect(); let socket = h.sockets[0]; socket.open(); h.subscribe(socket); h.tick(socket, 1); h.advance(1000);
  h.advance(15_000);
  assert.equal(h.connection.getSnapshot().status, 'reconnecting');
  const error = h.connection.getSnapshot().error;
  assert.equal(h.connection.getSnapshot().points.length, 1);
  h.advance(1000); socket = h.sockets[1]; socket.open(); h.subscribe(socket); h.tick(socket, 2); h.heartbeat(socket); h.advance(1000);
  const state = h.connection.getSnapshot();
  assert.equal(state.status, 'live');
  assert.deepEqual(state.error, error);
  assert.notEqual(state.points[0].segment, state.points[1].segment);
  assert.ok(state.lastHeartbeatAt);
  h.connection.dispose();
});

test('provider errors and missing subscription confirmation are visible failures', () => {
  const h = harness(); h.connection.connect(); let socket = h.sockets[0]; socket.open();
  h.advance(10_000);
  assert.equal(h.connection.getSnapshot().status, 'reconnecting');
  assert.match(h.connection.getSnapshot().error.message, /timed out/);
  h.advance(1000); socket = h.sockets[1]; socket.open();
  socket.message({ type: 'error', message: 'invalid subscription' });
  assert.match(h.connection.getSnapshot().error.message, /rejected/);
  assert.equal(h.connection.getSnapshot().retryAttempt, 2);
  h.connection.dispose();
});

test('recovered sessions keep the bounded retry budget and reject duplicate snapshots', () => {
  const h = harness(); h.connection.connect(); let socket = h.sockets[0]; socket.open(); h.subscribe(socket); h.tick(socket, 10); h.advance(1000);
  socket.fail(); h.advance(1000); socket = h.sockets[1]; socket.open(); h.subscribe(socket);
  socket.message({ type: 'ticker', product_id: 'BTC-USD', price: '100', sequence: 10, time: new Date(h.connection.getSnapshot().latest.time).toISOString() });
  h.heartbeat(socket); h.advance(1000);
  assert.equal(h.connection.getSnapshot().status, 'waiting');
  assert.equal(h.connection.getSnapshot().points.length, 1);
  h.tick(socket, 11); h.advance(1000);
  assert.equal(h.connection.getSnapshot().status, 'live');
  assert.equal(h.connection.getSnapshot().retryAttempt, 1);
  socket.fail(); assert.equal(h.connection.getSnapshot().retryAttempt, 2);
  h.connection.dispose();
});

test('disconnect while connecting and dispose before open prevent subscription and leaked timers', () => {
  const h = harness(); h.connection.connect(); const socket = h.sockets[0], oldOpen = socket.onopen;
  h.connection.disconnect(); oldOpen(); h.advance(60_000);
  assert.equal(socket.sent.length, 0);
  assert.equal(h.sockets.length, 1);
  assert.equal(h.connection.getSnapshot().status, 'disconnected');
  h.connection.connect(); const next = h.sockets[1], nextOpen = next.onopen;
  h.connection.dispose(); nextOpen(); h.advance(60_000);
  assert.equal(next.sent.length, 0);
  assert.equal(h.jobs.size, 0);
});

test('intentional disconnect cancels retries and stale socket callbacks cannot mutate state', () => {
  const h = harness(); h.connection.connect(); const socket = h.sockets[0]; socket.open();
  const oldMessage = socket.onmessage, oldError = socket.onerror;
  socket.fail(); h.connection.disconnect();
  assert.equal(h.connection.getSnapshot().status, 'disconnected');
  oldMessage({ data: '{"type":"error"}' }); oldError();
  h.advance(60_000);
  assert.equal(h.sockets.length, 1);
  assert.equal(h.connection.getSnapshot().status, 'disconnected');
  h.connection.connect(); const current = h.sockets[1]; current.open(); h.subscribe(current); h.tick(current); h.advance(1000);
  h.connection.disconnect(); const points = h.connection.getSnapshot().points;
  h.advance(1000); assert.deepEqual(h.connection.getSnapshot().points, points);
  h.advance(300_000);
  assert.equal(h.connection.getSnapshot().points.length, 0);
  assert.equal(h.connection.getSnapshot().latest, null);
  assert.equal(h.sockets.length, 2);
  h.connection.dispose();
  assert.equal(h.jobs.size, 0);
  const count = h.changes.length; oldError(); h.advance(100_000); assert.equal(h.changes.length, count);
});
