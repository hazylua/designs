import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMarketMessage, isNewTick, retainPoints, priceSegments, nearestPoint, WINDOW_MS } from '../src/lib/market.js';
import { priceGeometry } from '../src/lib/geometry.js';

const now = Date.UTC(2026, 9, 30, 12);
const ticker = patch => JSON.stringify({ type: 'ticker', product_id: 'BTC-USD', price: '67123.45', time: new Date(now).toISOString(), sequence: 100, ...patch });

test('market parser validates messages and subscription channel shapes', () => {
  assert.deepEqual(parseMarketMessage(ticker(), 'BTC-USD', now), { type: 'tick', price: 67123.45, time: now, sequence: 100, receivedAt: now });
  for (const raw of ['invalid', 'null', '[]', '{}', ticker({ price: 'NaN' }), ticker({ price: 'Infinity' }), ticker({ price: '' }), ticker({ price: 0 }), ticker({ price: '-1' }), ticker({ time: 'bad' }), ticker({ time: new Date(now + 31_000).toISOString() }), ticker({ time: new Date(now - WINDOW_MS - 1).toISOString() }), ticker({ sequence: -1 }), ticker({ sequence: '100' }), ticker({ product_id: 'ETH-USD' }), '{"type":"subscriptions","channels":{}}', '{"type":"subscriptions","channels":[null,{"name":"ticker","product_ids":{}}]}']) {
    assert.equal(parseMarketMessage(raw, 'BTC-USD', now), null, raw);
  }
  assert.equal(parseMarketMessage(JSON.stringify({ type: 'subscriptions', channels: [{ name: 'ticker', product_ids: ['BTC-USD'] }, { name: 'heartbeat', product_ids: ['BTC-USD'] }] }), 'BTC-USD', now).type, 'subscribed');
  assert.equal(parseMarketMessage(JSON.stringify({ type: 'heartbeat', product_id: 'BTC-USD', time: new Date(now).toISOString() }), 'BTC-USD', now).type, 'heartbeat');
  assert.equal(parseMarketMessage('{"type":"error","message":"upstream detail"}', 'BTC-USD', now).type, 'error');
});

test('market ticks reject duplicates and out-of-order delivery', () => {
  const previous = { time: now, sequence: 10 };
  assert.equal(isNewTick(previous, null), true);
  assert.equal(isNewTick(previous, previous), false);
  assert.equal(isNewTick({ time: now - 1, sequence: 11 }, previous), false);
  assert.equal(isNewTick({ time: now + 1, sequence: 9 }, previous), false);
  assert.equal(isNewTick({ time: now, sequence: 11 }, previous), true);
  assert.equal(isNewTick({ time: now + 1 }, { time: now }), true);
  assert.equal(isNewTick({ time: now }, { time: now }), false);
});

test('retention coalesces stable per-second identities and bounds size and age', () => {
  let points = retainPoints([], { time: now, price: 10 }, 1, now);
  const id = points[0].id;
  points = retainPoints(points, { time: now + 500, price: 11 }, 1, now + 500);
  assert.equal(points.length, 1);
  assert.equal(points[0].id, id);
  assert.equal(points[0].price, 11);
  points = retainPoints(points, { time: now + 600, price: 12 }, 2, now + 600);
  assert.equal(points.length, 2);
  assert.notEqual(points[1].id, id);
  for (let i = 1; i <= 400; i++) points = retainPoints(points, { time: now + i * 1000, price: 20 }, 2, now + i * 1000);
  assert.equal(points.length, 300);
  assert.ok(points.every(point => point.time >= now + 400_000 - WINDOW_MS));
  assert.equal(retainPoints(points, null, 2, now + 400_000 + WINDOW_MS + 1).length, 0);
  assert.equal(retainPoints([], { time: now, price: 10 }, 1, now + WINDOW_MS + 1).length, 0);
});

test('price geometry handles empty, singleton, flat, irregular data and gaps', () => {
  const points = [{ id: 'a', time: now, price: 100, segment: 1 }, { id: 'b', time: now + 2000, price: 101, segment: 1 }, { id: 'c', time: now + 3000, price: 100, segment: 2 }, { id: 'd', time: now + 20_000, price: 100, segment: 2 }];
  assert.equal(priceSegments(points).length, 3);
  assert.equal(nearestPoint(points, now + 2100).id, 'b');
  assert.equal(nearestPoint([], now), null);
  for (const rows of [[], points.slice(0, 1), points.map(point => ({ ...point, price: 100 })), points]) {
    for (const width of [240, 320, 1200]) {
      const g = priceGeometry(rows, width);
      assert.ok(g.x.domain()[0] < g.x.domain()[1]);
      assert.ok(g.y.domain()[0] < g.y.domain()[1]);
      for (const segment of g.segments) assert.doesNotMatch(segment.path, /NaN|Infinity/);
      for (const point of rows) assert.ok(Number.isFinite(g.x(point.time)) && Number.isFinite(g.y(point.price)));
    }
  }
  const g = priceGeometry(points, 1000);
  assert.equal(g.segments.length, 3);
  assert.ok(g.y.domain()[0] > 0);
  assert.ok(g.x(points[1].time) - g.x(points[0].time) > g.x(points[2].time) - g.x(points[1].time));
});
