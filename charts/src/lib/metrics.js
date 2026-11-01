import { quantileSorted } from 'd3-array';
import { END, HOUR, ENDPOINTS, OUTCOMES } from '../data/synthetic.js';

export const number = new Intl.NumberFormat('en-US');
export const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
export const timeLabel = (time, long = false) => new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC', ...(long ? { day: '2-digit', month: 'short' } : {}), hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
}).format(time);

export function filterSamples(samples, { days, endpoint }) {
  const start = END - Number(days) * 24 * HOUR;
  return samples.filter(row => row.time >= start && row.time < END && (endpoint === 'all' || row.endpoint === endpoint));
}

export function percentile(samples, q = 0.95) {
  if (!samples.length) return 0;
  return quantileSorted(samples.map(row => row.latency).sort((a, b) => a - b), q);
}

export function summarize(samples, filters) {
  const start = END - filters.days * 24 * HOUR;
  const bucketHours = filters.days === 1 ? 1 : filters.days === 3 ? 3 : 6;
  const buckets = Array.from({ length: filters.days * 24 / bucketHours }, (_, i) => ({ time: start + i * bucketHours * HOUR, count: 0 }));
  const outcomes = OUTCOMES.map(key => ({ key, count: 0 }));
  for (const row of samples) {
    const index = Math.floor((row.time - start) / (bucketHours * HOUR));
    if (buckets[index]) buckets[index].count++;
    outcomes.find(outcome => outcome.key === row.outcome).count++;
  }
  return {
    total: samples.length,
    success: samples.length ? outcomes[0].count / samples.length * 100 : 0,
    p95: percentile(samples),
    errors: outcomes[2].count,
    buckets,
    bucketHours,
    latency: ENDPOINTS.filter(endpoint => filters.endpoint === 'all' || endpoint === filters.endpoint).map(endpoint => {
      const rows = samples.filter(row => row.endpoint === endpoint);
      return { endpoint, p50: percentile(rows, 0.5), p95: percentile(rows), count: rows.length };
    }).sort((a, b) => b.p95 - a.p95),
    outcomes: outcomes.map(row => ({ ...row, percent: samples.length ? row.count / samples.length * 100 : 0 })),
  };
}
