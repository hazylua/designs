export const START = Date.UTC(2026, 9, 19);
export const END = START + 7 * 24 * 60 * 60 * 1000;
export const HOUR = 60 * 60 * 1000;
export const ENDPOINTS = ['/v1/events', '/v1/search', '/v1/users', '/v1/payments', '/v1/files'];
export const OUTCOMES = ['2xx', '4xx', '5xx'];

export function createSamples(seed = 41) {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const records = [];
  for (let hour = 0; hour < 168; hour++) {
    const daily = (Math.sin(((hour % 24) - 7) / 24 * Math.PI * 2) + 1) / 2;
    const weekend = hour >= 120 ? 0.73 : 1;
    ENDPOINTS.forEach((endpoint, index) => {
      const count = Math.round((55 + daily * 90 + random() * 30) * weekend * (1 - index * 0.13));
      for (let request = 0; request < count; request++) {
        const outcomeRoll = random();
        const incident = hour >= 81 && hour <= 84;
        const outcome = outcomeRoll < (incident ? 0.032 : 0.006) ? '5xx' : outcomeRoll < 0.043 ? '4xx' : '2xx';
        const latency = Math.round(25 + index * 22 + Math.pow(random(), 2.5) * (115 + index * 38) + (incident ? 54 : 0));
        records.push({ time: START + hour * HOUR + Math.floor(random() * HOUR), endpoint, outcome, latency });
      }
    });
  }
  return records.sort((a, b) => a.time - b.time);
}

export const SAMPLES = createSamples();
