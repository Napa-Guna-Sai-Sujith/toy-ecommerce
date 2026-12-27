import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import { PGlite } from '@electric-sql/pglite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { Pool } = pg;

let pool = null;
let pglite = null;

export async function getDb() {
  if (process.env.DATABASE_URL) {
    if (!pool) {
      pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.DATABASE_URL.includes('localhost')
          ? false
          : { rejectUnauthorized: false },
      });
    }
    return { mode: 'pg', client: pool };
  }

  if (!pglite) {
    const dataDir = path.resolve(__dirname, '../data/pglite');
    fs.mkdirSync(dataDir, { recursive: true });
    pglite = new PGlite(dataDir);
    await pglite.waitReady;
  }
  return { mode: 'pglite', client: pglite };
}

export async function query(text, params = []) {
  const { mode, client } = await getDb();
  if (mode === 'pg') {
    return client.query(text, params);
  }
  return client.query(text, params);
}

export async function withTransaction(fn) {
  const { mode, client } = await getDb();
  if (mode === 'pg') {
    const conn = await client.connect();
    try {
      await conn.query('BEGIN');
      const result = await fn({
        query: (text, params) => conn.query(text, params),
      });
      await conn.query('COMMIT');
      return result;
    } catch (err) {
      await conn.query('ROLLBACK');
      throw err;
    } finally {
      conn.release();
    }
  }

  return client.transaction(async (tx) => {
    return fn({
      query: (text, params) => tx.query(text, params),
    });
  });
}

export async function initSchema() {
  const schemaPath = path.resolve(__dirname, '../db/schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  const { mode, client } = await getDb();

  if (mode === 'pg') {
    await client.query(sql);
  } else {
    await client.exec(sql);
  }
}
