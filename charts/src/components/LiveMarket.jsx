import { useId, useState } from 'react';
import { ArrowLeftRight, Check, ChevronDown, CircleAlert, Plug, Unplug, Radio, X } from 'lucide-react';
import { ChartPanel, DataTable, useWidth } from './Charts.jsx';
import { useMarketStream } from '../hooks/useMarketStream.js';
import { MARKET_URL, PRODUCTS, nearestPoint } from '../lib/market.js';
import { priceGeometry } from '../lib/geometry.js';

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const axisUsd = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const utc = time => new Date(time).toISOString().slice(11, 19);
const age = (time, now) => time === null || time === undefined ? 'not received' : `${Math.max(0, Math.floor((now - time) / 1000))}s ago`;
const labels = {
  idle: 'Not connected', connecting: 'Connecting', subscribing: 'Subscribing',
  waiting: 'Subscribed · waiting for a trade', live: 'Streaming', reconnecting: 'Reconnecting',
  disconnected: 'Disconnected', failed: 'Connection failed · retries stopped',
};

export default function LiveMarket() {
  const [product, setProduct] = useState('BTC-USD');
  return <LiveSession key={product} product={product} onProduct={setProduct} />;
}

function LiveSession({ product, onProduct }) {
  const stream = useMarketStream(product);
  const [dismissed, setDismissed] = useState(null);
  const active = ['connecting', 'subscribing', 'waiting', 'live', 'reconnecting'].includes(stream.status);
  const connected = ['live', 'waiting'].includes(stream.status);
  const stale = stream.latest && (!connected || stream.now - stream.latest.time > 15_000);
  const StateIcon = stream.status === 'failed' || stream.status === 'reconnecting' ? CircleAlert : connected ? Check : Plug;
  function retry() { stream.disconnect(); stream.connect(); }
  return <section className="live-market" aria-label="Public WebSocket example">
    <div className="live-heading flex flex-wrap items-start justify-between gap-3">
      <div><h2>Live market stream</h2><p>Real public data, separate from the API sample above.</p></div>
      <span className="sample-badge"><Radio size={12} />WebSocket example</span>
    </div>
    <div className="live-controls flex flex-wrap items-center gap-2.5">
      <label className="select-control"><span className="sr-only">Market product</span><select aria-label="Market product" value={product} disabled={active} onChange={event => onProduct(event.target.value)}>{PRODUCTS.map(value => <option key={value}>{value}</option>)}</select><ChevronDown size={13} /></label>
      {active ? <button className="button" onClick={stream.disconnect}><Unplug size={14} />Disconnect</button> : <button className="button button-primary" onClick={stream.connect}><Plug size={14} />{stream.status === 'failed' ? 'Retry connection' : 'Connect'}</button>}
      <span className="live-source">Coinbase Exchange · ticker + heartbeat · no API key</span>
    </div>
    <div className="live-status flex flex-wrap items-center justify-between gap-2">
      <span role="status" className={`flex items-center gap-1.5 ${stream.status === 'failed' ? 'error-ink' : ''}`}><StateIcon size={13} />{labels[stream.status]}</span>
      <span>{stream.status === 'reconnecting' ? `Attempt ${stream.retryAttempt}/5 in ${Math.max(0, Math.ceil((stream.retryAt - stream.now) / 1000))}s` : `Heartbeat: ${age(stream.lastHeartbeatAt, stream.now)}`}</span>
    </div>
    {stream.error && stream.error.id !== dismissed && <div className="error-banner flex items-start gap-3" role="alert"><CircleAlert size={19} className="shrink-0" /><div className="min-w-0 flex-1"><strong>Market connection interrupted.</strong><p>{stream.error.message} {connected ? 'The connection has recovered; this notice stays until dismissed.' : 'Prior readings remain until their five-minute window expires.'}</p><button className="text-button" onClick={retry}>Retry now</button></div><button className="icon-button" aria-label="Dismiss market error" onClick={() => setDismissed(stream.error.id)}><X size={17} /></button></div>}
    <ChartPanel title={`${product} trade price`} subtitle="USD · auto-scaled price axis, not zero-based · observed session only" icon={Radio} className="market-panel"
      summary={<div className="market-summary flex flex-wrap items-end justify-between gap-3"><div><span className="market-value">{stream.latest ? usd.format(stream.latest.price) : '—'}</span><span className={`market-freshness ${stale ? 'error-ink' : ''}`}>{stream.latest ? `${stale ? 'Stale reading' : 'Last trade'} · exchange ${age(stream.latest.time, stream.now)}` : 'No trade received'}</span></div><div className="market-timestamps secondary">{stream.latest ? <><span>Exchange {utc(stream.latest.time)} UTC</span><span>Received {age(stream.latest.receivedAt, stream.now)}</span></> : <span>Connect to start collecting prices</span>}</div></div>}
      table={<DataTable caption={`${product} observed trade prices`} headers={['Exchange time (UTC)', 'Price (USD)', 'Received (UTC)', 'Segment']} rows={stream.points.map(point => [utc(point.time), usd.format(point.price), utc(point.receivedAt), point.segment])} />}>
      {stream.points.length ? <PricePlot points={stream.points} product={product} /> : <div className="market-empty"><Radio size={22} className="muted" /><strong>{active ? 'Waiting for observed prices' : 'No live prices collected'}</strong><p>{active ? 'A subscription and a valid trade are required. No prices are generated locally.' : 'Connect to the public feed. Nothing is contacted before you choose Connect.'}</p></div>}
    </ChartPanel>
    <div className="market-notes flex flex-wrap items-start justify-between gap-2"><p>{stream.points.length}/300 retained observations · latest tick per second · five-minute window.<br />Gaps and reconnects are not backfilled. Not a complete trade history or trading tool.</p><details><summary>Connection details</summary><p>Connect sends your IP address and selected product to Coinbase.</p><code>{MARKET_URL}</code><p>Historical filters and CSV export apply only to the API sample. Disconnect before changing product.</p><a href="https://docs.cdp.coinbase.com/exchange/websocket-feed/channels" target="_blank" rel="noreferrer">Provider documentation</a></details></div>
  </section>;
}

function PricePlot({ points, product }) {
  const [ref, width] = useWidth();
  const [selection, setSelection] = useState(null);
  const [announcement, setAnnouncement] = useState('');
  const [focused, setFocused] = useState(false);
  const id = useId();
  const g = priceGeometry(points, width);
  const selected = points.find(point => point.id === selection);
  const last = points.at(-1);
  const tickCount = width < 500 ? 2 : 5;
  const start = g.x.domain()[0].getTime();
  const end = g.x.domain()[1].getTime();
  const ticks = Array.from({ length: tickCount }, (_, index) => start + (end - start) * index / (tickCount - 1));
  function choose(point, announce = false) {
    setSelection(point?.id ?? null);
    if (announce) setAnnouncement(point ? `${utc(point.time)} UTC: ${usd.format(point.price)}` : 'Selection cleared');
  }
  function pointer(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width * width;
    choose(nearestPoint(points, g.x.invert(x).getTime()));
  }
  function keyboard(event) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Escape'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Escape') { choose(null, true); return; }
    const current = points.findIndex(point => point.id === selection);
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? points.length - 1 : Math.max(0, Math.min(points.length - 1, (current < 0 ? 0 : current) + (event.key === 'ArrowRight' ? 1 : -1)));
    choose(points[index], true);
  }
  return <>
    <div className="traffic-plot market-plot" ref={ref}>
      <svg width="100%" height={g.height} viewBox={`0 0 ${width} ${g.height}`} role="group" aria-label={`${product} live price chart`} aria-describedby={`${id}-help`} tabIndex={0}
        onPointerDown={pointer} onPointerMove={pointer} onPointerLeave={() => { if (!focused) choose(null); }}
        onFocus={() => { setFocused(true); if (!selected) choose(points[0], true); }} onBlur={() => { setFocused(false); choose(null); }} onKeyDown={keyboard}>
        <title>{product} observed trade price in USD</title><desc>Auto-scaled USD axis. Lines stop at reconnects and gaps longer than 15 seconds. Use the table for every retained observation.</desc>
        {g.y.ticks(4).map(tick => <g key={tick}><line className="grid-line" x1={g.margin.left} x2={width - g.margin.right} y1={g.y(tick)} y2={g.y(tick)} /><text className="axis-text" x={g.margin.left - 9} y={g.y(tick) + 4} textAnchor="end">{axisUsd.format(tick)}</text></g>)}
        {ticks.map((time, index) => <text className="axis-text" key={time} x={g.x(time)} y={g.height - 8} textAnchor={index === 0 ? 'start' : index === ticks.length - 1 ? 'end' : 'middle'}>{utc(time)}</text>)}
        {g.segments.map(segment => segment.points.length === 1 ? <circle key={segment.points[0].id} cx={g.x(segment.points[0].time)} cy={g.y(segment.points[0].price)} r="4" fill="var(--series-1)" stroke="var(--surface)" strokeWidth="2" /> : <path className="price-line" key={segment.points[0].id} d={segment.path} fill="none" stroke="var(--series-1)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />)}
        <circle cx={g.x(last.time)} cy={g.y(last.price)} r="4" fill="var(--series-1)" stroke="var(--surface)" strokeWidth="2" />
        {selected && <g><line x1={g.x(selected.time)} x2={g.x(selected.time)} y1={g.margin.top} y2={g.margin.top + g.plotHeight} stroke="var(--text-muted)" /><circle cx={g.x(selected.time)} cy={g.y(selected.price)} r="5" fill="var(--series-1)" stroke="var(--surface)" strokeWidth="2" /></g>}
      </svg>
      {selected && <div className="chart-tooltip" style={{ left: Math.max(5, Math.min(width - 192, g.x(selected.time) - 82)), top: 6 }}><span className="secondary">{utc(selected.time)} UTC</span><div className="flex items-center gap-2"><span className="line-key" /><strong>{usd.format(selected.price)}</strong></div></div>}
    </div>
    <div className="chart-bottom flex flex-wrap items-center justify-between gap-2"><span id={`${id}-help`} className="flex items-center gap-1.5"><ArrowLeftRight size={12} />Hover, tap, or use arrow keys to inspect</span><span>Auto-scaled USD · UTC time</span></div>
    <span className="sr-only" aria-live="polite">{focused ? announcement : ''}</span>
  </>;
}
