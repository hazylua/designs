// Whole-screen scenarios to start from. React and Tailwind for layout; the look lives in ../components.css. Copy and adapt; do not import into an app.
//   LiveStream  a technical frontend on a WebSocket to another service, showing live data from a program
//   DevOps      delivery dashboard for a DevOps team
//   Infra       capacity and health dashboard for an infrastructure team
//   Market      stock exchange view with live quotes
//   Rightsize   a decision over dense numbers: which node pools to retire, with a threshold, verdicts, a spend chart and a what-if plan
// These are client-rendered demos for brevity. In an app, server-render the tables and stats and keep only the live updates in a
// `work-area` with a <noscript> notice (see ../pages/html-first.html).
// UI text comes from the catalog; data (host names, tickers, commit messages, log lines, people) is shown as it is.
import { useEffect, useMemo, useState } from "react";
import { Button, CellBar, Chart, Chip, Compact, Connection, CopyButton, Counter, Delta, Description, Dot, Drawer, Empty, Estimate, Field, Freshness, Help, Label, LOAD_MARKS, Link, Meter, Mono, Notice, Output, Panel, Preferences, Release, SegmentedLinks, SideItem, Slider, Stat, StatusArea, Switch, Tab, Table, Tabs, Trend, Upload, Veil, VersionChip, Workbench, cx, loadTone, useEnhanced } from "../react/components.jsx";
import { I18nProvider, useI18n } from "../i18n/react.jsx";
import { createDemoSocket, createLiveSocket, isStale } from "../pages/live-socket.js";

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

/* ------------------------------------------------------------------ LiveStream */

const ENDPOINT = "ws://127.0.0.1:7421/telemetry";
const SCHEMA_EXPECTED = 3;
const QUEUE_CAPACITY = 64;
const LOG_ROWS = 8;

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
  const { t, rich, format, runs } = useI18n();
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
    <Workbench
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
          <span className="swap">
            <span data-current={!frame || undefined}>{rich("live.schema", { version: none })}</span>
            <span data-current={frame ? true : undefined}>{rich("live.schema", { version: version(frame?.v ?? SCHEMA_EXPECTED) })}</span>
          </span>
          <span className="swap">
            <span data-current={lastAt === null || undefined}>{t("live.noMessage")}</span>
            <span data-current={lastAt !== null || undefined}>{rich("live.lastMessage", { time: format.time(new Date(lastAt ?? 0)) })}</span>
          </span>
          <StatusArea message={frame && frame.v !== SCHEMA_EXPECTED ? { runs: runs("live.schemaMismatch", { remote: version(frame.v), local: version(SCHEMA_EXPECTED) }), tone: "warning" } : null} />
        </>
      }
    >
      {/* The failure covers the view, which stays faintly visible; nothing moves when it comes or goes. */}
      <Veil
        active={state === "reconnecting" && !closed}
        notice={
          <Notice failure level={2} title={t("live.error.title")} detail={ENDPOINT} onRetry={() => setAttempt((n) => n + 1)} onClose={() => setClosed(true)}>
            {rich("live.error.detail", { count: seconds })}
          </Notice>
        }
      >
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {/* The halo marks the one figure that is live; it goes the moment the data stops being current. */}
            <Stat stale={stale} glow={stale ? "" : "accent"} label={t("live.stat.rate")} value={frame ? format.number(frame.rate) : none} />
            <Stat stale={stale} label={rich("live.stat.latency")} value={frame ? format.unit(frame.p95, "millisecond") : none} />
            <Stat stale={stale} label={t("live.stat.dropped")} value={frame ? format.number(frame.dropped) : none} />
            <Stat stale={stale} label={t("live.stat.queue")} value={frame ? format.number(frame.queue) : none}>
              <Meter
                className={frame ? undefined : "reserved"}
                value={frame?.queue ?? 0}
                max={QUEUE_CAPACITY}
                tone={loadTone((frame?.queue ?? 0) / QUEUE_CAPACITY)}
                marks={LOAD_MARKS}
                caption={t("live.stat.capacity")}
                display={format.percent((frame?.queue ?? 0) / QUEUE_CAPACITY, 0)}
              />
            </Stat>
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <Panel title={t("live.threads")} flush>
              <div data-stale={stale || undefined} className={cx(stale && "faded")}>
                <Table
                  fixed
                  tight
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
              {/* Eight rows from the start, whose values change in place: the log rolls and nothing around it moves. */}
              <div className="table-wrap">
                <Table
                  fixed
                  tight
                  className="min-w-[36rem]"
                  columns={[
                    { key: "time", label: t("table.time"), mono: true, width: "6rem" },
                    { key: "level", label: t("table.level"), width: "5rem" },
                    { key: "msg", label: t("table.message"), mono: true },
                  ]}
                  rows={Array.from({ length: LOG_ROWS }, (_, i) => {
                    const r = shown[i];
                    if (r) return { id: i, time: format.timestamp(new Date(r.at)), level: <Chip mono tone={levelTone[r.level]}>{r.level}</Chip>, msg: r.msg };
                    return {
                      id: i,
                      time: <span className="reserved">{format.timestamp(new Date(0))}</span>,
                      level: <Chip mono className="reserved">info</Chip>,
                      msg: i === 0 && shown.length === 0 ? <Empty>{t("live.log.empty")}</Empty> : "",
                    };
                  })}
                />
              </div>
            </Panel>
          </div>
        </div>
      </Veil>
    </Workbench>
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
    <Workbench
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
            tight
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
              tight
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
                <SideItem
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
    </Workbench>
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

const INFRA_STATUS = [
  ["infra.status.maintenance", "neutral"],
  ["infra.status.draining", "accent"],
  ["infra.status.deployed", "success"],
];

export function Infra() {
  const { t, rich, runs, format } = useI18n();
  // The StatusArea's messages are simulated: each replaces the last, and after the third the area is wiped, then it starts over.
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => (s + 1) % (INFRA_STATUS.length + 1)), 6000);
    return () => clearInterval(id);
  }, []);
  const statusAt = new Date(new Date("2026-11-01T13:05:12").getTime() + step * 6000);
  const message = INFRA_STATUS[step] && { runs: runs(INFRA_STATUS[step][0]), tone: INFRA_STATUS[step][1], time: format.timestamp(statusAt), datetime: statusAt.toISOString() };
  return (
    <Workbench
      brand="fleet"
      title={t("infra.title")}
      actions={<Preferences />}
      status={
        <>
          <span>{rich("infra.updated", { time: format.time(new Date("2026-11-01T13:05:12")) })}</span>
          <StatusArea message={message} />
        </>
      }
    >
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
          tight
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
            tight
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

                <Panel title={t("infra.alerts")} flush>
          <div className="well grid gap-2">
            <Notice tone="danger">{rich("infra.alert.node", { host: "ip-10-0-9-3" })}</Notice>
            <Notice tone="warning">{rich("infra.alert.disk", { host: "ip-10-0-4-17", percent: format.percent(0.91, 0) })}</Notice>
            <Notice tone="warning">{rich("infra.alert.cert", { host: "api.internal", count: 9 })}</Notice>
          </div>
        </Panel>
      </div>
    </Workbench>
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

/** Closing prices of the last ten sessions, simulated once: the sparkline of each symbol. */
const closes = (() => {
  const rand = seeded(29);
  return Object.fromEntries(
    symbols.map((s) => {
      let price = s.open * (0.94 + rand() * 0.12);
      const days = Array.from({ length: 9 }, () => (price *= 1 + (rand() - 0.5) * 0.04));
      return [s.sym, [...days, s.open]];
    }),
  );
})();

/** Simulated quotes: a random walk every second. In a real app the same shape arrives over the socket (see LiveStream). */
const TAPE_ROWS = 7;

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
    setTape((rows) => [{ id: tick, at: Date.now(), price: quotes.ACME.last, size: 100 + Math.round(rand() * 900), side: rand() > 0.5 ? "buy" : "sell" }, ...rows].slice(0, TAPE_ROWS));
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
    <Workbench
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
            fixed
            tight
            columns={[
              { key: "sym", label: t("table.symbol") },
              { key: "name", label: t("table.name") },
              { key: "last", label: t("table.last"), numeric: true },
              { key: "chg", label: t("table.change"), numeric: true },
              { key: "trend", label: t("table.trend"), numeric: true, secondary: true },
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
                trend: <Trend values={closes[s.sym]} />,
                vol: format.compact(v.vol),
              };
            })}
          />
        </Panel>

        <Panel flush title={<Mono>{sym}</Mono>} actions={<Delta direction={dir} label={t(`delta.${dir}`)}>{format.signedPercent(change / q.open)}</Delta>}>
                    <div className="well grid grid-cols-2 gap-3">
            <Stat label={t("table.last")} value={usd(q.last)} />
            <Stat label={t("market.openPrice")} value={usd(q.open)} />
            <Stat label={t("table.volume")} value={format.compact(q.vol)} />
            <Stat label={t("market.change")} value={format.signed(change)} delta={<Delta direction={dir} label={t(`delta.${dir}`)}>{format.signedPercent(change / q.open)}</Delta>} />
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title={t("market.bids")} flush><Table fixed tight columns={bookColumns(t("table.depth"))} rows={bookRows(bids)} /></Panel>
        <Panel title={t("market.asks")} flush><Table fixed tight columns={bookColumns(t("table.depth"))} rows={bookRows(asks)} /></Panel>
        <Panel title={t("market.tape")} flush>
          <Table
            fixed
            tight
            columns={[
              { key: "time", label: t("table.time"), mono: true },
              { key: "price", label: t("table.price"), numeric: true },
              { key: "size", label: t("table.size"), numeric: true },
              { key: "side", label: t("table.side") },
            ]}
            rows={Array.from({ length: TAPE_ROWS }, (_, i) => {
              const r = tape[i];
              // Seven rows from the start, whose values change in place: the tape rolls and nothing around it moves.
              if (!r) return { id: i, time: <span className="reserved">{format.timestamp(new Date(0))}</span>, price: "", size: "", side: <Chip className="reserved">{t("side.buy")}</Chip> };
              return {
                id: i,
                time: format.timestamp(new Date(r.at)),
                price: usd(r.price),
                size: format.number(r.size),
                // A side is not a state: buy takes the accent, sell stays neutral, and the word carries the meaning.
                side: <Chip tone={r.side === "buy" ? "accent" : "neutral"}>{t(`side.${r.side}`)}</Chip>,
              };
            })}
          />
        </Panel>
      </div>
    </Workbench>
  );
}

/* ------------------------------------------------------------------ Rightsize */

/** Node pools by cluster. `idle` is the share of time a pool sat idle over two weeks and `days` its last seven daily values; `history` is false for a pool too new to trust. */
const poolGroups = [
  {
    cluster: "prod-eu-1",
    pools: [
      { id: "eu-batch", short: "batch", idle: 0.71, perDay: 212, nodes: 14, days: [0.58, 0.6, 0.63, 0.66, 0.66, 0.69, 0.71] },
      { id: "eu-api", short: "api", idle: 0.28, perDay: 340, nodes: 18, days: [0.33, 0.31, 0.3, 0.3, 0.29, 0.28, 0.28] },
      { id: "eu-cache", short: "cache", idle: 0.54, perDay: 96, nodes: 6, days: [0.52, 0.53, 0.55, 0.54, 0.53, 0.54, 0.54] },
    ],
  },
  {
    cluster: "prod-us-1",
    pools: [
      { id: "us-ml", short: "training", idle: 0.81, perDay: 610, nodes: 6, days: [0.86, 0.84, 0.85, 0.83, 0.82, 0.8, 0.81] },
      { id: "us-batch", short: "batch", idle: 0.64, perDay: 188, nodes: 12, days: [0.6, 0.61, 0.6, 0.62, 0.63, 0.63, 0.64] },
      { id: "us-web", short: "web", idle: 0.19, perDay: 420, nodes: 22, days: [0.19, 0.2, 0.19, 0.18, 0.19, 0.19, 0.19] },
    ],
  },
  {
    cluster: "prod-ap-1",
    pools: [
      { id: "ap-jobs", short: "jobs", idle: 0.57, perDay: 74, nodes: 5, history: false, days: [null, null, null, 0.59, 0.58, 0.58, 0.57] },
      { id: "ap-web", short: "web", idle: 0.33, perDay: 150, nodes: 9, days: [0.3, 0.31, 0.31, 0.32, 0.32, 0.33, 0.33] },
    ],
  },
];
const allPools = poolGroups.flatMap((g) => g.pools.map((p) => ({ ...p, cluster: g.cluster, name: `${g.cluster}/${p.short}` })));
const RECOMMENDED = 55; // a percentage: where the saving stops growing faster than the risk, computed by the service
const REVIEW_MARGIN = 3; // points on each side of the threshold where a person should look
const DRAIN_BUDGET = 40; // nodes one maintenance window can drain
const METRICS = "metrics.internal";

/** One verdict per pool and one tone per verdict: the tint, the dot, the chip and the difference all read this. */
const verdictTone = { retire: "success", review: "warning", keep: "neutral" };
const verdictOf = (idle, threshold) => {
  const distance = (idle - threshold / 100) * 100;
  return Math.abs(distance) <= REVIEW_MARGIN ? "review" : distance > 0 ? "retire" : "keep";
};
const toneRow = (tone) => (tone === "neutral" ? undefined : tone);

/** Spend per day: ninety days measured, then two weeks forecast. Simulated once; `null` is a day with no value of that kind. */
const spendDays = (() => {
  const rand = seeded(21);
  const last = Date.UTC(2026, 10, 3);
  const day = 86_400_000;
  const measured = Array.from({ length: 90 }, (_, i) => Math.round(2360 + Math.sin(i / 8) * 150 - i * 1.6 + rand() * 70 - ((i + 2) % 7 < 2 ? 130 : 0)));
  const end = measured[89];
  const ahead = Array.from({ length: 14 }, (_, i) => Math.round(end - (i + 1) * 9 - ((i + 3) % 7 < 2 ? 110 : 0)));
  return {
    dates: Array.from({ length: 104 }, (_, i) => new Date(last + (i - 89) * day)),
    actual: [...measured, ...ahead.map(() => null)],
    // The forecast starts from the last measured day, so the two lines meet.
    forecast: [...measured.slice(0, 89).map(() => null), end, ...ahead],
  };
})();

/** The view named in the address (`#plan`), so each tab is a real link that can be shared. */
function useHashView(views, fallback) {
  const [view, setView] = useState(fallback);
  useEffect(() => {
    const read = () => {
      const hash = window.location.hash.slice(1);
      setView(views.includes(hash) ? hash : fallback);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [views, fallback]);
  return view;
}

const VIEWS = ["pools", "spend", "plan"];

export function Rightsize() {
  const { t, rich, format } = useI18n();
  const view = useHashView(VIEWS, "pools");
  const now = useNow(30_000);
  const [loadedAt, setLoadedAt] = useState(() => Date.now() - 6 * 60_000);
  const [failed, setFailed] = useState(false);
  const [closed, setClosed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [threshold, setThreshold] = useState(RECOMMENDED);
  const [bill, setBill] = useState(null);
  const usd = (n) => format.currency(n, "USD", 0);

  const shell = {
    brand: "rightsize",
    title: t("rightsize.title"),
    badge: <VersionChip version="1.4.0" drawer="rightsize-changes" />,
    tabs: (
      <Tabs label={t("rightsize.tabs")}>
        {VIEWS.map((id) => (
          <Tab key={id} href={`#${id}`} current={view === id}>
            <Compact full={t(`rightsize.tab.${id}`)} short={t(`rightsize.tab.${id}.short`)} />
          </Tab>
        ))}
      </Tabs>
    ),
    actions: (
      <>
        <Button size="sm" onClick={() => { setFailed(true); setClosed(false); }}>{t("rightsize.simulateFailure")}</Button>
        <Preferences />
      </>
    ),
    status: <Freshness source={METRICS} at={loadedAt} now={now} failed={failed} />,
  };

  return (
    <Workbench {...shell}>
      {/* A failed refresh keeps the last good values on screen, faded, says so in the footer, and offers a retry on a Veil over them. The retry keeps the Veil until it ends. */}
      <Veil
        active={refreshing || (failed && !closed)}
        label={t("veil.updating")}
        notice={
          !refreshing && (
            <Notice failure
              title={t("rightsize.refresh.title")}
              detail={METRICS}
              onRetry={() => {
                setRefreshing(true);
                setTimeout(() => {
                  setRefreshing(false);
                  setFailed(false);
                  setLoadedAt(Date.now());
                }, 900);
              }}
              onClose={() => setClosed(true)}
            >
              {t("rightsize.refresh.detail")}
            </Notice>
          )
        }
      >
        <div className={cx("grid gap-4", failed && "faded")}>
          {view === "pools" && <PoolsView threshold={threshold} onThreshold={setThreshold} usd={usd} bill={bill} />}
          {view === "spend" && <SpendView usd={usd} />}
          {view === "plan" && <PlanView threshold={threshold} usd={usd} onBill={setBill} bill={bill} />}
        </div>
      </Veil>

      {/* Release notes are data in the language they were written in, so they carry `lang`; only the frame is catalog text. */}
      <Drawer id="rightsize-changes" title={t("release.title")} closeLabel={t("release.close")}>
        <Release lang="en" version="1.4.0" date={new Date("2026-10-28T12:00:00Z")} focus="the drain budget and the commands you can copy." />
        <Release lang="en" version="1.3.0" date={new Date("2026-09-30T12:00:00Z")} focus="a spend forecast, drawn as a dashed line." />
        <Release lang="en" version="1.2.0" date={new Date("2026-08-19T12:00:00Z")} focus="pools grouped by cluster, with a rollup you can read closed." />
      </Drawer>
    </Workbench>
  );
}

function PoolsView({ threshold, onThreshold, usd, bill }) {
  const { t, rich, format } = useI18n();
  const enhanced = useEnhanced();
  const [sort, setSort] = useState({ key: "cost", direction: "descending" });
  const judged = allPools.map((p) => ({ ...p, verdict: verdictOf(p.idle, threshold) }));
  const retire = judged.filter((p) => p.verdict === "retire");
  const saving = retire.reduce((sum, p) => sum + p.perDay * 30, 0);
  const largest = retire.reduce((top, p) => (p.perDay > (top?.perDay ?? 0) ? p : top), null);
  const share = largest ? (largest.perDay * 30) / saving : 0;
  const trusted = allPools.filter((p) => p.history !== false).length;
  const sortBy = (key) => () => setSort((s) => ({ key, direction: s.key === key && s.direction === "descending" ? "ascending" : "descending" }));
  const fields = { idle: (p) => p.idle, cost: (p) => p.perDay };
  const order = (a, b) => (sort.direction === "ascending" ? 1 : -1) * (fields[sort.key](a) - fields[sort.key](b));
  const sortedName = { idle: t("rightsize.col.idle"), cost: t("rightsize.col.cost") }[sort.key];

  return (
    <>
      <Notice tone="neutral">{t("rightsize.estimateNote")}</Notice>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {/* An estimate says so, in the value and in the words around it. */}
        <Stat label={t("rightsize.stat.saving")} value={<Estimate>{usd(saving)}</Estimate>} />
        {/* Data health: how far to trust the figures, with the reason one click away. */}
        <Stat
          label={<>{t("rightsize.stat.coverage")}<Help label={t("rightsize.stat.coverageHelp")}>{t("rightsize.stat.coverageText")}</Help></>}
          value={format.percent(trusted / allPools.length, 0)}
        >
          <span className="stat__note">{rich("rightsize.stat.coverageDetail", { ok: trusted, total: allPools.length, days: 14 })}</span>
        </Stat>
        <Stat
          label={<>{t("rightsize.stat.concentration")}<Help label={t("rightsize.stat.concentrationHelp")}>{t("rightsize.stat.concentrationText")}</Help></>}
          value={format.percent(share, 0)}
          tone={share >= 0.5 ? "warning" : undefined}
        >
          {largest && <Mono className="stat__note">{largest.name}</Mono>}
        </Stat>
        {/* A tile with no value keeps its place and says what to do next. */}
        {bill ? (
          <Stat label={t("rightsize.stat.bill")} value={usd(bill.total)} />
        ) : (
          <Stat empty label={t("rightsize.stat.bill")} value={t("value.none")}>
            <Link href="#plan" className="link">{t("rightsize.stat.billHint")}</Link>
          </Stat>
        )}
      </div>

      <Panel title={t("rightsize.threshold.title")}>
        {/* A form, so the threshold works without script: the slider and the recommended value both submit. Script applies them at once. */}
        <form method="get" onSubmit={(e) => e.preventDefault()} className="grid items-start gap-x-6 gap-y-3 lg:grid-cols-[minmax(0,1fr)_auto]">
          <Field>
            <Label>{t("rightsize.threshold")}</Label>
            <Slider
              name="threshold"
              min={20}
              max={90}
              step={1}
              value={threshold}
              marker={RECOMMENDED}
              aria-valuetext={format.percent(threshold / 100, 0)}
              onChange={(e) => onThreshold(Number(e.target.value))}
            />
            <Description>{rich("rightsize.threshold.help", { margin: REVIEW_MARGIN })}</Description>
          </Field>
          <div className="flex flex-wrap items-center gap-3 lg:justify-end">
            <output dir="ltr" className="font-mono text-title leading-none font-semibold tabular-nums">{format.percent(threshold / 100, 0)}</output>
            {threshold === RECOMMENDED ? (
              <Chip tone="accent">{t("rightsize.recommended")}</Chip>
            ) : (
              <Button size="sm" type="submit" name="threshold" value={RECOMMENDED} onClick={() => onThreshold(RECOMMENDED)}>
                {rich("rightsize.useRecommended", { value: format.percent(RECOMMENDED / 100, 0) })}
              </Button>
            )}
            <Chip tone={retire.length ? "success" : "neutral"}>{rich("rightsize.rollup", { count: retire.length })}</Chip>
            <noscript><Button size="sm" type="submit">{t("prefs.apply")}</Button></noscript>
          </div>
        </form>
      </Panel>

      <Panel title={t("rightsize.tab.pools")} flush>
        <Table
          tight
          caption={t(sort.direction === "ascending" ? "sort.ascending" : "sort.descending", { column: sortedName })}
          sort={{ key: sort.key, direction: sort.direction }}
          columns={[
            { key: "name", label: t("rightsize.col.pool") },
            { key: "idle", label: t("rightsize.col.idle"), short: t("rightsize.col.idle.short"), numeric: true, sortHref: "?sort=idle", onSort: sortBy("idle") },
            { key: "trend", label: t("rightsize.col.trend"), numeric: true, secondary: true },
            { key: "cost", label: t("rightsize.col.cost"), short: t("rightsize.col.cost.short"), numeric: true, sortHref: "?sort=cost", onSort: sortBy("cost") },
            { key: "vs", label: t("rightsize.col.vs"), short: t("rightsize.col.vs.short"), numeric: true },
            { key: "action", label: t("rightsize.col.action"), secondary: true },
          ]}
          rowProps={(r) => ({ "data-tone": toneRow(r.tone) })}
          groups={poolGroups.map((g) => {
            const rows = judged.filter((p) => p.cluster === g.cluster).sort(order);
            const toRetire = rows.filter((p) => p.verdict === "retire").length;
            return {
              id: g.cluster,
              label: <Mono>{g.cluster}</Mono>,
              toggleLabel: t("table.groupToggle", { name: g.cluster }),
              count: format.number(rows.length),
              summary: toRetire > 0 && <Chip tone="success">{rich("rightsize.rollup", { count: toRetire })}</Chip>,
              rows: rows.map((p) => {
                const tone = verdictTone[p.verdict];
                const word = t(`rightsize.verdict.${p.verdict}`);
                const distance = p.idle - threshold / 100;
                const direction = Math.abs(distance) < 0.005 ? "flat" : distance > 0 ? "up" : "down";
                return {
                  id: p.id,
                  tone,
                  name: (
                    <span className="flex flex-wrap items-center gap-2">
                      <Dot tone={tone} />
                      {/* The group row already names the cluster, so a narrow table drops the prefix. */}
                      <Mono><Compact full={p.name} short={p.short} /></Mono>
                      {/* The action column is hidden on a narrow table: the word moves here, so the verdict is never color alone. */}
                      <Chip tone={tone} className="table__narrow-only">{word}</Chip>
                    </span>
                  ),
                  idle: format.percent(p.idle, 0),
                  // The row's one tone is its verdict: the trend stays neutral, so nothing on the row argues with it.
                  trend: <Trend values={p.days} good="none" />,
                  cost: usd(p.perDay),
                  vs: <Delta direction={direction} tone={tone} label={t(`delta.${direction}`)}>{format.signedPercent(distance, 0)}</Delta>,
                  action: <Chip tone={tone}>{word}</Chip>,
                };
              }),
            };
          })}
        />
      </Panel>
    </>
  );
}

const RANGES = [7, 30, 90];

function SpendView({ usd }) {
  const { t, rich, format } = useI18n();
  const [range, setRange] = useState(30);
  const ahead = Math.min(14, Math.ceil(range / 2));
  const from = 90 - range;
  const to = 90 + ahead;
  const x = spendDays.dates.slice(from, to);
  const actual = spendDays.actual.slice(from, to);
  const forecast = spendDays.forecast.slice(from, to);
  const measured = actual.filter((v) => v != null);
  const projected = forecast.filter((v) => v != null).slice(1);
  const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
  const change = (measured.at(-1) - measured[0]) / measured[0];
  const direction = Math.abs(change) < 0.0005 ? "flat" : change > 0 ? "up" : "down";
  const day = (d) => format.date(d, { month: "short", day: "numeric", timeZone: "UTC" });
  const snapshot = format.date(new Date(Date.UTC(2026, 10, 3, 3, 0)), { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" });

  return (
    <>
      {/* The range scopes everything below it, so it sits above all of it, in one row. */}
      <div>
        <SegmentedLinks
          label={t("range.label")}
          value={range}
          onSelect={setRange}
          options={RANGES.map((n) => [n, <Mono key={n}>{format.unit(n, "day")}</Mono>, `?range=${n}#spend`])}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label={t("rightsize.spend.average")} value={usd(mean(measured))} />
        <Stat label={t("rightsize.spend.nextWeeks")} value={<Estimate>{usd(mean(projected))}</Estimate>} />
        {/* Spend going down is good. */}
        <Stat
          label={t("rightsize.spend.change")}
          value={format.signedPercent(change, 1)}
          delta={<Delta direction={direction} tone={direction === "up" ? "danger" : direction === "down" ? "success" : "neutral"} label={t(`delta.${direction}`)}>{usd(measured.at(-1) - measured[0])}</Delta>}
        />
      </div>
      <Panel title={t("rightsize.spend.title")}>
        <Chart
          label={t("rightsize.spend.title")}
          x={x}
          formatX={day}
          xLabel={t("table.date")}
          tableLabel={t("chart.table")}
          formatValue={usd}
          zero={false}
          series={[
            { id: "actual", label: t("rightsize.spend.actual"), values: actual, color: 1 },
            { id: "forecast", label: t("rightsize.spend.forecast"), values: forecast, color: 2, dashed: true },
          ]}
        >
          {rich("rightsize.spend.caption", { time: snapshot })}
        </Chart>
      </Panel>
    </>
  );
}

function PlanView({ threshold, usd, onBill, bill }) {
  const { t, rich, format } = useI18n();
  const suggested = (p) => verdictOf(p.idle, threshold) === "retire";
  const [on, setOn] = useState(() => Object.fromEntries(allPools.map((p) => [p.id, suggested(p)])));
  const included = allPools.filter((p) => on[p.id]);
  const baseline = allPools.reduce((sum, p) => sum + p.perDay * 30, 0);
  const gain = included.reduce((sum, p) => sum + p.perDay * 30, 0);
  const change = baseline ? -gain / baseline : 0;
  const nodes = included.reduce((sum, p) => sum + p.nodes, 0);
  const commands = included.map((p) => `fleet pool retire ${p.name} --drain --wait=30m`).join("\n");
  const direction = change < 0 ? "down" : "flat";

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t("rightsize.plan.baseline")} value={usd(baseline)} />
        <Stat label={t("rightsize.plan.current")} value={<Estimate>{usd(baseline - gain)}</Estimate>} />
        <Stat label={t("rightsize.plan.gain")} value={<Estimate>{usd(gain)}</Estimate>} tone={gain > 0 ? "success" : undefined} />
        <Stat
          label={t("rightsize.plan.change")}
          value={<Delta direction={direction} tone={direction === "down" ? "success" : "neutral"} label={t(`delta.${direction}`)}>{format.signedPercent(change, 1)}</Delta>}
        />
      </div>

      <Panel title={t("rightsize.plan.pools")} flush actions={<><span className="text-small text-muted">{t("rightsize.plan.budget")}</span><Counter used={nodes} max={DRAIN_BUDGET} /></>}>
        <Table
          tight
          columns={[
            { key: "on", label: t("rightsize.plan.include") },
            { key: "name", label: t("rightsize.col.pool"), mono: true },
            { key: "nodes", label: t("rightsize.plan.nodes"), numeric: true },
            { key: "saving", label: t("rightsize.plan.saving"), numeric: true },
            { key: "hint", label: t("rightsize.col.action"), secondary: true },
          ]}
          rowProps={(r) => ({ "data-dimmed": r.dimmed || undefined })}
          rows={allPools.map((p) => ({
            id: p.id,
            dimmed: !on[p.id],
            on: (
              <Switch
                name="include"
                value={p.id}
                checked={Boolean(on[p.id])}
                aria-label={t("rightsize.plan.includePool", { name: p.name })}
                onChange={(e) => setOn((state) => ({ ...state, [p.id]: e.target.checked }))}
              />
            ),
            name: p.name,
            nodes: format.number(p.nodes),
            saving: usd(p.perDay),
            hint: suggested(p) && <Chip tone="accent">{t("rightsize.plan.suggested")}</Chip>,
          }))}
        />
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={t("rightsize.plan.commands")} actions={included.length > 0 && <CopyButton text={commands} />}>
          {included.length ? <Output>{commands}</Output> : <Empty>{t("rightsize.plan.empty")}</Empty>}
        </Panel>
        <Panel title={t("rightsize.plan.upload")}>
          <Field>
            <Description>{t("rightsize.plan.uploadHelp")}</Description>
            <Upload
              name="bill"
              accept=".csv"
              aria-label={t("rightsize.plan.upload")}
              loaded={Boolean(bill)}
              onChange={(e) => {
                const file = e.target.files?.[0];
                // A demo: a real app reads the file. Here its size stands in for the total.
                onBill(file ? { name: file.name, size: file.size, total: 62_400 } : null);
              }}
            >
              {bill && <span>{rich("upload.loaded", { name: bill.name, size: format.unit(Math.max(1, Math.round(bill.size / 1024)), "kilobyte") })}</span>}
            </Upload>
          </Field>
        </Panel>
      </div>
    </>
  );
}

/** A scenario wired to the i18n wrapper. `scenario` is one of LiveStream | DevOps | Infra | Market | Rightsize; `locale` picks the starting language. */
export function Demo({ scenario: Scenario = LiveStream, locale = "en" }) {
  return (
    <I18nProvider initialLocale={locale}>
      <Scenario />
    </I18nProvider>
  );
}
