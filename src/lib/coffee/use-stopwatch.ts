"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Count-up stopwatch that survives tab throttling (uses timestamps, not ticks). */
export function useStopwatch() {
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef(0);
  const baseRef = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsed(baseRef.current + (Date.now() - startRef.current) / 1000);
    }, 200);
    return () => window.clearInterval(id);
  }, [running]);

  const start = useCallback(() => {
    startRef.current = Date.now();
    setRunning(true);
  }, []);

  const pause = useCallback(() => {
    baseRef.current += (Date.now() - startRef.current) / 1000;
    setElapsed(baseRef.current);
    setRunning(false);
  }, []);

  const reset = useCallback(() => {
    baseRef.current = 0;
    setElapsed(0);
    setRunning(false);
  }, []);

  return { running, elapsed, start, pause, reset };
}
