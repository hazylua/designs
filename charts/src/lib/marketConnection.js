import { MARKET_URL, WINDOW_MS, parseMarketMessage, isNewTick, retainPoints } from './market.js';

const BACKOFF = [1000, 2000, 4000, 8000, 16000];

export function createMarketConnection({ product, onChange, createSocket = url => new WebSocket(url), now = Date.now,
  setTimeout: later = globalThis.setTimeout, clearTimeout: cancel = globalThis.clearTimeout,
  setInterval: every = globalThis.setInterval, clearInterval: stopEvery = globalThis.clearInterval }) {
  let state = { status: 'idle', points: [], latest: null, lastHeartbeatAt: null, retryAttempt: 0, retryAt: null, error: null, now: now() };
  let socket, timeout, retryTimer, wanted = false, disposed = false, generation = 0, segment = 0;
  let pending = null, previous = null, subscribed = false, sessionHasTick = false, activityAt = 0, errorId = 0;
  const emit = patch => {
    if (disposed) return;
    state = { ...state, ...patch, now: now() };
    onChange(state);
  };
  function closeSocket() {
    generation++;
    cancel(timeout);
    timeout = null;
    if (socket) {
      const old = socket;
      socket = null;
      old.onopen = old.onmessage = old.onclose = old.onerror = null;
      if (old.readyState < 2) old.close(1000, 'Client stopped connection');
    }
  }
  function flush() {
    const points = retainPoints(state.points, pending, segment, now());
    const candidate = pending ?? state.latest;
    const latest = candidate && candidate.time >= now() - WINDOW_MS ? candidate : null;
    pending = null;
    emit({ points, latest, ...(wanted && subscribed && sessionHasTick ? { status: 'live' } : {}) });
  }
  function fail(message) {
    if (!wanted || disposed) return;
    flush();
    closeSocket();
    subscribed = false;
    const attempt = state.retryAttempt;
    const error = { id: ++errorId, message };
    if (attempt >= BACKOFF.length) {
      wanted = false;
      emit({ status: 'failed', retryAt: null, error });
      return;
    }
    const delay = BACKOFF[attempt];
    emit({ status: 'reconnecting', retryAttempt: attempt + 1, retryAt: now() + delay, error });
    retryTimer = later(() => { retryTimer = null; open(); }, delay);
  }
  function open() {
    if (!wanted || disposed) return;
    closeSocket();
    const token = generation;
    segment++;
    subscribed = false;
    sessionHasTick = false;
    activityAt = now();
    emit({ status: 'connecting', retryAt: null, lastHeartbeatAt: null });
    const current = () => !disposed && wanted && token === generation;
    try { socket = createSocket(MARKET_URL); } catch { fail('The WebSocket could not be created. Check network access and retry.'); return; }
    timeout = later(() => { if (current()) fail('Connection or subscription timed out.'); }, 10_000);
    socket.onopen = () => {
      if (!current()) return;
      emit({ status: 'subscribing' });
      try { socket.send(JSON.stringify({ type: 'subscribe', product_ids: [product], channels: ['ticker', 'heartbeat'] })); }
      catch { fail('The market subscription could not be sent.'); }
    };
    socket.onmessage = event => {
      if (!current()) return;
      const message = parseMarketMessage(event.data, product, now());
      if (!message) return;
      if (message.type === 'error') { fail(message.message); return; }
      if (message.type === 'subscribed') {
        subscribed = true;
        activityAt = now();
        cancel(timeout);
        timeout = null;
        emit({ status: sessionHasTick ? 'live' : 'waiting' });
      } else if (message.type === 'heartbeat') {
        activityAt = now();
        state = { ...state, lastHeartbeatAt: now() };
      } else if (message.type === 'tick' && isNewTick(message, previous)) {
        previous = message;
        pending = message;
        sessionHasTick = true;
      }
    };
    socket.onerror = () => { if (current()) fail('WebSocket connection failed. Check your network or the provider’s availability.'); };
    socket.onclose = () => { if (current()) fail('The market connection closed unexpectedly.'); };
  }
  const clock = every(() => {
    if (disposed) return;
    if (wanted && subscribed && now() - activityAt > 15_000) { fail('No heartbeat received for 15 seconds. The connection may be stale.'); return; }
    flush();
  }, 1000);
  return {
    getSnapshot: () => state,
    connect() {
      if (disposed || wanted) return;
      cancel(retryTimer);
      retryTimer = null;
      wanted = true;
      emit({ retryAttempt: 0, retryAt: null });
      open();
    },
    disconnect() {
      if (disposed) return;
      wanted = false;
      cancel(retryTimer);
      retryTimer = null;
      flush();
      closeSocket();
      subscribed = false;
      emit({ status: 'disconnected', retryAt: null });
    },
    dispose() {
      wanted = false;
      disposed = true;
      cancel(retryTimer);
      closeSocket();
      stopEvery(clock);
      pending = null;
    },
  };
}
