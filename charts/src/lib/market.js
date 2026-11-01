export const MARKET_URL = 'wss://ws-feed.exchange.coinbase.com';
export const PRODUCTS = ['BTC-USD', 'ETH-USD'];
export const WINDOW_MS = 5 * 60 * 1000;
export const MAX_POINTS = 300;

export function parseMarketMessage(raw, product, now = Date.now()) {
  let message;
  try { message = JSON.parse(raw); } catch { return null; }
  if (!message || typeof message !== 'object') return null;
  if (message.type === 'error') return { type: 'error', message: 'Coinbase rejected the market subscription.' };
  if (message.type === 'subscriptions') {
    const confirmed = Array.isArray(message.channels) && ['ticker', 'heartbeat'].every(name => message.channels.some(channel => channel && channel.name === name && Array.isArray(channel.product_ids) && channel.product_ids.includes(product)));
    return confirmed ? { type: 'subscribed' } : null;
  }
  if (message.product_id !== product) return null;
  const time = typeof message.time === 'string' ? Date.parse(message.time) : NaN;
  if (!Number.isFinite(time) || time > now + 30_000 || time < now - WINDOW_MS) return null;
  if (message.type === 'heartbeat') return { type: 'heartbeat', time };
  if (message.type !== 'ticker') return null;
  const price = typeof message.price === 'string' && message.price.trim() ? Number(message.price) : NaN;
  if (!Number.isFinite(price) || price <= 0 || time < now - WINDOW_MS) return null;
  if (message.sequence !== undefined && (!Number.isSafeInteger(message.sequence) || message.sequence < 0)) return null;
  return { type: 'tick', time, price, sequence: message.sequence, receivedAt: now };
}

export function isNewTick(tick, previous) {
  if (!previous) return true;
  if (tick.time < previous.time) return false;
  if (tick.sequence !== undefined && previous.sequence !== undefined) return tick.sequence > previous.sequence;
  return tick.time > previous.time;
}

export function retainPoints(points, tick, segment, now) {
  const next = points.filter(point => point.time >= now - WINDOW_MS);
  if (tick && tick.time >= now - WINDOW_MS) {
    const id = `${segment}:${Math.floor(tick.time / 1000)}`;
    const point = { ...tick, id, segment };
    if (next.at(-1)?.id === id) next[next.length - 1] = point;
    else next.push(point);
  }
  return next.slice(-MAX_POINTS);
}

export function priceSegments(points) {
  const segments = [];
  for (const point of points) {
    const current = segments.at(-1);
    const previous = current?.at(-1);
    if (!previous || previous.segment !== point.segment || point.time - previous.time > 15_000) segments.push([point]);
    else current.push(point);
  }
  return segments;
}

export function nearestPoint(points, time) {
  return points.reduce((best, point) => !best || Math.abs(point.time - time) < Math.abs(best.time - time) ? point : best, null);
}
