// Whole-screen scenarios for the "sleek utility" style. React + Tailwind v4, tokens in ../tokens.css, building blocks in
// ./examples.jsx and ../common/examples.jsx. Copy and adapt; do not import into an app.
//   LiveStream  a technical frontend on a WebSocket to another service, showing live data from a program
//   DevOps      delivery dashboard for a DevOps team
//   Infra       capacity and health dashboard for an infrastructure team
//   Market      stock exchange view with live quotes
// HTML first, script second: these are client-rendered demos for brevity. In an app, server-render the tables and stats and keep only
// the live updates in a `work-area` with a <noscript> notice (see ./html-first.html).
// Text rules: UI text (labels, headings, states, sentences) comes from the catalog; data (host names, tickers, commit
// messages, log lines, people) is shown as it is. Technical text is mono. Numbers, times and money go through `format`.
import { useEffect, useMemo, useState } from "react";
import { Chip, Delta, Mono, Meter, Panel, Preferences, Stat, Table, cx, loadTone } from "../common/examples.jsx";
import { I18nProvider, useI18n } from "../i18n/react.jsx";
import { AppShell, Button, Connection, ErrorBlock, Empty, NavItem, Notice } from "./examples.jsx";
import { createDemoSocket, createLiveSocket, isStale } from "./live-socket.js";

/** Re-renders every `ms`, so "how long ago" and staleness stay current without any data arriving. */
function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** Deterministic pseudo-random numbers, so the demos look the same on every load. */
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Threshold ticks drawn on every load bar; they match the steps of `loadTone` (warning, then danger). */
const LOAD_MARKS = [0.75, 0.9];

/**
 * A proportion bar with its number beside it, for a table cell: the number is the data, the bar is a hint. Every bar in a table
 * has the same width (`w-16`), so bars in neighbouring rows and tables compare at a glance. `tone` defaults to the load tone.
 */
function CellBar({ value, max = 1, label, tone = loadTone(value / max), marks = LOAD_MARKS, children }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="inline-block w-16 shrink-0"><Meter value={value} max={max} label={label} tone={tone} marks={marks} /></span>
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ LiveStream */

const ENDPOINT = "ws://127.0.0.1:7421/telemetry";
const SCHEMA_EXPECTED = 3;
const QUEUE_CAPACITY = 64;

/** What the program sends, one JSON frame per second. In a real app this arrives over the socket. */
function frameFactory() {
  const rand = seeded(7);
  let n = 0;
  const messages = ["batch 4821 flushed", "texture cache evicted 12 entries", "gc pause 4 ms", "shader recompile queued", "swapchain resized 1920x1080"];
  return () => {
    n += 1;
    const wave = Math.sin(n / 6);
    return {
      v: 4,
      at: Date.now(),
      rate: Math.round(1180 + wave * 140 + rand() * 30),
      p95: Math.round(18 + wave * 4 + rand() * 3),
      dropped: Math.floor(n / 9),
      queue: Math.round(24 + wave * 10 + rand() * 6),
      threads: [
        { id: "render-0", state: "running", cpu: 0.62 + wave * 0.08, heap: 412 + (n % 7) },
        { id: "render-1", state: "running", cpu: 0.55 + wave * 0.06, heap: 388 + (n % 5) },
        { id: "io-pool", state: "waiting", cpu: 0.07 + rand() * 0.03, heap: 96 },
        { id: "gc", state: n % 4 === 0 ? "blocked" : "waiting", cpu: 0.03, heap: 12 },
      ],
      log: n % 2 === 0 ? { level: n % 10 === 0 ? "warn" : "info", msg: messages[n % messages.length] } : null,
    };
  };
}

/** The thin React binding over the framework-agnostic socket in ./live-socket.js. */
function useLiveSocket(url, WebSocketImpl, attempt) {
  const [state, setState] = useState("connecting");
  const [frame, setFrame] = useState(null);
  const [lastAt, setLastAt] = useState(null);
  const [log, setLog] = useState([]);
  useEffect(() => {
    const socket = createLiveSocket({
      url,
      WebSocketImpl,
      onState: setState,
      onFrame: (f) => {
        setFrame(f);
        setLastAt(Date.now());
        if (f.log) setLog((rows) => [{ id: f.at, at: f.at, ...f.log }, ...rows].slice(0, 40));
      },
      onError: () => {},
      min: 4000, // a long first retry, only so the demo's stale and error states stay visible long enough to read
    });
    return () => socket.close();
  }, [url, WebSocketImpl, attempt]);
  return { state, frame, lastAt, log, clearLog: () => setLog([]) };
}

const levelTone = { info: "neutral", warn: "warning", error: "danger" };
const threadTone = { running: "accent", waiting: "neutral", blocked: "warning" };

export function LiveStream() {
  const { t, rich, format } = useI18n();
  const Socket = useMemo(() => createDemoSocket(frameFactory()), []);
  const [attempt, setAttempt] = useState(0);
  const { state, frame, lastAt, log, clearLog } = useLiveSocket(ENDPOINT, Socket, attempt);
  const now = useNow();
  const stale = state !== "live" || isStale(lastAt, now);
  const [paused, setPaused] = useState(false);
  const [frozen, setFrozen] = useState([]);
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    if (state === "live") setClosed(false);
  }, [state]);

  const shown = paused ? frozen : log;
  const seconds = lastAt === null ? 0 : Math.round((now - lastAt) / 1000);
  const none = t("value.none");
  // "v4", localized, with its own <m> tag; the messages that embed it leave that placeholder untagged, so tags never nest.
  const version = (v) => t("version.label", { v }); // check-ignore: t-tagged the tagged string is embedded in rich() messages

  return (
    <AppShell
      brand="telemetry"
      title={t("live.title")}
      actions={
        <>
          <Connection state={state} />
          <Button size="sm" onClick={() => Socket.dropAll()}>{t("live.simulateDrop")}</Button>
          <Preferences />
        </>
      }
      status={
        <>
          <span>{rich("live.endpoint", { url: ENDPOINT })}</span>
          <span>{rich("live.schema", { version: frame ? version(frame.v) : none })}</span>
          <span>{lastAt === null ? t("live.noMessage") : rich("live.lastMessage", { time: format.time(new Date(lastAt)) })}</span>
        </>
      }
    >
      {state === "reconnecting" && !closed && (
        <ErrorBlock level={2} title={t("live.error.title")} detail={ENDPOINT} onRetry={() => setAttempt((n) => n + 1)} onClose={() => setClosed(true)}>
          {rich("live.error.detail", { count: seconds })}
        </ErrorBlock>
      )}
      {frame && frame.v !== SCHEMA_EXPECTED && <Notice>{rich("live.schemaMismatch", { remote: version(frame.v), local: version(SCHEMA_EXPECTED) })}</Notice>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {/* The halo marks the one figure that is live; it goes the moment the data stops being current. */}
        <Stat stale={stale} glow={stale ? "" : "accent"} label={t("live.stat.rate")} value={frame ? format.number(frame.rate) : none} />
        <Stat stale={stale} label={rich("live.stat.latency")} value={frame ? format.unit(frame.p95, "millisecond") : none} />
        <Stat stale={stale} label={t("live.stat.dropped")} value={frame ? format.number(frame.dropped) : none} />
        <Stat stale={stale} label={t("live.stat.queue")} value={frame ? format.number(frame.queue) : none}>
          {frame && (
            <Meter
              value={frame.queue}
              max={QUEUE_CAPACITY}
              tone={loadTone(frame.queue / QUEUE_CAPACITY)}
              marks={LOAD_MARKS}
              caption={t("live.stat.capacity")}
              display={format.percent(frame.queue / QUEUE_CAPACITY, 0)}
            />
          )}
        </Stat>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Panel title={t("live.threads")} flush>
          <div className={cx(stale && "opacity-(--opacity-stale)")}>
            <Table
              compact
              columns={[
                { key: "id", label: t("table.thread"), mono: true },
                { key: "state", label: t("table.state") },
                { key: "cpu", label: t("table.cpu"), numeric: true },
                { key: "heap", label: t("table.heap"), numeric: true },
              ]}
              rows={(frame?.threads ?? []).map((th) => ({
                id: th.id,
                state: <Chip tone={threadTone[th.state]}>{t(`thread.${th.state}`)}</Chip>,
                cpu: <CellBar value={th.cpu} label={t("table.cpu")}>{format.percent(th.cpu, 0)}</CellBar>,
                heap: format.unit(th.heap, "megabyte"),
              }))}
            />
          </div>
        </Panel>

        <Panel
          title={t("live.log")}
          flush
          actions={
            <>
              <Button
                size="sm"
                onClick={() => {
                  setFrozen(log);
                  setPaused((p) => !p);
                }}
              >
                {paused ? t("live.resume") : t("live.pause")}
              </Button>
              <Button size="sm" onClick={clearLog}>{t("live.clear")}</Button>
            </>
          }
        >
          {shown.length === 0 ? (
            <div className="p-3"><Empty>{t("live.log.empty")}</Empty></div>
          ) : (
            <Table
              compact
              rowKey="id"
              columns={[
                { key: "time", label: t("table.time"), mono: true },
                { key: "level", label: t("table.level") },
                { key: "msg", label: t("table.message"), mono: true },
              ]}
              rows={shown.slice(0, 8).map((r) => ({
                id: r.id,
                time: format.timestamp(new Date(r.at)),
                level: <Chip mono tone={levelTone[r.level]}>{r.level}</Chip>,
                msg: r.msg,
              }))}
            />
          )}
        </Panel>
      </div>
    </AppShell>
  );
}

/* ------------------------------------------------------------------ DevOps */

const pipelines = [
  { id: "p1", repo: "billing-api", branch: "main", stage: "deploy", status: "running", seconds: 312, sha: "9f8e7d6" },
  { id: "p2", repo: "web-checkout", branch: "feat/promo-codes", stage: "test", status: "failed", seconds: 604, sha: "3c1a0be" },
  { id: "p3", repo: "auth-service", branch: "main", stage: "deploy", status: "passed", seconds: 421, sha: "b72e419" },
  { id: "p4", repo: "search-indexer", branch: "fix/backfill-lag", stage: "build", status: "queued", seconds: 0, sha: "e0d54a8" },
  { id: "p5", repo: "notifications", branch: "main", stage: "deploy", status: "passed", seconds: 238, sha: "5a9c2f1" },
];
const pipelineTone = { running: "accent", failed: "danger", passed: "success", queued: "neutral" };
const environments = [
  { id: "prod", name: "production", version: "2024.11.3", at: new Date("2026-11-01T09:14:40"), state: "healthy" },
  { id: "stage", name: "staging", version: "2024.11.4-rc1", at: new Date("2026-11-01T11:02:05"), state: "healthy" },
  { id: "dev", name: "development", version: "2024.11.4-rc2", at: new Date("2026-11-01T12:40:31"), state: "degraded" },
];
const stateTone = { healthy: "success", degraded: "warning", down: "danger" };
const reviews = [
  { id: "r1", title: "Retry idempotency keys on 5xx", author: "Dana", hours: 3 },
  { id: "r2", title: "Move feature flags to the edge", author: "Marcus", hours: 7 },
  { id: "r3", title: "Drop legacy webhook signer", author: "Priya", hours: 26 },
];

export function DevOps() {
  const { t, rich, format } = useI18n();
  const [selected, setSelected] = useState("r1");
  // Re-running a failed pipeline: the button is `loading` only while the (simulated) request runs, then the row is running again.
  const [retrying, setRetrying] = useState(null);
  const [rerun, setRerun] = useState({});
  useEffect(() => {
    if (!retrying) return;
    const id = setTimeout(() => {
      setRerun((r) => ({ ...r, [retrying]: true }));
      setRetrying(null);
    }, 1500);
    return () => clearTimeout(id);
  }, [retrying]);
  return (
    <AppShell
      brand="deploys"
      title={t("devops.title")}
      actions={<Preferences />}
      status={
        <>
          <span>{rich("range.lastHours", { count: 24 })}</span>
          <span>{rich("devops.updated", { time: format.time(new Date("2026-11-01T13:05:12")) })}</span>
        </>
      }
    >
      {/* The title is data, not catalog text: FSI...PDI isolate it so its direction never reorders the sentence around it. */}
      <Notice tone="danger">{rich("devops.incidentSummary", { id: "INC-2041", title: "\u2068Elevated 5xx on payments-gateway\u2069" })}</Notice>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t("devops.stat.deploys")} value={format.number(14)} delta={<Delta direction="up" label={t("delta.up")}>{format.signed(3, 0)}</Delta>} />
        <Stat label={t("devops.stat.failureRate")} value={format.percent(0.042)} delta={<Delta direction="down" tone="success" label={t("delta.down")}>{format.signedPercent(-0.008, 1)}</Delta>} />
        <Stat label={t("devops.stat.leadTime")} value={format.unit(2.2, "hour", 1)} delta={<Delta direction="flat" label={t("delta.flat")}>{format.signed(0, 1)}</Delta>} />
        <Stat label={t("devops.stat.restore")} value={format.unit(38, "minute")} delta={<Delta direction="up" tone="danger" label={t("delta.up")}>{format.signed(6, 0)}</Delta>} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <Panel title={t("devops.pipelines")} flush>
          <Table
            compact
            columns={[
              { key: "repo", label: t("table.repository"), mono: true },
              { key: "branch", label: t("table.branch"), mono: true },
              { key: "status", label: t("table.status") },
              { key: "duration", label: t("table.duration"), numeric: true },
              { key: "sha", label: t("table.commit"), mono: true },
            ]}
            rows={pipelines.map((p) => {
              const status = rerun[p.id] ? "running" : p.status;
              const busy = retrying === p.id;
              return {
                id: p.id,
                repo: p.repo,
                branch: p.branch,
                status: (
                  <span className="inline-flex items-center gap-2">
                    <Chip tone={pipelineTone[status]}>{t(`pipeline.${status}`)}</Chip>
                    {status === "failed" && (
                      <Button size="sm" loading={busy} disabled={retrying !== null} onClick={() => setRetrying(p.id)}>
                        {busy ? t("action.retrying") : t("action.retry")}
                      </Button>
                    )}
                  </span>
                ),
                duration: p.seconds ? format.unit(Math.round(p.seconds / 60), "minute") : t("value.none"),
                sha: p.sha,
              };
            })}
          />
        </Panel>

        <div className="grid content-start gap-4">
          <Panel title={t("devops.environments")} flush>
            <Table
              compact
              columns={[
                { key: "name", label: t("table.environment") },
                { key: "version", label: t("table.version"), mono: true },
                { key: "at", label: t("table.deployed"), mono: true },
                { key: "state", label: t("table.state") },
              ]}
              rows={environments.map((e) => ({
                id: e.id,
                name: t(`env.${e.name}`),
                version: e.version,
                at: format.timestamp(e.at),
                state: <Chip tone={stateTone[e.state]}>{t(`state.${e.state}`)}</Chip>,
              }))}
            />
          </Panel>

          <Panel title={t("devops.reviews")} actions={<Chip>{rich("devops.reviewCount", { count: reviews.length })}</Chip>}>
            <div className="grid gap-0.5">
              {reviews.map((r) => (
                <NavItem
                  key={r.id}
                  current={selected === r.id}
                  onClick={() => setSelected(r.id)}
                  name={<span dir="auto">{r.title}</span>}
                  meta={rich("devops.reviewMeta", { author: r.author, age: format.unit(r.hours, "hour") })}
                />
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </AppShell>
  );
}

/* ------------------------------------------------------------------ Infra */

const clusters = [
  { id: "c1", name: "prod-eu-1", region: "eu-west-1", ready: 18, total: 18, cpu: 0.58, mem: 0.71, state: "healthy" },
  { id: "c2", name: "prod-us-1", region: "us-east-1", ready: 21, total: 22, cpu: 0.67, mem: 0.78, state: "degraded" },
  { id: "c3", name: "prod-ap-1", region: "ap-south-1", ready: 9, total: 12, cpu: 0.42, mem: 0.55, state: "degraded" },
];
const nodes = [
  { id: "n1", host: "ip-10-0-4-17", role: "worker", cpu: 0.93, mem: 0.88, disk: 0.91 },
  { id: "n2", host: "ip-10-0-4-22", role: "worker", cpu: 0.81, mem: 0.69, disk: 0.44 },
  { id: "n3", host: "ip-10-0-1-5", role: "control-plane", cpu: 0.37, mem: 0.52, disk: 0.30 },
  { id: "n4", host: "ip-10-0-4-31", role: "worker", cpu: 0.64, mem: 0.74, disk: 0.58 },
];

/** A load cell: the shared table bar with the percentage beside it. */
function Load({ value, label, format }) {
  return <CellBar value={value} label={label}>{format.percent(value, 0)}</CellBar>;
}

export function Infra() {
  const { t, rich, format } = useI18n();
  return (
    <AppShell brand="fleet" title={t("infra.title")} actions={<Preferences />} status={<span>{rich("infra.updated", { time: format.time(new Date("2026-11-01T13:05:12")) })}</span>}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t("infra.stat.nodes")} value={rich("infra.nodesValue", { ready: 48, total: 52 })} />
        {/* A load figure takes its tone color once it crosses a threshold; the bar under it shares the tone. */}
        {[
          ["cpu", 0.61],
          ["memory", 0.74],
          ["storage", 0.82],
        ].map(([key, v]) => (
          <Stat key={key} label={t(`infra.stat.${key}`)} value={format.percent(v, 0)} tone={loadTone(v)}>
            <Meter value={v} label={t(`infra.stat.${key}`)} tone={loadTone(v)} marks={LOAD_MARKS} />
          </Stat>
        ))}
      </div>

      <Panel title={t("infra.clusters")} flush>
        <Table
          compact
          columns={[
            { key: "name", label: t("table.cluster"), mono: true },
            { key: "region", label: t("table.region"), mono: true },
            { key: "nodes", label: t("table.nodes"), numeric: true },
            { key: "cpu", label: t("table.cpu"), numeric: true },
            { key: "mem", label: t("table.memory"), numeric: true },
            { key: "state", label: t("table.state") },
          ]}
          rows={clusters.map((c) => ({
            id: c.id,
            name: c.name,
            region: c.region,
            nodes: rich("infra.nodesValue", { ready: c.ready, total: c.total }),
            cpu: <Load value={c.cpu} label={t("table.cpu")} format={format} />,
            mem: <Load value={c.mem} label={t("table.memory")} format={format} />,
            state: <Chip tone={stateTone[c.state]}>{t(`state.${c.state}`)}</Chip>,
          }))}
        />
      </Panel>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <Panel title={t("infra.hotNodes")} flush>
          <Table
            compact
            columns={[
              { key: "host", label: t("table.host"), mono: true },
              { key: "role", label: t("table.role"), mono: true },
              { key: "cpu", label: t("table.cpu"), numeric: true },
              { key: "mem", label: t("table.memory"), numeric: true },
              { key: "disk", label: t("table.disk"), numeric: true },
            ]}
            rows={nodes.map((n) => ({
              id: n.id,
              host: n.host,
              role: n.role,
              cpu: <Load value={n.cpu} label={t("table.cpu")} format={format} />,
              mem: <Load value={n.mem} label={t("table.memory")} format={format} />,
              disk: <Load value={n.disk} label={t("table.disk")} format={format} />,
            }))}
          />
        </Panel>

        {/* Notices are surface boxes: they sit in a bg well, never directly on the panel's own surface (same color, no edge). */}
        <Panel title={t("infra.alerts")} flush>
          <div className="grid gap-2 bg-bg p-3">
            <Notice tone="danger">{rich("infra.alert.node", { host: "ip-10-0-9-3" })}</Notice>
            <Notice tone="warning">{rich("infra.alert.disk", { host: "ip-10-0-4-17", percent: format.percent(0.91, 0) })}</Notice>
            <Notice tone="warning">{rich("infra.alert.cert", { host: "api.internal", count: 9 })}</Notice>
          </div>
        </Panel>
      </div>
    </AppShell>
  );
}

/* ------------------------------------------------------------------ Market */

const symbols = [
  { sym: "ACME", name: "Acme Industrial", base: 182.4, open: 181.49, vol: 4_120_000 },
  { sym: "NOVA", name: "Nova Semiconductors", base: 94.15, open: 95.28, vol: 9_870_000 },
  { sym: "HLX", name: "Helix Biotech", base: 41.8, open: 41.80, vol: 2_310_000 },
  { sym: "BRDG", name: "Bridgewater Rail", base: 63.02, open: 63.40, vol: 1_540_000 },
  { sym: "QNTA", name: "Quanta Energy", base: 27.65, open: 27.35, vol: 6_020_000 },
  { sym: "ORBT", name: "Orbit Logistics", base: 118.9, open: 120.09, vol: 880_000 },
];

/** Simulated quotes: a random walk every second. In a real app the same shape arrives over the socket (see LiveStream). */
function useQuotes() {
  const rand = useMemo(() => seeded(11), []);
  const [tick, setTick] = useState(0);
  const [quotes, setQuotes] = useState(() => Object.fromEntries(symbols.map((s) => [s.sym, { last: s.base, open: s.open, vol: s.vol }])));
  const [tape, setTape] = useState([]);
  useEffect(() => {
    const id = setInterval(() => {
      setTick((n) => n + 1);
      setQuotes((q) => {
        const next = {};
        for (const s of symbols) {
          const last = Math.max(1, q[s.sym].last * (1 + (rand() - 0.5) * 0.004));
          next[s.sym] = { ...q[s.sym], last, vol: q[s.sym].vol + Math.round(rand() * 4000) };
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [rand]);
  useEffect(() => {
    setTape((rows) => [{ id: tick, at: Date.now(), price: quotes.ACME.last, size: 100 + Math.round(rand() * 900), side: rand() > 0.5 ? "buy" : "sell" }, ...rows].slice(0, 7));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);
  return { quotes, tape };
}

function book(mid, rand, side) {
  let total = 0;
  return Array.from({ length: 6 }, (_, i) => {
    const size = 200 + Math.round(rand() * 1200);
    total += size;
    return { id: `${side}${i}`, price: mid + (side === "ask" ? 1 : -1) * (i + 1) * 0.05, size, total };
  });
}

export function Market() {
  const { t, rich, format } = useI18n();
  const { quotes, tape } = useQuotes();
  const [sym, setSym] = useState("ACME");
  const rand = useMemo(() => seeded(3), []);
  const q = quotes[sym];
  const change = q.last - q.open;
  const dir = change > 0.005 ? "up" : change < -0.005 ? "down" : "flat";
  const asks = useMemo(() => book(q.last, rand, "ask"), [Math.round(q.last * 20)]); // eslint-disable-line react-hooks/exhaustive-deps
  const bids = useMemo(() => book(q.last, rand, "bid"), [Math.round(q.last * 20)]); // eslint-disable-line react-hooks/exhaustive-deps
  const depthMax = Math.max(asks.at(-1).total, bids.at(-1).total);
  const usd = (n) => format.currency(n, "USD");
  const bookColumns = (label) => [
    { key: "price", label: t("table.price"), numeric: true },
    { key: "size", label: t("table.size"), numeric: true },
    { key: "depth", label: label, numeric: true },
  ];
  // Depth is a quantity, not a state: both sides use the accent, and the panel title says which side it is.
  const bookRows = (rows) =>
    rows.map((r) => ({
      id: r.id,
      price: usd(r.price),
      size: format.number(r.size),
      depth: <CellBar value={r.total} max={depthMax} label={t("table.depth")} tone="accent" marks={[]} />,
    }));

  return (
    <AppShell
      brand="ticker"
      title={t("market.title")}
      actions={
        <>
          <Connection state="live" />
          <Chip tone="success">{t("market.status.open")}</Chip>
          <Preferences />
        </>
      }
      status={<span>{rich("market.updated", { time: format.time(new Date(tape[0]?.at ?? Date.now())) })}</span>}
    >
      <Notice tone="accent">{t("market.disclaimer")}</Notice>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <Panel title={t("market.watchlist")} flush>
          <Table
            compact
            columns={[
              { key: "sym", label: t("table.symbol") },
              { key: "name", label: t("table.name") },
              { key: "last", label: t("table.last"), numeric: true },
              { key: "chg", label: t("table.change"), numeric: true },
              { key: "vol", label: t("table.volume"), numeric: true },
            ]}
            rows={symbols.map((s) => {
              const v = quotes[s.sym];
              const d = v.last - v.open;
              const direction = d > 0.005 ? "up" : d < -0.005 ? "down" : "flat";
              return {
                id: s.sym,
                sym: <Button variant="link" aria-current={sym === s.sym ? "true" : undefined} onClick={() => setSym(s.sym)}><Mono>{s.sym}</Mono></Button>,
                name: s.name,
                last: usd(v.last),
                chg: <Delta direction={direction} label={t(`delta.${direction}`)}>{format.signedPercent(d / v.open)}</Delta>,
                vol: format.compact(v.vol),
              };
            })}
          />
        </Panel>

        <Panel title={<Mono>{sym}</Mono>} actions={<Delta direction={dir} label={t(`delta.${dir}`)}>{format.signedPercent(change / q.open)}</Delta>}>
          {/* Stat tiles are surface boxes: they sit in a bg well, never directly on the panel's own surface (same color, no edge). */}
          <div className="grid grid-cols-2 gap-3 bg-bg p-3">
            <Stat label={t("table.last")} value={usd(q.last)} />
            <Stat label={t("market.openPrice")} value={usd(q.open)} />
            <Stat label={t("table.volume")} value={format.compact(q.vol)} />
            <Stat label={t("market.change")} value={format.signed(change)} delta={<Delta direction={dir} label={t(`delta.${dir}`)}>{format.signedPercent(change / q.open)}</Delta>} />
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title={t("market.bids")} flush><Table compact columns={bookColumns(t("table.depth"))} rows={bookRows(bids)} /></Panel>
        <Panel title={t("market.asks")} flush><Table compact columns={bookColumns(t("table.depth"))} rows={bookRows(asks)} /></Panel>
        <Panel title={t("market.tape")} flush>
          <Table
            compact
            columns={[
              { key: "time", label: t("table.time"), mono: true },
              { key: "price", label: t("table.price"), numeric: true },
              { key: "size", label: t("table.size"), numeric: true },
              { key: "side", label: t("table.side") },
            ]}
            rows={tape.map((r) => ({
              id: r.id,
              time: format.timestamp(new Date(r.at)),
              price: usd(r.price),
              size: format.number(r.size),
              // A side is not a state: buy takes the accent, sell stays neutral, and the word carries the meaning.
              side: <Chip tone={r.side === "buy" ? "accent" : "neutral"}>{t(`side.${r.side}`)}</Chip>,
            }))}
          />
        </Panel>
      </div>
    </AppShell>
  );
}

/** A scenario wired to the i18n wrapper. `scenario` is one of LiveStream | DevOps | Infra | Market; `locale` picks the starting language. */
export function Demo({ scenario: Scenario = LiveStream, locale = "en" }) {
  return (
    <I18nProvider initialLocale={locale}>
      <Scenario />
    </I18nProvider>
  );
}
