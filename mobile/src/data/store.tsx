import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState, clone, emptyState, Trip } from "../domain/model";
import { readState, writeState } from "./storage";
type Store = {
  state: AppState;
  ready: boolean;
  error: string;
  update: (fn: (s: AppState) => AppState) => Promise<void>;
  updateTrip: (id: string, fn: (t: Trip) => Trip) => Promise<void>;
};
const Context = createContext<Store | null>(null);
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState(emptyState),
    [ready, setReady] = useState(false),
    [error, setError] = useState("");
  const current = useRef(state),
    queue = useRef(Promise.resolve());
  useEffect(() => {
    readState()
      .then((value) => {
        current.current = value;
        setState(value);
        setReady(true);
      })
      .catch((e) =>
        setError(
          `Could not read your saved data. It has not been overwritten. ${e.message}`,
        ),
      );
  }, []);
  const update: Store["update"] = (fn) => {
    const operation = queue.current.then(async () => {
      if (!ready) throw new Error("Local storage is not ready.");
      const next = fn(clone(current.current));
      await writeState(next);
      current.current = next;
      setState(next);
    });
    queue.current = operation.catch(() => {});
    return operation;
  };
  const updateTrip: Store["updateTrip"] = (id, fn) =>
    update((s) => ({
      ...s,
      trips: s.trips.map((t) => (t.id === id ? fn(t) : t)),
    }));
  return (
    <Context.Provider value={{ state, ready, error, update, updateTrip }}>
      {children}
    </Context.Provider>
  );
}
export function useStore() {
  const value = useContext(Context);
  if (!value) throw new Error("Missing store");
  return value;
}
