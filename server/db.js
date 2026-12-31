/* Storage: every record is a JSON document (collection + id) kept in Postgres and cached in memory.
 * DATABASE_URL set  -> real PostgreSQL (Neon, Supabase, Render, Railway...)
 * not set           -> embedded Postgres (PGlite) in ./data, no install needed.
 */
'use strict';
const path = require('path');

async function openDb() {
  let q; // q(sql, params) -> rows
  if (process.env.DATABASE_URL) {
    const { Pool } = require('pg');
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false } });
    q = async (sql, params) => (await pool.query(sql, params)).rows;
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    const dir = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
    const pg = new PGlite(dir);
    q = async (sql, params) => (await pg.query(sql, params)).rows;
  }
  await q('CREATE TABLE IF NOT EXISTS docs (coll TEXT NOT NULL, id TEXT NOT NULL, data JSONB NOT NULL, updated_at TIMESTAMPTZ DEFAULT now(), PRIMARY KEY (coll, id))');
  await q('CREATE TABLE IF NOT EXISTS files (id TEXT PRIMARY KEY, name TEXT, type TEXT, owner TEXT, size INTEGER, data BYTEA, created_at TIMESTAMPTZ DEFAULT now())');

  const cache = new Map(); // coll -> Map(id -> doc)
  for (const r of await q('SELECT coll, id, data FROM docs')) {
    if (!cache.has(r.coll)) cache.set(r.coll, new Map());
    cache.get(r.coll).set(r.id, typeof r.data === 'string' ? JSON.parse(r.data) : r.data);
  }
  const bucket = (c) => { if (!cache.has(c)) cache.set(c, new Map()); return cache.get(c); };

  const store = {
    all: (c) => Array.from(bucket(c).values()),
    get: (c, id) => bucket(c).get(id) || null,
    put: async (c, doc) => {
      const copy = JSON.parse(JSON.stringify(doc));
      bucket(c).set(copy.id, copy);
      await q('INSERT INTO docs (coll, id, data, updated_at) VALUES ($1,$2,$3,now()) ON CONFLICT (coll,id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()', [c, copy.id, JSON.stringify(copy)]);
      return copy;
    },
    del: async (c, id) => { bucket(c).delete(id); await q('DELETE FROM docs WHERE coll=$1 AND id=$2', [c, id]); }
  };

  return {
    store, permanent: !!process.env.DATABASE_URL, // false = a local folder, which a free Render server loses at every restart
    saveFile: (f) => q('INSERT INTO files (id,name,type,owner,size,data) VALUES ($1,$2,$3,$4,$5,$6)', [f.id, f.name, f.type, f.owner, f.data.length, f.data]),
    fileOwner: async (id) => { const r = await q('SELECT owner FROM files WHERE id=$1', [id]); return r[0] ? r[0].owner : null; },
    delFile: (id) => q('DELETE FROM files WHERE id=$1', [id]),
    getFile: async (id) => { const r = await q('SELECT * FROM files WHERE id=$1', [id]); if (!r[0]) return null; const d = r[0].data; return Object.assign(r[0], { data: Buffer.isBuffer(d) ? d : Buffer.from(d) }); }
  };
}

module.exports = { openDb };
