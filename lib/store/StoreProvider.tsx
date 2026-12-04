"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { getBlob, readState, writeState } from "./db";
import { EMPTY, type Ctx, type State } from "./model";

interface Store {
  state: State;
  ready: boolean;
  saveStatus: string;
  /** Applies a change. Rule errors propagate to the caller, which shows them. */
  update: <T>(f: (s: State, ctx: Ctx) => [State, T] | State) => T | undefined;
}

const StoreContext = createContext<Store | null>(null);

const clock = (d = new Date()) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
export const newCtx = (): Ctx => ({ now: new Date().toISOString(), id: () => crypto.randomUUID() });

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(EMPTY);
  const [ready, setReady] = useState(false);
  const [saveStatus, setSaveStatus] = useState("ON DEVICE");
  const stateRef = useRef<State>(EMPTY);

  useEffect(() => {
    readState()
      .then((saved) => {
        if (saved && typeof saved === "object" && (saved as State).version === 1) {
          stateRef.current = { ...EMPTY, ...(saved as State) };
          setState(stateRef.current);
        }
      })
      .catch(() => setSaveStatus("STORAGE BLOCKED"))
      .finally(() => setReady(true));
  }, []);

  const update = useCallback(<T,>(f: (s: State, ctx: Ctx) => [State, T] | State): T | undefined => {
    const out = f(stateRef.current, newCtx());
    const [next, value] = Array.isArray(out) ? out : [out, undefined];
    stateRef.current = next;
    setState(next);
    setSaveStatus("SAVING");
    writeState(next)
      .then(() => setSaveStatus(`SAVED ${clock()}`))
      .catch(() => setSaveStatus("NOT SAVED"));
    return value as T | undefined;
  }, []);

  // Pages read the saved state when they first render, so nothing renders until it has loaded
  // (a few milliseconds from IndexedDB).
  return (
    <StoreContext.Provider value={{ state, ready, saveStatus, update }}>
      {ready ? children : <div className="min-h-dvh bg-ground" aria-busy="true" />}
    </StoreContext.Provider>
  );
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}

/** An object URL for a stored blob, revoked on unmount. */
export function useBlobUrl(key: string | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!key) return;
    let u: string | null = null;
    let live = true;
    getBlob(key).then((b) => {
      if (!b || !live) return;
      u = URL.createObjectURL(b);
      setUrl(u);
    });
    return () => {
      live = false;
      if (u) URL.revokeObjectURL(u);
    };
  }, [key]);
  return url;
}
