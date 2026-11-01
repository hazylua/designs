# Signal — chart showcase

Three interactive API-performance charts demonstrating the root [design doctrine](../STYLES.md): request traffic, endpoint latency (p50/p95), and HTTP response outcomes. React renders the interface and SVG; Tailwind CSS and a compact token system style it.

## Run

From the workspace root:

```bash
npm --prefix charts install
```

```bash
npm --prefix charts run dev
```

Open http://localhost:5173. The desktop preview configuration is `signal-charts` in `../.claude/launch.json`.

## Verify

```bash
npm --prefix charts test
```

```bash
npm --prefix charts run build
```

## Interactions

- Shared date/endpoint filters update the historical API charts, statistics, and tables only.
- Hover or tap the traffic plot; keyboard users can focus it and use Left/Right, Home/End, or Escape.
- Focus, hover, or tap latency/outcome rows to inspect precise values.
- Each chart has a table-view button. Tables scroll within their own region.
- Switch between selected dark/light palettes; enable patterns for additional visual encoding.
- Export the applied chart data as CSV.
- Expand **Request-state demo** to test success, persistent dismissible errors, retry, and empty results. Every refresh is a local 750 ms simulation. Dismissing an error does not clear the failed status.

## Public WebSocket example

The **Live market stream** panel connects directly from your browser to Coinbase Exchange at `wss://ws-feed.exchange.coinbase.com`. Nothing connects automatically. Choose BTC-USD or ETH-USD, then select **Connect**. Your IP address and product subscription are sent to Coinbase; no keys, account, trades, or backend are involved. Network/provider restrictions may prevent connection.

On open, the client immediately sends:

```json
{"type":"subscribe","product_ids":["BTC-USD"],"channels":["ticker","heartbeat"]}
```

The client validates the subscription acknowledgment and ticker messages (`product_id`, `price`, `time`, optional `sequence`). Unknown, malformed, wrong-product, duplicate, and out-of-order ticks are ignored. Heartbeats indicate transport health, not a new price. A socket opening alone never means the stream is live. On reconnect, an unchanged ticker snapshot is ignored until a newer trade arrives; a quiet market can remain in the explicit waiting state while heartbeats continue. Clock skew can cause valid exchange timestamps to appear stale or be rejected; check the device clock when freshness looks unexpected.

- Latest observed tick per publication second; UI publication once per second. At most 300 observations within five minutes. This is a sampled session display, not a full trade log.
- No generated ticks, historical backfill, or synthetic fallback. Lines break across reconnects and gaps longer than 15 seconds. The USD y-axis auto-scales and is explicitly not zero-based.
- Ten-second connection/subscription deadline; a 15-second heartbeat watchdog after subscription. These are demo application policies, not provider requirements.
- Unexpected failures retry after 1/2/4/8/16 seconds, then stop. The retry budget lasts until manual Connect/Retry, even if an automatic retry briefly recovers. **Disconnect** cancels transport deadlines/retries and closes the socket. A local clock continues aging/expiring retained readings; unmount also stops that clock.
- Readings remain during failures until they expire. Status, heartbeat age, exchange time, receipt age, and stale labeling are separate. Error notices persist through recovery until dismissed; dismissal never changes connection state.
- Disconnect before changing product; changing product clears the previous session. Historical filters, CSV export, and simulated failures never control this stream.
- Chart/table toggle and pointer/keyboard inspection work while updates arrive. Selection follows a stable point identity and disappears when its observation expires. Only explicit keyboard inspection is announced, not every price tick.

Transport/data helpers (`src/lib/marketConnection.js`, `src/lib/market.js`) accept injected sockets and clocks for deterministic tests. `src/hooks/useMarketStream.js` owns React lifecycle cleanup; `src/components/LiveMarket.jsx` owns presentation. Native WebSocket works with the existing dev server and production bundle; no new dependencies are needed.

Provider references: [overview](https://docs.cdp.coinbase.com/exchange/websocket-feed/overview), [channels and message schemas](https://docs.cdp.coinbase.com/exchange/websocket-feed/channels).

## Data and portability

The API section is synthetic historical data for **19–25 October 2026 UTC**, not live API telemetry. The separate market example uses real public WebSocket data. No backend, API credentials, or analytics collection is included. The seeded generator creates individual requests. Percentiles are interpolated sample quantiles (D3/R-7), calculated from individual filtered latencies, never averages of endpoint percentiles. This interpolation can differ from a nearest-rank percentile.

- `src/data/synthetic.js`: deterministic records and date bounds.
- `src/lib/metrics.js`: framework-independent filtering and aggregation.
- `src/lib/geometry.js`: framework-independent D3 scales and SVG-path geometry.
- `src/components/Charts.jsx`: React rendering, table alternatives, inspection interaction.
- `src/styles.css`: theme tokens, compact layout, reduced-motion, print, and forced-colors rules.

The data/math/geometry modules can be reused outside React. The UI components are intentionally React-specific. Request-state simulations are demonstrations, not real networking or a production data loader.
