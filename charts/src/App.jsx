import { useEffect, useRef, useState } from 'react';
import { Activity, ArrowDownToLine, ArrowUpRight, Check, ChevronDown, CircleAlert, Database, Layers2, Moon, RefreshCw, SlidersHorizontal, Sun, X } from 'lucide-react';
import { ENDPOINTS, SAMPLES } from './data/synthetic.js';
import { compact, filterSamples, number, summarize } from './lib/metrics.js';
import { LatencyChart, OutcomeChart, TrafficChart } from './components/Charts.jsx';
import LiveMarket from './components/LiveMarket.jsx';

const INITIAL_FILTERS = { days: 7, endpoint: 'all' };
const RANGE_LABELS = { 1: '25 Oct 2026', 3: '23–25 Oct 2026', 7: '19–25 Oct 2026' };

function downloadCsv(model) {
  const rows = [['Chart', 'Category', 'Metric', 'Value'],
    ...model.buckets.map(row => ['Traffic', new Date(row.time).toISOString(), 'Requests', row.count]),
    ...model.latency.flatMap(row => [['Latency', row.endpoint, 'p50 ms', row.p50], ['Latency', row.endpoint, 'p95 ms', row.p95]]),
    ...model.outcomes.map(row => ['Outcomes', row.key, 'Requests', row.count])];
  const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'signal-synthetic-api-performance.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [patterns, setPatterns] = useState(false);
  const [requested, setRequested] = useState(INITIAL_FILTERS);
  const [applied, setApplied] = useState(INITIAL_FILTERS);
  const [model, setModel] = useState(null);
  const [status, setStatus] = useState('loading');
  const [errorVisible, setErrorVisible] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const timer = useRef(null);
  const generation = useRef(0);
  const busy = status === 'loading' || status === 'refreshing';

  function load(filters, scenario = 'success') {
    clearTimeout(timer.current);
    const request = ++generation.current;
    setRequested(filters);
    setStatus(model ? 'refreshing' : 'loading');
    setErrorVisible(false);
    setDownloaded(false);
    timer.current = setTimeout(() => {
      if (request !== generation.current) return;
      if (scenario === 'error') {
        setStatus('error');
        setErrorVisible(true);
        return;
      }
      const rows = scenario === 'empty' ? [] : filterSamples(SAMPLES, filters);
      setModel(summarize(rows, filters));
      setApplied(filters);
      setStatus(rows.length ? 'success' : 'empty');
    }, 750);
  }

  useEffect(() => {
    load(INITIAL_FILTERS);
    return () => { clearTimeout(timer.current); generation.current++; };
  }, []);

  const stateLabel = status === 'loading' ? 'Loading sample data…' : status === 'refreshing' ? 'Refreshing sample data…' : status === 'error' ? 'Refresh failed · previous data retained' : status === 'empty' ? 'No matching data' : 'Sample data loaded';
  const StatusIcon = busy ? RefreshCw : status === 'error' ? CircleAlert : Check;

  return <div className="app-shell min-h-screen" data-theme={theme} data-patterns={patterns ? 'on' : 'off'}>
    <header className="topbar"><div className="topbar-inner flex items-center justify-between gap-4">
      <a href="#main" className="brand flex items-center gap-2.5" aria-label="Signal, skip to performance charts"><span className="brand-mark"><Activity size={19} strokeWidth={2.1} /></span><span>signal<span className="brand-period">.</span></span></a>
      <div className="header-path hidden sm:flex items-center gap-3"><span className="slash">/</span><span>Workspace</span><span className="slash">/</span><b>API performance</b></div>
      <div className="ml-auto flex items-center gap-2"><span className="sample-badge"><Database size={12} />API sample + live example</span><button className="icon-button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title="Toggle theme">{theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}</button></div>
    </div></header>

    <main id="main" className="workspace mx-auto">
      <div className="page-heading flex flex-wrap items-start justify-between gap-4">
        <div><div className="title-row flex flex-wrap items-center gap-3"><h1>API performance</h1><span className="environment"><span />Sample workspace</span></div><p className="page-description">Traffic, latency, and response health. A quieter view of the details.</p></div>
        <button className="button export-button" disabled={!model?.total || busy} onClick={() => { downloadCsv(model); setDownloaded(true); }}><ArrowDownToLine size={15} />{downloaded ? 'CSV downloaded' : 'Export data'}</button>
      </div>

      <div className="controls flex flex-wrap items-center gap-2.5" aria-label="Shared chart filters">
        <label className="select-control"><span className="sr-only">Date range</span><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg><select aria-label="Date range" value={requested.days} disabled={busy} onChange={event => load({ ...requested, days: Number(event.target.value) })}><option value="7">Last 7 sample days</option><option value="3">Last 3 sample days</option><option value="1">Last sample day</option></select><ChevronDown size={13} /></label>
        <label className="select-control endpoint-select"><Layers2 size={15} /><span className="sr-only">Endpoint</span><select aria-label="Endpoint" value={requested.endpoint} disabled={busy} onChange={event => load({ ...requested, endpoint: event.target.value })}><option value="all">All endpoints</option>{ENDPOINTS.map(endpoint => <option key={endpoint} value={endpoint}>{endpoint}</option>)}</select><ChevronDown size={13} /></label>
        <button className="button refresh-button" disabled={busy} onClick={() => load(requested)}><RefreshCw size={14} className={busy ? 'spin' : ''} />{busy ? 'Loading' : 'Refresh'}</button>
        <div className="controls-end ml-auto flex items-center gap-3"><label className="pattern-switch flex items-center gap-2"><input type="checkbox" checked={patterns} onChange={event => setPatterns(event.target.checked)} /><span>Patterns</span></label><span className="scope-date">{RANGE_LABELS[applied.days]} <b>UTC</b></span></div>
      </div>

      <div className="request-status flex flex-wrap items-center justify-between gap-2" role="status" aria-live="polite"><span className={`flex items-center gap-1.5 ${status === 'error' ? 'error-ink' : ''}`}><StatusIcon size={13} className={busy ? 'spin' : ''} />{stateLabel}</span><span className="hidden sm:inline">{applied.endpoint === 'all' ? '5 endpoints' : applied.endpoint} <span className="status-separator">|</span> Fixed historical sample</span></div>

      {status === 'error' && errorVisible && <div className="error-banner flex items-start gap-3" role="alert"><CircleAlert size={19} className="shrink-0" /><div className="min-w-0 flex-1"><strong>Sample refresh could not complete.</strong><p>This is a simulated failure. Your previous charts and applied filters are unchanged.</p><button className="text-button" onClick={() => load(requested)}>Try again</button></div><button className="icon-button" aria-label="Dismiss error message" onClick={() => setErrorVisible(false)}><X size={17} /></button></div>}

      {!model ? <section className="initial-state panel" aria-busy="true"><span className="loading-orbit"><Activity size={25} /></span><h2>Preparing the sample workspace</h2><p className="secondary">Loading deterministic data, not contacting a live API.</p></section> : model.total === 0 ? <section className="empty-state panel"><Database size={28} className="muted" /><h2>No requests in this sample result</h2><p className="secondary">The empty-state demo is active. Load the sample to restore the charts.</p><button className="button button-primary" disabled={busy} onClick={() => load(requested)}>{busy ? 'Loading sample data…' : 'Load sample data'}</button></section> : <div className={`data-content ${busy ? 'is-refreshing' : ''}`} aria-busy={busy}>
        <section className="metrics grid grid-cols-2 lg:grid-cols-4" aria-label="Period summary">
          <Metric label="Total requests" value={compact.format(model.total)} note={`${number.format(model.total)} individual samples`} icon={Activity} />
          <Metric label="Successful responses" value={`${model.success.toFixed(2)}%`} note="2xx responses / total requests" icon={Check} />
          <Metric label="p95 latency" value={Math.round(model.p95)} unit="ms" note="From all filtered request samples" icon={ArrowUpRight} />
          <Metric label="Server errors" value={number.format(model.errors)} note={`${(model.errors / model.total * 100).toFixed(2)}% of all requests`} icon={CircleAlert} />
        </section>
        <TrafficChart key={`traffic-${applied.days}-${applied.endpoint}`} data={model} />
        <div className="detail-grid grid grid-cols-1 lg:grid-cols-2 gap-4"><LatencyChart key={`latency-${applied.endpoint}`} data={model} /><OutcomeChart data={model} /></div>
        <div className="method-note flex items-start gap-2"><Database size={13} className="shrink-0" /><p>Deterministic sample data, not live telemetry. Latency percentiles are calculated from individual request samples; values are not averaged across endpoints.</p></div>
      </div>}

      <LiveMarket />

      <footer className="page-footer flex flex-wrap items-center justify-between gap-3"><span className="flex items-center gap-2"><span className="footer-mark">S</span>Built for clarity, not decoration.</span><button className="demo-toggle flex items-center gap-1.5" aria-expanded={demoOpen} aria-controls="request-demo" onClick={() => setDemoOpen(!demoOpen)}><SlidersHorizontal size={13} />Request-state demo<ChevronDown size={13} className={demoOpen ? 'rotated' : ''} /></button></footer>
      {demoOpen && <section className="demo-panel" id="request-demo" aria-label="Simulated request controls"><div><h2>Test the feedback, not a live service</h2><p>Local 750 ms simulations. No network requests are sent.</p></div><div className="flex flex-wrap gap-2"><button className="button" disabled={busy} onClick={() => load(requested)}>Successful refresh</button><button className="button" disabled={busy} onClick={() => load(requested, 'error')}>Simulate failure</button><button className="button" disabled={busy} onClick={() => load(requested, 'empty')}>Show empty state</button></div></section>}
    </main>
  </div>;
}

function Metric({ label, value, unit, note, icon: Icon }) {
  return <div className="metric"><div className="metric-label flex items-center justify-between gap-2"><span>{label}</span><Icon size={14} className="muted" /></div><div className="metric-value">{value}{unit && <span>{unit}</span>}</div><p>{note}</p></div>;
}
