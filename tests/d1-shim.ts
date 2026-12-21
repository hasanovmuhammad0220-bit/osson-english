import type { DatabaseSync as DB, SQLInputValue } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

// Vite "node:sqlite" ni hali tanimaydi, shuning uchun require orqali yuklanadi.
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");
type DatabaseSync = DB;

/**
 * Testlar uchun Cloudflare D1 API'sining kichik o'xshashi.
 * Node'ning o'zidagi SQLite (node:sqlite) ishlatiladi: hech qanday native paket kompilyatsiya qilinmaydi.
 */
const isReader = (sql: string) => /^\s*(select|with|pragma)\b/i.test(sql) || /\breturning\b/i.test(sql);

class Stmt {
  constructor(private db: DatabaseSync, private sql: string, private args: SQLInputValue[] = []) {}
  bind(...args: unknown[]) {
    return new Stmt(this.db, this.sql, args as SQLInputValue[]);
  }
  async first<T>(): Promise<T | null> {
    const st = this.db.prepare(this.sql);
    if (!isReader(this.sql)) {
      st.run(...this.args);
      return null;
    }
    return ((st.get(...this.args) as T | undefined) ?? null);
  }
  async all<T>(): Promise<{ results: T[] }> {
    return { results: this.db.prepare(this.sql).all(...this.args) as T[] };
  }
  async run() {
    return this.runSync();
  }
  runSync() {
    if (isReader(this.sql)) return { results: this.db.prepare(this.sql).all(...this.args), meta: {} };
    const r = this.db.prepare(this.sql).run(...this.args);
    return { meta: { changes: Number(r.changes) } };
  }
}

export function createTestD1(): D1Database {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  for (const f of ["0001_init.sql", "0002_homework.sql", "0003_auth.sql", "0004_vip.sql", "0005_can_skip.sql"]) {
    db.exec(readFileSync(new URL(`../migrations/${f}`, import.meta.url), "utf8"));
  }
  const d1 = {
    raw: db,
    prepare: (sql: string) => new Stmt(db, sql),
    batch: async (stmts: Stmt[]) => {
      db.exec("BEGIN");
      try {
        const out = stmts.map((s) => s.runSync());
        db.exec("COMMIT");
        return out;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
  return d1 as unknown as D1Database;
}
