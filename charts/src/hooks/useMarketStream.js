import { useEffect, useRef, useState } from 'react';
import { createMarketConnection } from '../lib/marketConnection.js';

const initial = () => ({ status: 'idle', points: [], latest: null, lastHeartbeatAt: null, retryAttempt: 0, retryAt: null, error: null, now: Date.now() });

export function useMarketStream(product) {
  const controller = useRef(null);
  const [state, setState] = useState(initial);
  useEffect(() => {
    setState(initial());
    const connection = createMarketConnection({ product, onChange: setState });
    controller.current = connection;
    return () => { connection.dispose(); controller.current = null; };
  }, [product]);
  return { ...state, connect: () => controller.current?.connect(), disconnect: () => controller.current?.disconnect() };
}
