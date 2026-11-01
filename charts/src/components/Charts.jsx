import { useEffect, useId, useState } from 'react';
import { Activity, ArrowLeftRight, Check, CircleAlert, Table2, ChartNoAxesCombined } from 'lucide-react';
import { barScale, trafficGeometry } from '../lib/geometry.js';
import { compact, number, timeLabel } from '../lib/metrics.js';

export function useWidth() {
  const [node, setNode] = useState(null);
  const [width, setWidth] = useState(640);
  useEffect(() => {
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return [setNode, width];
}

export function DataTable({ caption, headers, rows }) {
  return <div className="table-wrap" tabIndex={0} aria-label={`${caption}, scrollable table`}>
    <table><caption className="sr-only">{caption}</caption>
      <thead><tr>{headers.map(header => <th key={header} scope="col">{header}</th>)}</tr></thead>
      <tbody>{rows.map((row, i) => <tr key={i}>{row.map((value, j) => j === 0 ? <th scope="row" key={j}>{value}</th> : <td key={j}>{value}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}

export function ChartPanel({ title, subtitle, icon: Icon, summary, children, table, className = '' }) {
  const [tableVisible, setTableVisible] = useState(false);
  const id = useId();
  return <section className={`panel ${className}`} aria-labelledby={id}>
    <div className="panel-head flex items-start justify-between gap-3">
      <div className="min-w-0"><h2 id={id} className="flex items-center gap-2"><Icon size={16} className="muted" />{title}</h2><p className="caption">{subtitle}</p></div>
      <button className="icon-button shrink-0" aria-label={`Show ${tableVisible ? 'chart' : 'table'} for ${title}`} title={tableVisible ? 'Chart view' : 'Table view'} aria-pressed={tableVisible} onClick={() => setTableVisible(!tableVisible)}>{tableVisible ? <ChartNoAxesCombined size={16} /> : <Table2 size={16} />}</button>
    </div>
    {summary}
    {tableVisible ? table : children}
  </section>;
}

export function TrafficChart({ data }) {
  const [ref, width] = useWidth();
  const [active, setActive] = useState(null);
  const [focused, setFocused] = useState(false);
  const id = useId().replaceAll(':', '');
  const g = trafficGeometry(data.buckets, width);
  const selected = active === null ? null : data.buckets[Math.min(active, data.buckets.length - 1)];
  const last = data.buckets.at(-1);
  const max = Math.max(...data.buckets.map(row => row.count));
  const tickCount = width < 500 ? 4 : 7;
  const tickIndices = [...new Set(Array.from({ length: tickCount }, (_, i) => Math.round(i * (data.buckets.length - 1) / (tickCount - 1))))];
  const announce = selected ? `${timeLabel(selected.time, true)} UTC: ${number.format(selected.count)} requests` : '';
  function pointer(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width * width;
    const index = Math.round((x - g.margin.left) / g.plotWidth * (data.buckets.length - 1));
    setActive(Math.max(0, Math.min(data.buckets.length - 1, index)));
  }
  function keyboard(event) {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Escape'].includes(event.key)) {
      event.preventDefault();
      if (event.key === 'Escape') setActive(null);
      else if (event.key === 'Home') setActive(0);
      else if (event.key === 'End') setActive(data.buckets.length - 1);
      else setActive(previous => Math.max(0, Math.min(data.buckets.length - 1, (previous ?? 0) + (event.key === 'ArrowRight' ? 1 : -1))));
    }
  }
  return <ChartPanel title="Request traffic" subtitle={`${data.bucketHours}-hour buckets · UTC`} icon={Activity} className="traffic-panel"
    summary={<div className="traffic-summary flex flex-wrap items-end justify-between gap-3"><div><strong>{compact.format(data.total)}</strong><span className="secondary"> requests in this period</span></div><div className="peak"><span className="line-key" />Peak <b>{compact.format(max)}</b><span className="muted"> / {data.bucketHours}h</span></div></div>}
    table={<DataTable caption="Request traffic" headers={['Bucket start (UTC)', 'Requests']} rows={data.buckets.map(row => [timeLabel(row.time, true), number.format(row.count)])} />}>
    <div className="traffic-plot" ref={ref}>
      <svg width="100%" height={g.height} viewBox={`0 0 ${width} ${g.height}`} role="group" aria-label="Request traffic chart" aria-describedby={`${id}-help`} tabIndex={0}
        onPointerDown={pointer} onPointerMove={pointer} onPointerLeave={() => { if (!focused) setActive(null); }}
        onFocus={() => { setFocused(true); setActive(previous => previous ?? 0); }} onBlur={() => { setFocused(false); setActive(null); }} onKeyDown={keyboard}>
        <title>Request volume over time</title>
        <desc>Single-series line chart. All values are available in the table view.</desc>
        <defs><pattern id={`${id}-pattern`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="var(--series-1)" strokeWidth="2" /></pattern></defs>
        {g.y.ticks(4).map(tick => <g key={tick}><line className="grid-line" x1={g.margin.left} x2={width - g.margin.right} y1={g.y(tick)} y2={g.y(tick)} /><text className="axis-text" x={g.margin.left - 10} y={g.y(tick) + 4} textAnchor="end">{compact.format(tick)}</text></g>)}
        {tickIndices.map(index => <text className="axis-text" key={index} x={g.x(data.buckets[index].time)} y={g.height - 8} textAnchor={index === 0 ? 'start' : index === data.buckets.length - 1 ? 'end' : 'middle'}>{data.bucketHours === 1 ? timeLabel(data.buckets[index].time) : new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' }).format(data.buckets[index].time)}</text>)}
        <path className="traffic-area" d={g.fill} fill="var(--series-1)" opacity="0.09" />
        <path className="pattern-area" d={g.fill} fill={`url(#${id}-pattern)`} opacity="0.22" />
        <path d={g.path} fill="none" stroke="var(--series-1)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={g.x(last.time)} cy={g.y(last.count)} r="4" fill="var(--series-1)" stroke="var(--surface)" strokeWidth="2" />
        {selected && <g><line x1={g.x(selected.time)} x2={g.x(selected.time)} y1={g.margin.top} y2={g.y(0)} stroke="var(--text-muted)" strokeWidth="1" /><circle cx={g.x(selected.time)} cy={g.y(selected.count)} r="5" fill="var(--series-1)" stroke="var(--surface)" strokeWidth="2" /></g>}
      </svg>
      {selected && <div className="chart-tooltip" style={{ left: Math.max(5, Math.min(width - 192, g.x(selected.time) - 82)), top: 6 }}><span className="secondary">{timeLabel(selected.time, true)} UTC</span><div className="flex items-center gap-2"><span className="line-key" /><strong>{number.format(selected.count)}</strong><span className="secondary">requests</span></div></div>}
    </div>
    <div className="chart-bottom flex flex-wrap items-center justify-between gap-2"><span id={`${id}-help`} className="flex items-center gap-1.5"><ArrowLeftRight size={12} />Hover, tap, or use arrow keys to inspect</span><span>Latest bucket: <b>{number.format(last.count)}</b></span></div>
    <span className="sr-only" aria-live="polite">{focused ? announce : ''}</span>
  </ChartPanel>;
}

export function LatencyChart({ data }) {
  const scale = barScale(data.latency.map(row => row.p95), 100);
  const ticks = scale.ticks(4);
  const [active, setActive] = useState(null);
  const activeRow = data.latency.find(row => row.endpoint === active);
  return <ChartPanel title="Latency by endpoint" subtitle="Median and 95th percentile · milliseconds" icon={ArrowLeftRight}
    table={<DataTable caption="Endpoint latency" headers={['Endpoint', 'p50 (ms)', 'p95 (ms)', 'Requests']} rows={data.latency.map(row => [row.endpoint, row.p50.toFixed(1), row.p95.toFixed(1), number.format(row.count)])} />}>
    <div className="legend flex items-center gap-4" aria-label="Latency series"><span><i className="legend-line" style={{ background: 'var(--series-1)' }} />p50 median</span><span><i className="legend-line dotted" style={{ background: 'var(--series-2)' }} />p95 tail</span></div>
    <div className="latency-chart">
      {data.latency.map(row => <button key={row.endpoint} className="latency-row" onPointerEnter={() => setActive(row.endpoint)} onPointerLeave={() => setActive(null)} onFocus={() => setActive(row.endpoint)} onBlur={() => setActive(null)} onClick={() => setActive(row.endpoint)} aria-label={`${row.endpoint}: median ${row.p50.toFixed(1)} milliseconds, p95 ${row.p95.toFixed(1)} milliseconds, ${number.format(row.count)} requests`}>
        <span className="endpoint-name">{row.endpoint}</span>
        <span className="latency-track"><span className="bar bar-tail" style={{ width: `${scale(row.p95)}%` }} /><span className="bar bar-median" style={{ width: `${scale(row.p50)}%` }} /></span>
        <span className="latency-value">{Math.round(row.p95)}<small> ms</small></span>
      </button>)}
      <div className="bar-axis"><span /> <div>{ticks.map(tick => <span key={tick} style={{ left: `${scale(tick)}%` }}>{tick}</span>)}</div><span>ms</span></div>
    </div>
    <div className="inline-readout" aria-live="polite">{activeRow ? <><strong>{activeRow.endpoint}</strong><span>p50 {activeRow.p50.toFixed(1)} ms</span><span>p95 {activeRow.p95.toFixed(1)} ms</span></> : <><span className="readout-dot" /><span>p95: 95% of requests finished within this time</span></>}</div>
  </ChartPanel>;
}

const outcomeDetails = {
  '2xx': { label: 'Successful', className: 'good', icon: Check },
  '4xx': { label: 'Client errors', className: 'warning', icon: CircleAlert },
  '5xx': { label: 'Server errors', className: 'critical', icon: CircleAlert },
};

export function OutcomeChart({ data }) {
  const scale = barScale(data.outcomes.map(row => row.count), 100);
  const [active, setActive] = useState(null);
  const activeRow = data.outcomes.find(row => row.key === active);
  return <ChartPanel title="Response outcomes" subtitle="HTTP response classes · shared count scale" icon={Check}
    table={<DataTable caption="Response outcomes" headers={['HTTP class', 'Outcome', 'Requests', 'Share']} rows={data.outcomes.map(row => [row.key, outcomeDetails[row.key].label, number.format(row.count), `${row.percent.toFixed(2)}%`])} />}>
    <div className="outcome-summary"><strong>{data.success.toFixed(2)}<span>%</span></strong><span className="secondary">successful responses</span></div>
    <div className="outcome-chart" aria-label="Response outcome legend and bars">
      {data.outcomes.map(row => {
        const detail = outcomeDetails[row.key];
        const Icon = detail.icon;
        return <button className="outcome-row" key={row.key} onPointerEnter={() => setActive(row.key)} onPointerLeave={() => setActive(null)} onFocus={() => setActive(row.key)} onBlur={() => setActive(null)} onClick={() => setActive(row.key)} aria-label={`${row.key} ${detail.label}: ${number.format(row.count)} requests, ${row.percent.toFixed(2)} percent`}>
          <span className="outcome-label"><i className={`status-key ${detail.className}`}><Icon size={12} /></i><b>{row.key}</b><span>{detail.label}</span></span>
          <span className="outcome-count">{number.format(row.count)}<small>{row.percent.toFixed(2)}%</small></span>
          <span className="outcome-track"><span className={`outcome-fill ${detail.className}`} style={{ width: `${scale(row.count)}%` }} /></span>
        </button>;
      })}
      <div className="outcome-axis"><span>0</span><span>{compact.format(scale.domain()[1])} requests</span></div>
    </div>
    <div className="inline-readout" aria-live="polite">{activeRow ? <><strong>{activeRow.key}</strong><span>{number.format(activeRow.count)} requests</span><span>{activeRow.percent.toFixed(2)}% of total</span></> : <><span className="readout-dot" /><span>Counts share a zero baseline; small errors stay small</span></>}</div>
  </ChartPanel>;
}
