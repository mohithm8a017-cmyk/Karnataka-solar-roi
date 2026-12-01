"use client";

import { useCallback, useEffect, useState } from "react";
import { api, isAbortError, type District } from "@/lib/api";
import { sortDistricts } from "@/lib/districts";

/** District list with a client-side fetch, so an offline backend at build/SSR time never freezes an empty list. */
export function useDistricts(initial: District[] = []) {
  const [districts, setDistricts] = useState<District[]>(initial);
  const [loading, setLoading] = useState(initial.length === 0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (initial.length > 0 && attempt === 0) return;
    const ctrl = new AbortController();
    setLoading(true);
    setFailed(false);
    api
      .districts(ctrl.signal)
      .then((list) => {
        setDistricts(sortDistricts(list));
        setLoading(false);
      })
      .catch((e) => {
        if (isAbortError(e)) return;
        setFailed(true);
        setLoading(false);
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { districts, loading, failed, retry };
}
