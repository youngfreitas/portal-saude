import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema';

const globalForDb = globalThis as unknown as { __pool?: Pool };

const connectionString = process.env.DATABASE_URL ?? 'postgres://portal:portal@localhost:5432/portal';
const needsSsl = /supabase\.(co|com)|sslmode=require|pooler\.supabase/i.test(connectionString);

const pool =
  globalForDb.__pool ??
  new Pool({
    connectionString,
    max: needsSsl ? 5 : 10,
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
  });
globalForDb.__pool = pool;

export const db = drizzle(pool, { schema });
export { schema };
export type Db = typeof db;
