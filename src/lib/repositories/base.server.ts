import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * The repository layer is the only place that talks to the database driver.
 * Swapping the driver (any PostgreSQL-compatible backend) means re-implementing
 * these modules and nothing else.
 */
export type Db = SupabaseClient<any, "public", any>;

export type Row = Record<string, unknown>;

export function unwrap<T>(result: { data: T | null; error: { message: string } | null }, message: string): T {
  if (result.error) throw new Error(result.error.message);
  if (result.data === null) throw new Error(message);
  return result.data;
}

export function str(row: Row, key: string, fallback = ""): string {
  const value = row[key];
  return typeof value === "string" ? value : fallback;
}

export function nullableStr(row: Row, key: string): string | null {
  const value = row[key];
  return typeof value === "string" ? value : null;
}

export function num(row: Row, key: string, fallback = 0): number {
  const value = Number(row[key]);
  return Number.isFinite(value) ? value : fallback;
}

export function strArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}
