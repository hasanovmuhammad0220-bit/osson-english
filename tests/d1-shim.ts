import Database from "better-sqlite3";
import { readFileSync } from "node:fs";

/** Testlar uchun Cloudflare D1 API'sining kichik o'xshashi (better-sqlite3 ustida). */
class Stmt {
  constructor(private db: Database.Database, private sql: string, private args: unknown[] = []) {}
  bind(...args: unknown[]) {
    return new Stmt(this.db, this.sql, args);
  }
  private returns() {
    return this.db.prepare(this.sql).reader;
  }
  async first<T>(): Promise<T | null> {
    const st = this.db.prepare(this.sql);
    if (!st.reader) {
      st.run(...this.args);
      return null;
    }
    return (st.get(...this.args) as T) ?? null;
  }
  async all<T>(): Promise<{ results: T[] }> {
    return { results: this.db.prepare(this.sql).all(...this.args) as T[] };
  }
  async run() {
    if (this.returns()) return { results: this.db.prepare(this.sql).all(...this.args), meta: {} };
    const r = this.db.prepare(this.sql).run(...this.args);
    return { meta: { changes: r.changes } };
  }
}

export function createTestD1(): D1Database {
  const db = new Database(":memory:");
  db.pragma("foreign_keys = ON");
  for (const f of ["0001_init.sql", "0002_homework.sql", "0003_auth.sql"]) {
    db.exec(readFileSync(new URL(`../migrations/${f}`, import.meta.url), "utf8"));
  }
  const d1 = {
    raw: db,
    prepare: (sql: string) => new Stmt(db, sql),
    batch: async (stmts: Stmt[]) => {
      const out: unknown[] = [];
      db.transaction(() => {
        for (const s of stmts) out.push(s.run());
      })();
      return Promise.all(out);
    },
  };
  return d1 as unknown as D1Database;
}
