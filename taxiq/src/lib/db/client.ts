import 'server-only';
import mysql, {
  type Pool,
  type PoolConnection,
  type RowDataPacket,
  type ResultSetHeader,
} from 'mysql2/promise';

/**
 * MySQL access for the app.
 *
 * PARAMETERIZED QUERIES ONLY. There is no string-interpolation helper in this
 * file and none may be added — every value reaches MySQL as a bound parameter.
 *
 * Credentials come from hPanel environment variables. Nothing is committed;
 * see .env.example for the variable list.
 */

declare global {
  // Next dev reloads modules on every edit; without this the pool leaks
  // connections until MySQL refuses new ones.
  // eslint-disable-next-line no-var
  var __taxiqPool: Pool | undefined;
}

function requiredEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required environment variable: ${name}`);
  return v;
}

export function getPool(): Pool {
  if (!globalThis.__taxiqPool) {
    globalThis.__taxiqPool = mysql.createPool({
      host: requiredEnv('DB_HOST'),
      port: Number(process.env.DB_PORT ?? 3306),
      database: requiredEnv('DB_NAME'),
      user: requiredEnv('DB_USER'),
      password: requiredEnv('DB_PASSWORD'),
      waitForConnections: true,
      // Hostinger's managed MySQL caps concurrent connections; a small pool on a
      // single Node process is the right shape here.
      connectionLimit: Number(process.env.DB_POOL_SIZE ?? 5),
      queueLimit: 0,
      charset: 'utf8mb4',
      timezone: 'Z',
      // Never enable multipleStatements in the app. Migrations use their own
      // connection (db/scripts/migrate.mjs); a request path has no business
      // sending more than one statement.
      multipleStatements: false,
      supportBigNumbers: true,
      bigNumberStrings: false,
    });
  }
  return globalThis.__taxiqPool;
}

/**
 * Decode a MySQL `JSON` column.
 *
 * mysql2 auto-parses JSON columns into native JS values already — confirmed
 * empirically against this schema's `paper_areas.topics` column, which comes
 * back as a real array, not a string. Calling JSON.parse() on that array
 * stringifies it first (Array.prototype.toString → "a,b,c", no quotes) and
 * then fails to parse — "Unexpected token" — which is exactly the bug this
 * function replaces (it broke GET /api/paper-areas in the first Phase 6
 * verification pass). Still accepts a raw string defensively: some mysql2
 * connection configs (typeCast overrides) return JSON columns as text, and a
 * silent behavioural difference across environments should not become a
 * second version of the same crash.
 */
export function decodeJsonColumn<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

/**
 * What may be bound as a query parameter.
 *
 * Deliberately narrow. Anything not on this list — an object, an array, a
 * function — is a mistake at the call site, and typing it as `unknown[]` would
 * let it through to be stringified into something unpredictable.
 */
export type SqlParam = string | number | boolean | null | Date | Buffer;

/** SELECT returning rows. `params` are always bound, never interpolated. */
export async function query<T extends RowDataPacket>(
  sql: string,
  params: readonly SqlParam[] = []
): Promise<T[]> {
  const [rows] = await getPool().execute<T[]>(sql, params as SqlParam[]);
  return rows;
}

/** SELECT returning at most one row. */
export async function queryOne<T extends RowDataPacket>(
  sql: string,
  params: readonly SqlParam[] = []
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

/** INSERT/UPDATE/DELETE. */
export async function execute(
  sql: string,
  params: readonly SqlParam[] = []
): Promise<ResultSetHeader> {
  const [result] = await getPool().execute<ResultSetHeader>(sql, params as SqlParam[]);
  return result;
}

/**
 * The same three verbs, but bound to ONE checked-out connection instead of the
 * pool. Every call inside a withTransaction() callback must go through this —
 * calling the pool-level query/queryOne/execute from inside a transaction
 * would run on a DIFFERENT connection and therefore outside the transaction,
 * silently defeating the atomicity the caller asked for.
 */
export interface TxClient {
  query<T extends RowDataPacket>(sql: string, params?: readonly SqlParam[]): Promise<T[]>;
  queryOne<T extends RowDataPacket>(sql: string, params?: readonly SqlParam[]): Promise<T | null>;
  execute(sql: string, params?: readonly SqlParam[]): Promise<ResultSetHeader>;
}

function txClientFor(conn: PoolConnection): TxClient {
  return {
    query: async <T extends RowDataPacket>(
      sql: string,
      params: readonly SqlParam[] = []
    ): Promise<T[]> => {
      const [rows] = await conn.execute<T[]>(sql, params as SqlParam[]);
      return rows;
    },
    queryOne: async <T extends RowDataPacket>(
      sql: string,
      params: readonly SqlParam[] = []
    ): Promise<T | null> => {
      const [rows] = await conn.execute<T[]>(sql, params as SqlParam[]);
      return (rows[0] as T) ?? null;
    },
    execute: async (sql: string, params: readonly SqlParam[] = []): Promise<ResultSetHeader> => {
      const [result] = await conn.execute<ResultSetHeader>(sql, params as SqlParam[]);
      return result;
    },
  };
}

/**
 * Run `fn` inside a single MySQL transaction on a dedicated connection.
 *
 * Commits if `fn` resolves; rolls back the ENTIRE transaction if `fn` throws —
 * including a thrown value that is just "this input is invalid", which is how
 * /api/attempts rejects a bad submission (mismatched paper, duplicate question
 * ids, unpublished question) without partially grading it. The connection is
 * always released back to the pool, success or failure.
 */
export async function withTransaction<T>(fn: (tx: TxClient) => Promise<T>): Promise<T> {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(txClientFor(conn));
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
