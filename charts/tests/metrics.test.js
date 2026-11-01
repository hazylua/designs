import test from 'node:test';
import assert from 'node:assert/strict';
import { createSamples, SAMPLES, START, END, HOUR, ENDPOINTS } from '../src/data/synthetic.js';
import { filterSamples, percentile, summarize } from '../src/lib/metrics.js';
import { barScale, trafficGeometry } from '../src/lib/geometry.js';

const all = { days: 7, endpoint: 'all' };

test('synthetic records are seeded, sorted, and inside the fixed UTC interval', () => {
  assert.deepEqual(createSamples(), SAMPLES);
  assert.notDeepEqual(createSamples(42).slice(0, 5), SAMPLES.slice(0, 5));
  assert.ok(SAMPLES.length > 0);
  assert.ok(SAMPLES.every((row, i) => row.time >= START && row.time < END && (!i || row.time >= SAMPLES[i - 1].time)));
});

test('filters include the lower bound, exclude the upper bound, and scope endpoints', () => {
  const start = END - 24 * HOUR;
  const rows = [start - 1, start, END - 1, END].map(time => ({ time, endpoint: ENDPOINTS[0] }));
  rows.push({ time: start, endpoint: ENDPOINTS[1] });
  assert.deepEqual(filterSamples(rows, { days: 1, endpoint: ENDPOINTS[0] }).map(row => row.time), [start, END - 1]);
  assert.equal(filterSamples(rows, { days: 1, endpoint: 'all' }).length, 3);
});

test('all chart totals agree for every supported range and endpoint', () => {
  for (const days of [1, 3, 7]) {
    for (const endpoint of ['all', ...ENDPOINTS]) {
      const filters = { days, endpoint };
      const rows = filterSamples(SAMPLES, filters);
      const model = summarize(rows, filters);
      assert.equal(model.total, rows.length);
      assert.equal(model.buckets.reduce((sum, row) => sum + row.count, 0), model.total);
      assert.equal(model.outcomes.reduce((sum, row) => sum + row.count, 0), model.total);
      assert.equal(model.latency.reduce((sum, row) => sum + row.count, 0), model.total);
      assert.equal(model.success, rows.filter(row => row.outcome === '2xx').length / rows.length * 100);
      assert.equal(model.errors, rows.filter(row => row.outcome === '5xx').length);
      assert.equal(model.p95, percentile(rows));
      assert.ok(model.latency.every(row => row.p50 <= row.p95));
      assert.ok(model.latency.every((row, i, sorted) => !i || sorted[i - 1].p95 >= row.p95));
    }
  }
});

test('percentiles use individual sorted samples, not averages of endpoint percentiles', () => {
  const rows = [0, 10, 20, 100].map(latency => ({ latency }));
  assert.equal(percentile(rows, 0.5), 15);
  assert.ok(Math.abs(percentile(rows) - 88) < 1e-9);
  assert.equal(percentile([{ latency: 42 }]), 42);
  assert.equal(percentile([]), 0);
  assert.deepEqual(rows.map(row => row.latency), [0, 10, 20, 100]);
  const uneven = Array.from({ length: 100 }, () => ({ time: START, latency: 10, endpoint: ENDPOINTS[0], outcome: '2xx' }));
  uneven.push({ time: START, latency: 1000, endpoint: ENDPOINTS[1], outcome: '5xx' });
  const model = summarize(uneven, all);
  assert.equal(model.p95, 10);
  assert.equal(model.success, 100 / 101 * 100);
});

test('empty summaries contain finite zeros and valid empty geometry', () => {
  const model = summarize([], all);
  assert.equal(model.total, 0);
  assert.equal(model.success, 0);
  assert.equal(model.p95, 0);
  assert.ok(model.outcomes.every(row => row.count === 0 && row.percent === 0));
  assert.ok(model.latency.every(row => row.p50 === 0 && row.p95 === 0));
  assert.equal(trafficGeometry([], 320).path, '');
  assert.equal(trafficGeometry([], 320).fill, '');
});

test('geometry stays finite at mobile and desktop widths with zero baselines', () => {
  const model = summarize(SAMPLES, all);
  for (const width of [240, 320, 1200]) {
    const g = trafficGeometry(model.buckets, width);
    assert.ok(!/NaN|Infinity/.test(g.path + g.fill));
    assert.equal(g.y.domain()[0], 0);
    assert.equal(g.y(0), g.margin.top + g.plotHeight);
    assert.equal(g.x(model.buckets[0].time), g.margin.left);
    assert.equal(g.x(model.buckets.at(-1).time), width - g.margin.right);
  }
  for (const values of [[], [0], [10, 100]]) {
    const scale = barScale(values, 100);
    assert.equal(scale(0), 0);
    assert.ok(values.every(value => Number.isFinite(scale(value)) && scale(value) <= 100));
  }
});
