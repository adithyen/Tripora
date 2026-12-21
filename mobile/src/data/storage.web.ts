import { AppState, emptyState, parseBackup } from "../domain/model";
const KEY = "tripora.v1";
export async function readState(): Promise<AppState> {
  const data = globalThis.localStorage?.getItem(KEY);
  return data ? parseBackup(data) : emptyState();
}
export async function writeState(state: AppState) {
  globalThis.localStorage.setItem(KEY, JSON.stringify(state));
}
