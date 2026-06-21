import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

// Supabase client — HTTPS port 443, works on all networks
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY,
  { auth: { persistSession: false } }
);

export default supabase;

/**
 * Detect whether a SQL statement is a mutation (INSERT/UPDATE/DELETE)
 * or a SELECT. Uses a robust RegExp to skip leading spaces, comments, and newlines.
 */
function isMutation(sql) {
  // Matches the first actual keyword, ignoring any leading whitespace, tabs, or SQL comments
  const match = sql.match(/^\s*(?:\/\*[\s\S]*?\*\/|--.*?\r?\n)*\s*([a-zA-Z]+)/);
  if (!match) return false;
  
  const firstKeyword = match[1].toUpperCase();
  return ['INSERT', 'UPDATE', 'DELETE', 'CREATE', 'DROP', 'ALTER', 'TRUNCATE'].includes(firstKeyword);
}

/**
 * pg-compatible query() shim.
 * Routes SELECT → run_query RPC
 * Routes INSERT/UPDATE/DELETE → run_mutation RPC
 * Both return { rows: [...] } like the pg driver.
 */
export async function query(sql, params = []) {
  const rpcName = isMutation(sql) ? 'run_mutation' : 'run_query';

  // Format array fields safely: convert undefined/nulls cleanly, stringify the rest
  const sanitizedParams = params.map(p => (p === null || p === undefined) ? null : String(p));

  const { data, error } = await supabase.rpc(rpcName, {
    query_text:   sql,
    query_params: sanitizedParams // 🟢 Pass as an array; @supabase handles the JSONB casting automatically
  });

  if (error) {
    const err      = new Error(error.message);
    err.detail    = error.details;
    err.hint      = error.hint;
    err.code      = error.code;
    err.severity  = 'ERROR';
    throw err;
  }

  const rows = Array.isArray(data) ? data : [];
  return { rows, rowCount: rows.length };
}

/**
 * Transaction-compatible client shim.
 * Supabase RPC doesn't support multi-statement transactions,
 * but each individual query() call is atomic.
 */
export async function getClient() {
  return {
    query:   async (sql, params = []) => query(sql, params),
    release: () => {},
  };
}