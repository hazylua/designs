import { scaleLinear, scaleTime } from 'd3-scale';
import { line, area, curveMonotoneX } from 'd3-shape';
import { priceSegments } from './market.js';

export function trafficGeometry(buckets, width, height = 236) {
  const margin = { left: 44, right: 20, top: 20, bottom: 32 };
  const plotWidth = Math.max(1, width - margin.left - margin.right);
  const plotHeight = height - margin.top - margin.bottom;
  const first = buckets[0]?.time ?? 0;
  const last = buckets.at(-1)?.time ?? 1;
  const x = scaleTime().domain([first, last === first ? first + 1 : last]).range([margin.left, margin.left + plotWidth]);
  const y = scaleLinear().domain([0, Math.max(1, ...buckets.map(row => row.count)) * 1.13]).nice(4).range([margin.top + plotHeight, margin.top]);
  const path = line().x(row => x(row.time)).y(row => y(row.count)).curve(curveMonotoneX)(buckets) ?? '';
  const fill = area().x(row => x(row.time)).y0(y(0)).y1(row => y(row.count)).curve(curveMonotoneX)(buckets) ?? '';
  return { x, y, path, fill, margin, plotWidth, plotHeight, height };
}

export function barScale(values, width) {
  return scaleLinear().domain([0, Math.max(1, ...values) * 1.12]).nice(4).range([0, Math.max(1, width)]);
}

export function priceGeometry(points, width, height = 238) {
  const margin = { left: 78, right: 22, top: 20, bottom: 32 };
  const plotWidth = Math.max(1, width - margin.left - margin.right);
  const plotHeight = height - margin.top - margin.bottom;
  const first = points[0]?.time ?? 0;
  const last = points.at(-1)?.time ?? first;
  const x = scaleTime().domain(first === last ? [first - 1000, last + 1000] : [first, last]).range([margin.left, margin.left + plotWidth]);
  const values = points.map(point => point.price);
  const low = values.length ? Math.min(...values) : 0;
  const high = values.length ? Math.max(...values) : 1;
  const padding = Math.max((high - low) * 0.15, high * 0.00001, 0.01);
  const y = scaleLinear().domain([Math.max(0, low - padding), high + padding]).nice(4).range([margin.top + plotHeight, margin.top]);
  const path = line().x(point => x(point.time)).y(point => y(point.price));
  const segments = priceSegments(points).map(segment => ({ points: segment, path: path(segment) ?? '' }));
  return { x, y, segments, margin, plotWidth, plotHeight, height };
}
