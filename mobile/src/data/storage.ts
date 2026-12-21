import * as SQLite from "expo-sqlite";
import { AppState, emptyState, parseBackup } from "../domain/model";

let database: Promise<SQLite.SQLiteDatabase> | undefined;
function db() {
  return (database ??= (async () => {
    const connection = await SQLite.openDatabaseAsync("tripora.db");
    await connection.execAsync(`PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS app_state (id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL, payload TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS local_changes (revision INTEGER PRIMARY KEY AUTOINCREMENT, changed_at TEXT NOT NULL);
      PRAGMA user_version = 1;`);
    return connection;
  })());
}
export async function readState(): Promise<AppState> {
  const row = await (
    await db()
  ).getFirstAsync<{ payload: string }>(
    "SELECT payload FROM app_state WHERE id = 1",
  );
  return row ? parseBackup(row.payload) : emptyState();
}
export async function writeState(state: AppState) {
  const connection = await db();
  await connection.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync(
      "INSERT INTO app_state(id,version,payload) VALUES(1,1,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload",
      JSON.stringify(state),
    );
    await tx.runAsync(
      "INSERT INTO local_changes(changed_at) VALUES(?)",
      new Date().toISOString(),
    );
  });
}
