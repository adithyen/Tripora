import pg from 'pg';
import { readdir, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) throw new Error('Set DATABASE_URL_UNPOOLED in the gitignored .env.local file.');
const connection = new URL(url);
connection.searchParams.set('sslmode', 'verify-full');
const client = new pg.Client({ connectionString: connection.toString() });
await client.connect();
try {
  await client.query('BEGIN');
  await client.query("SELECT pg_advisory_xact_lock(hashtext('tripora-migrations'))");
  await client.query('CREATE TABLE IF NOT EXISTS tripora_migrations(name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())');
  const directory = new URL('./migrations/', import.meta.url);
  for (const name of (await readdir(directory)).filter(x => x.endsWith('.sql')).sort()) {
    const sql = await readFile(new URL(name, directory), 'utf8');
    const checksum = createHash('sha256').update(sql).digest('hex');
    const previous = await client.query('SELECT checksum FROM tripora_migrations WHERE name=$1', [name]);
    if (previous.rows.length) { if (previous.rows[0].checksum !== checksum) throw new Error(`Applied migration changed: ${name}`); continue; }
    await client.query(sql);
    await client.query('INSERT INTO tripora_migrations(name,checksum) VALUES($1,$2)', [name, checksum]);
    console.log(`Applied ${name}`);
  }
  await client.query('COMMIT');
  console.log('Database migration complete.');
} catch (error) {
  await client.query('ROLLBACK');
  // Connection credentials must never be included in logs.
  console.error('Migration failed:', error.code || error.message);
  process.exitCode = 1;
} finally { await client.end(); }
