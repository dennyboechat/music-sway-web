import { createPool } from '@vercel/postgres';

export type Query = (q: string, values?: unknown[]) => Promise<any[]>;

// Create a PostgreSQL connection pool using Vercel environment variables
const pool = createPool();

export const query: Query = async (q, values = []) => {
  const result = await pool.query(q, values as any[]);
  return result.rows;
};

// Runs every query made by `run` in one transaction: either all of them are saved or none is.
export const transaction = async <T>(run: (query: Query) => Promise<T>): Promise<T> => {
  const client = await pool.connect();
  let failure: Error | undefined;
  try {
    await client.query('BEGIN');
    const result = await run(async (q, values = []) => (await client.query(q, values as any[])).rows);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      // The connection is in an unknown state, so it must not go back to the pool.
      failure = rollbackError as Error;
    }
    throw error;
  } finally {
    client.release(failure);
  }
};
